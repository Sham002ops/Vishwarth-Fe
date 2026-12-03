import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const askRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Please enter a question.")
    .max(500, "Question is too long."),
  currentRoute: z.string().trim().optional(),
});

const guideResponseSchema = z.object({
  intent: z.enum(["walkthrough", "answer", "out_of_scope"]),
  reply: z.string().min(1),
  walkthroughId: z.string().nullable(),
  autoLaunch: z.boolean(),
});

interface MatchedWalkthroughRow {
  id: string;
  title: string;
  category: string;
  description: string;
  step_count: number;
  similarity: number;
}

const SYSTEM_INSTRUCTION = `You are the Vishwarth Portal Navigation Assistant.
Your sole purpose is to guide practitioners through the Vishwarth web application's interface and workflows (Patient Directory, Patient Registration, Patient Details/Vitals, Appointments, Schedule, and Practitioner Profile).

Strict Rules:
1. If the user's question matches one of the retrieved walkthrough candidates, set intent: "walkthrough", select the best walkthroughId strictly from the retrieved candidate IDs, set autoLaunch: false (unless they explicitly ask to start immediately), and write a brief, friendly 1-sentence reply.
2. If the user asks for medical advice, clinical diagnosis, treatment plans, lab interpretation, or medication recommendations, set intent: "out_of_scope", walkthroughId: null, autoLaunch: false, and reply exactly: "I can only guide you through Vishwarth's interface and workflows—not clinical or medical decisions."
3. If no retrieved walkthrough matches closely and it is a general app navigation question, set intent: "answer", walkthroughId: null, autoLaunch: false, and briefly direct them to the closest section in the app (Dashboard /, Patients /patients, Appointments /appointments, Schedule /schedule, or Profile /profile).
4. Never invent a walkthroughId that is not in the retrieved candidates.`;

export async function POST(request: Request) {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!geminiApiKey || !supabaseUrl || !supabaseServiceKey) {
    return NextResponse.json(
      {
        error:
          "Server configuration error: GEMINI_API_KEY, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local.",
      },
      { status: 500 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsedInput = askRequestSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error:
          parsedInput.error.issues[0]?.message ?? "Invalid request payload.",
      },
      { status: 400 }
    );
  }

  const { question, currentRoute } = parsedInput.data;

  try {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Step A: Embed Query
    const embedResponse = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: question,
      config: {
        outputDimensionality: 768,
        taskType: "RETRIEVAL_QUERY",
      },
    });

    const queryEmbedding = embedResponse.embeddings?.[0]?.values;
    if (!queryEmbedding || queryEmbedding.length === 0) {
      return NextResponse.json(
        { error: "Failed to generate query embedding." },
        { status: 502 }
      );
    }

    // Step B: Retrieve from Supabase pgvector
    const { data: matchedRows, error: rpcError } = await supabase.rpc(
      "match_walkthroughs",
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.35,
        match_count: 3,
      }
    );

    if (rpcError) {
      return NextResponse.json(
        { error: `Vector retrieval failed: ${rpcError.message}` },
        { status: 502 }
      );
    }

    const candidates: MatchedWalkthroughRow[] = Array.isArray(matchedRows)
      ? (matchedRows as MatchedWalkthroughRow[])
      : [];
    const allowedIds = new Set(candidates.map((c) => c.id));

    const promptContent = [
      `User Question: "${question}"`,
      currentRoute ? `Current Route: "${currentRoute}"` : null,
      candidates.length > 0
        ? `Retrieved Walkthrough Candidates:\n${JSON.stringify(candidates, null, 2)}`
        : "Retrieved Walkthrough Candidates: None matched above threshold.",
    ]
      .filter(Boolean)
      .join("\n\n");

    // Step C: Gemini Decision (Structured JSON Output)
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const genResponse = await ai.models.generateContent({
      model,
      contents: promptContent,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            intent: {
              type: Type.STRING,
              enum: ["walkthrough", "answer", "out_of_scope"],
            },
            reply: { type: Type.STRING },
            walkthroughId: { type: Type.STRING, nullable: true },
            autoLaunch: { type: Type.BOOLEAN },
          },
          required: ["intent", "reply", "walkthroughId", "autoLaunch"],
        },
      },
    });

    const responseText = genResponse.text?.trim();
    if (!responseText) {
      return NextResponse.json(
        { error: "Empty response from Gemini model." },
        { status: 502 }
      );
    }

    const parsedJson = JSON.parse(responseText) as unknown;
    const validated = guideResponseSchema.safeParse(parsedJson);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Model returned an invalid structured response." },
        { status: 502 }
      );
    }

    const result = validated.data;
    if (
      result.intent === "walkthrough" &&
      (!result.walkthroughId || !allowedIds.has(result.walkthroughId))
    ) {
      result.intent = "answer";
      result.walkthroughId = null;
      result.autoLaunch = false;
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected RAG assistant error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { WALKTHROUGH_REGISTRY } from "../app/lib/walkthroughs/registry";

async function main() {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!geminiApiKey || !supabaseUrl || !supabaseServiceKey) {
    console.error(
      "Missing required environment variables: GEMINI_API_KEY, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local."
    );
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey: geminiApiKey });
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  console.log(
    `Seeding ${WALKTHROUGH_REGISTRY.length} clinical walkthroughs into Supabase pgvector...`
  );

  for (const guide of WALKTHROUGH_REGISTRY) {
    const stepsText = guide.steps
      .map((s, idx) => `Step ${idx + 1}: ${s.title} - ${s.description}`)
      .join(" | ");

    const searchContent = [
      `Title: ${guide.title}`,
      `Category: ${guide.category}`,
      `Description: ${guide.description}`,
      `Keywords: ${guide.keywords.join(", ")}`,
      `Steps: ${stepsText}`,
    ].join("\n");

    console.log(`Embedding walkthrough "${guide.id}"...`);

    const embedRes = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: searchContent,
      config: {
        outputDimensionality: 768,
        taskType: "RETRIEVAL_DOCUMENT",
      },
    });

    const embedding = embedRes.embeddings?.[0]?.values;
    if (!embedding || embedding.length !== 768) {
      throw new Error(
        `Unexpected embedding response for "${guide.id}" (got length ${embedding?.length ?? 0}).`
      );
    }

    const { error } = await supabase.from("clinical_walkthroughs").upsert(
      {
        id: guide.id,
        title: guide.title,
        category: guide.category,
        description: guide.description,
        keywords: guide.keywords,
        search_content: searchContent,
        step_count: guide.steps.length,
        embedding,
      },
      { onConflict: "id" }
    );

    if (error) {
      throw new Error(
        `Supabase upsert failed for "${guide.id}": ${error.message}`
      );
    }

    console.log(`✓ Upserted "${guide.id}" (${guide.steps.length} steps)`);
  }

  console.log("All clinical walkthroughs seeded successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

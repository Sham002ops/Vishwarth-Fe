import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function proxyFhirRequest(
  request: NextRequest,
  context: RouteContext
): Promise<Response> {
  const baseUrl = process.env.FHIR_BASE_URL?.trim();
  const bearerToken = process.env.FHIR_BEARER_TOKEN?.trim();

  if (!baseUrl || !bearerToken) {
    return NextResponse.json(
      {
        error:
          "Server configuration error: FHIR_BASE_URL and FHIR_BEARER_TOKEN must be set in .env.local.",
      },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const targetPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const search = request.nextUrl.search;
  const targetUrl = `${normalizedBase}/${targetPath}${search}`;

  const headers = new Headers({
    Authorization: `Bearer ${bearerToken}`,
    Accept: "application/fhir+json",
  });

  const hasBodyMethod = request.method === "POST" || request.method === "PUT";
  let body: string | undefined;

  if (hasBodyMethod) {
    const rawBody = await request.text();
    if (rawBody.length > 0) {
      body = rawBody;
      headers.set("Content-Type", "application/fhir+json");
    }
  }

  try {
    const upstreamResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });

    const responseText = await upstreamResponse.text();
    const contentType =
      upstreamResponse.headers.get("content-type") || "application/fhir+json";

    if (!responseText) {
      return new NextResponse(null, { status: upstreamResponse.status });
    }

    try {
      const jsonBody = JSON.parse(responseText) as unknown;
      return NextResponse.json(jsonBody, {
        status: upstreamResponse.status,
        headers: {
          "Content-Type": contentType,
        },
      });
    } catch {
      return new NextResponse(responseText, {
        status: upstreamResponse.status,
        headers: {
          "Content-Type": contentType,
        },
      });
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to reach FHIR server";
    return NextResponse.json(
      {
        resourceType: "OperationOutcome",
        issue: [
          {
            severity: "error",
            code: "exception",
            diagnostics: `FHIR proxy request failed: ${message}`,
          },
        ],
      },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyFhirRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyFhirRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyFhirRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyFhirRequest(request, context);
}

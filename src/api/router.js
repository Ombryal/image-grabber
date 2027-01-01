import { scanPage } from "./scan.js";
import { downloadImage } from "./download.js";

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

async function applyRateLimit(limiter, request) {
  if (!limiter) return true;

  const ip =
    request.headers.get("cf-connecting-ip") || "unknown";

  const result = await limiter.limit({ key: ip });

  return result.success;
}

function getTarget(request) {
  const url = new URL(request.url);
  return url.searchParams.get("url");
}

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (request.method !== "GET") {
    return json(
      { error: "Only GET requests are supported." },
      405
    );
  }

  if (pathname !== "/api" && pathname !== "/img") {
    return json(
      { error: "Endpoint not found." },
      404
    );
  }

  const target = getTarget(request);

  if (!target) {
    return json(
      { error: "Missing URL parameter." },
      400
    );
  }

  const limiter =
    pathname === "/api"
      ? env.SCAN_LIMIT
      : env.IMG_LIMIT;

  try {
    const allowed = await applyRateLimit(limiter, request);

    if (!allowed) {
      return json(
        {
          error: "Too many requests. Please wait before trying again."
        },
        429
      );
    }

    if (pathname === "/api") {
      const result = await scanPage(target);

      return json(result);
    }

    if (pathname === "/img") {
      return await downloadImage(target);
    }

    return json(
      { error: "Unknown endpoint." },
      404
    );

  } catch (error) {
    console.error("API error:", error);

    return json(
      {
        error: error instanceof Error
          ? error.message
          : "Something went wrong."
      },
      400
    );
  }
}

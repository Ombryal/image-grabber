import { scanPage } from "./src/api/scan.js";
import { fetchRemote } from "./src/core/fetcher.js";

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store"
    }
  });
}

async function handleApi(request, env) {
  const { pathname, searchParams } = new URL(request.url);

  if (request.method !== "GET") {
    return json({ error: "Method not allowed." }, 405);
  }

  const target = searchParams.get("url");

  if (!target) {
    return json({ error: "Missing URL parameter." }, 400);
  }

  const limiter = pathname === "/api"
    ? env.SCAN_LIMIT
    : env.IMG_LIMIT;

  const key = request.headers.get("cf-connecting-ip") || "unknown";

  if (limiter && !(await limiter.limit({ key })).success) {
    return json({ error: "Too many requests. Try again later." }, 429);
  }

  if (pathname === "/api") {
    return json(await scanPage(target));
  }

  if (pathname === "/img") {
    const referer = new URL(target).origin + "/";
    const { response } = await fetchRemote(target, { referer });

    const type = response.headers.get("content-type") || "";

    if (!type.startsWith("image/")) {
      throw new Error("The requested resource is not an image.");
    }

    const extension = type.split("/")[1]
      .split(";")[0]
      .split("+")[0]
      .replace(/[^a-z0-9]/gi, "") || "bin";

    return new Response(response.body, {
      headers: {
        "content-type": type,
        "content-disposition": `attachment; filename="image.${extension}"`,
        "x-content-type-options": "nosniff",
        "cache-control": "private, max-age=300"
      }
    });
  }

  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;

    if (pathname !== "/api" && pathname !== "/img") {
      return env.ASSETS.fetch(request);
    }

    try {
      return await handleApi(request, env);
    } catch (error) {
      return json({
        error: error instanceof Error
          ? error.message
          : "An unexpected error occurred."
      }, 400);
    }
  }
};

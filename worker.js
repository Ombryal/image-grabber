import { handleRequest } from "./src/api/router.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    try {
      // API routes are handled by the Worker.
      if (
        url.pathname === "/api" ||
        url.pathname === "/img" ||
        url.pathname.startsWith("/api/")
      ) {
        return await handleRequest(request, env, ctx);
      }

      // Everything else is served from the public directory.
      return env.ASSETS.fetch(request);

    } catch (error) {
      console.error("Worker error:", error);

      return Response.json(
        {
          error: error instanceof Error
            ? error.message
            : "An unexpected server error occurred."
        },
        { status: 500 }
      );
    }
  }
};

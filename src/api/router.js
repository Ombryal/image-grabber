import { scanPage } from "./scan.js";
import { downloadImage } from "./download.js";

import {
  jsonResponse,
  errorResponse,
  notFoundResponse,
  methodNotAllowedResponse
} from "../utils/response.js";

import {
  ValidationError,
  LimitError
} from "../core/errors.js";

const MAX_URL_LENGTH = 4000;

async function applyRateLimit(limiter, request) {
  if (!limiter) {
    return true;
  }

  const ip =
    request.headers.get("cf-connecting-ip") ||
    "unknown";

  const result = await limiter.limit({
    key: ip
  });

  return Boolean(result.success);
}

function getTarget(request) {
  const requestUrl = new URL(request.url);
  const target = requestUrl.searchParams.get("url");

  if (!target) {
    throw new ValidationError("Missing URL parameter.");
  }

  if (target.length > MAX_URL_LENGTH) {
    throw new ValidationError("The supplied URL is too long.");
  }

  return target;
}

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (request.method !== "GET") {
    return methodNotAllowedResponse();
  }

  if (pathname !== "/api" && pathname !== "/img") {
    return notFoundResponse();
  }

  try {
    const target = getTarget(request);

    const limiter =
      pathname === "/api"
        ? env.SCAN_LIMIT
        : env.IMG_LIMIT;

    const allowed = await applyRateLimit(
      limiter,
      request
    );

    if (!allowed) {
      throw new LimitError(
        "Too many requests. Please wait before trying again."
      );
    }

    if (pathname === "/api") {
      const result = await scanPage(target);

      return jsonResponse(result);
    }

    if (pathname === "/img") {
      const inline = url.searchParams.get("preview") === "1";

      return await downloadImage(target, {
        inline
      });
    }

    return notFoundResponse();

  } catch (error) {
    console.error("Request failed:", error);

    return errorResponse(error);
  }
}

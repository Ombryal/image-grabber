import { AppError, formatError } from "../core/errors.js";

const DEFAULT_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff"
};

export function jsonResponse(
  data,
  status = 200,
  extraHeaders = {}
) {
  return Response.json(data, {
    status,
    headers: {
      ...DEFAULT_HEADERS,
      ...extraHeaders
    }
  });
}

export function errorResponse(error) {
  const status =
    error instanceof AppError
      ? error.status
      : 500;

  const payload = formatError(error);

  return jsonResponse(
    payload,
    status
  );
}

export function notFoundResponse() {
  return jsonResponse(
    {
      error: "The requested endpoint was not found.",
      code: "NOT_FOUND"
    },
    404
  );
}

export function methodNotAllowedResponse() {
  return jsonResponse(
    {
      error: "This endpoint does not support that HTTP method.",
      code: "METHOD_NOT_ALLOWED"
    },
    405,
    {
      allow: "GET"
    }
  );
}

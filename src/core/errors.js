export class AppError extends Error {
  constructor(message, code = "GENERAL_ERROR", status = 400) {
    super(message);

    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export class ValidationError extends AppError {
  constructor(message) {
    super(message, "VALIDATION_ERROR", 400);
    this.name = "ValidationError";
  }
}

export class FetchError extends AppError {
  constructor(message) {
    super(message, "FETCH_ERROR", 502);
    this.name = "FetchError";
  }
}

export class ExtractionError extends AppError {
  constructor(message) {
    super(message, "EXTRACTION_ERROR", 422);
    this.name = "ExtractionError";
  }
}

export class LimitError extends AppError {
  constructor(message) {
    super(message, "LIMIT_EXCEEDED", 429);
    this.name = "LimitError";
  }
}

export function formatError(error) {
  if (error instanceof AppError) {
    return {
      error: error.message,
      code: error.code
    };
  }

  return {
    error: "An unexpected error occurred.",
    code: "INTERNAL_ERROR"
  };
}

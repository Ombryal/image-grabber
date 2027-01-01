const MAX_FIELD_LENGTH = 300;

function cleanValue(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (
    typeof value === "string"
  ) {
    return value.slice(0, MAX_FIELD_LENGTH);
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  return String(value).slice(0, MAX_FIELD_LENGTH);
}

function write(level, event, details = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event: cleanValue(event),
    details: Object.fromEntries(
      Object.entries(details).map(([key, value]) => [
        key,
        cleanValue(value)
      ])
    )
  };

  const serialized = JSON.stringify(entry);

  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}

export const logger = {
  info(event, details) {
    write("info", event, details);
  },

  warn(event, details) {
    write("warn", event, details);
  },

  error(event, details) {
    write("error", event, details);
  }
};

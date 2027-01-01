function normalizeScriptText(value) {
  return value
    .replace(/\\u002f/gi, "/")
    .replace(/\\x2f/gi, "/")
    .replace(/\\\//g, "/")
    .replace(/\\u0026/gi, "&")
    .replace(/\\x26/gi, "&")
    .replace(/&amp;/gi, "&")
    .replace(/\\(["'])/g, "$1");
}

function findAbsoluteUrls(text) {
  const results = [];

  const pattern =
    /(?:https?:)?\/\/[^\s"'<>\\`]+/gi;

  let match;

  while ((match = pattern.exec(text)) !== null) {
    results.push(match[0]);
  }

  return results;
}

function findImagePaths(text) {
  const results = [];

  const pattern =
    /["']([^"'<>\\\s]{1,2000}\.(?:avif|bmp|gif|jpe?g|png|svg|webp)(?:\?[^"'<>\\\s]*)?)["']/gi;

  let match;

  while ((match = pattern.exec(text)) !== null) {
    results.push(match[1]);
  }

  return results;
}

function findImageProperties(text) {
  const results = [];

  // Finds common image-related object properties:
  // image: "/path/photo.jpg"
  // src: "https://example.com/photo.webp"
  // poster: "//example.com/preview.png"
  const pattern =
    /(?:image|img|src|url|pic|picture|poster|thumbnail|cover|original|contentUrl)\s*[:=]\s*["']([^"']{1,4000})["']/gi;

  let match;

  while ((match = pattern.exec(text)) !== null) {
    const value = match[1].trim();

    if (value) {
      results.push(value);
    }
  }

  return results;
}

export function extractScriptUrls(
  script,
  baseUrl,
  collector
) {
  if (
    typeof script !== "string" ||
    !script.trim()
  ) {
    return 0;
  }

  const text = normalizeScriptText(script);

  const candidates = [
    ...findAbsoluteUrls(text),
    ...findImagePaths(text),
    ...findImageProperties(text)
  ];

  const uniqueCandidates = [
    ...new Set(candidates)
  ];

  let added = 0;

  for (const candidate of uniqueCandidates) {
    if (
      collector.add(
        candidate,
        "script",
        baseUrl
      )
    ) {
      added++;
    }
  }

  return added;
}

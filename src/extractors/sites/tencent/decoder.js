import {
  extractDataPayload,
  extractNonceData
} from "./nonce.js";

/**
 * Attempts to parse JSON safely.
 */
function parseJson(value) {
  if (typeof value !== "string") {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/**
 * Recursively searches an object for Tencent picture records.
 *
 * Tencent chapter structures can change, so this searches
 * common object shapes instead of relying on one fixed path.
 */
function findPictureRecords(value, output = [], depth = 0) {
  if (
    value === null ||
    typeof value !== "object" ||
    depth > 20
  ) {
    return output;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      findPictureRecords(
        item,
        output,
        depth + 1
      );
    }

    return output;
  }

  if (Array.isArray(value.picture)) {
    for (const item of value.picture) {
      if (item && typeof item === "object") {
        output.push(item);
      }
    }
  }

  for (const [key, item] of Object.entries(value)) {
    if (
      key.toLowerCase() === "picture" &&
      Array.isArray(item)
    ) {
      continue;
    }

    findPictureRecords(
      item,
      output,
      depth + 1
    );
  }

  return output;
}

/**
 * Extracts image URL candidates from a picture record.
 */
function getPictureUrls(record) {
  if (!record || typeof record !== "object") {
    return [];
  }

  const fields = [
    "url",
    "src",
    "image",
    "img",
    "path",
    "origin",
    "original",
    "picture",
    "pic",
    "imageUrl",
    "imgUrl"
  ];

  const results = [];

  for (const field of fields) {
    const value = record[field];

    if (typeof value === "string" && value.trim()) {
      results.push(value.trim());
    }
  }

  return results;
}

/**
 * Attempts to parse a decoded Tencent payload.
 */
function parseTencentPayload(payload) {
  const direct = parseJson(payload);

  if (direct) {
    return direct;
  }

  // Some payloads contain JSON surrounded by extra text.
  const firstBrace = payload.indexOf("{");
  const lastBrace = payload.lastIndexOf("}");

  if (
    firstBrace !== -1 &&
    lastBrace > firstBrace
  ) {
    const objectText = payload.slice(
      firstBrace,
      lastBrace + 1
    );

    const parsedObject = parseJson(objectText);

    if (parsedObject) {
      return parsedObject;
    }
  }

  const firstBracket = payload.indexOf("[");
  const lastBracket = payload.lastIndexOf("]");

  if (
    firstBracket !== -1 &&
    lastBracket > firstBracket
  ) {
    const arrayText = payload.slice(
      firstBracket,
      lastBracket + 1
    );

    const parsedArray = parseJson(arrayText);

    if (parsedArray) {
      return parsedArray;
    }
  }

  return null;
}

/**
 * Extracts chapter images from Tencent DATA.
 *
 * Note:
 * The nonce is collected for future decoder variants, but
 * this implementation does not pretend to reverse an unknown
 * obfuscation algorithm without its actual transformation rules.
 */
export function extractTencentChapter(
  html,
  pageUrl,
  collector
) {
  const payload = extractDataPayload(html);
  const nonceData = extractNonceData(html);

  if (!payload) {
    return {
      extracted: 0,
      payloadFound: false,
      nonceFound: Boolean(nonceData.nonce),
      recordsFound: 0
    };
  }

  const decoded = parseTencentPayload(payload);

  if (!decoded) {
    return {
      extracted: 0,
      payloadFound: true,
      nonceFound: Boolean(nonceData.nonce),
      recordsFound: 0,
      parseFailed: true
    };
  }

  const records = findPictureRecords(decoded);

  let extracted = 0;

  for (const record of records) {
    const urls = getPictureUrls(record);

    for (const imageUrl of urls) {
      if (
        collector.add(
          imageUrl,
          "tencent-chapter",
          pageUrl
        )
      ) {
        extracted++;
      }
    }
  }

  return {
    extracted,
    payloadFound: true,
    nonceFound: Boolean(nonceData.nonce),
    recordsFound: records.length,
    parseFailed: false
  };
}

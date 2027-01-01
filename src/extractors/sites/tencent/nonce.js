/**
 * Finds the Tencent chapter DATA payload.
 *
 * Tencent pages commonly store chapter information in a
 * JavaScript variable such as:
 *
 * var DATA = '...';
 *
 * The payload may contain escaped characters.
 */

function decodeJavaScriptString(value) {
  return value
    .replace(/\\x([0-9a-f]{2})/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/\\\//g, "/")
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

export function extractDataPayload(html) {
  if (typeof html !== "string") {
    return null;
  }

  const patterns = [
    /\bvar\s+DATA\s*=\s*'((?:\\.|[^'\\])*)'\s*;/i,
    /\blet\s+DATA\s*=\s*'((?:\\.|[^'\\])*)'\s*;/i,
    /\bconst\s+DATA\s*=\s*'((?:\\.|[^'\\])*)'\s*;/i,
    /\bDATA\s*=\s*"((?:\\.|[^"\\])*)"\s*;/i,
    /\bDATA\s*=\s*`((?:\\.|[^`\\])*)`\s*;/i
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);

    if (match?.[1]) {
      return decodeJavaScriptString(match[1]);
    }
  }

  return null;
}

/**
 * Finds Tencent nonce values and related decoder configuration.
 *
 * This function deliberately returns raw values.
 * Actual nonce interpretation belongs in decoder.js.
 */
export function extractNonceData(html) {
  if (typeof html !== "string") {
    return {
      nonce: null,
      matches: []
    };
  }

  const matches = [];

  const patterns = [
    /\bnonce\s*[:=]\s*["']([^"']+)["']/gi,
    /\bvar\s+nonce\s*=\s*["']([^"']+)["']/gi,
    /\bconst\s+nonce\s*=\s*["']([^"']+)["']/gi
  ];

  for (const pattern of patterns) {
    let match;

    while ((match = pattern.exec(html)) !== null) {
      matches.push(match[1]);
    }
  }

  return {
    nonce: matches[0] || null,
    matches: [...new Set(matches)]
  };
}

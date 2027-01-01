import { extractTencentChapter } from "./decoder.js";

/**
 * Detects whether a page belongs to Tencent Comics.
 */
export function isTencentPage(pageUrl, html = "") {
  let hostname = "";

  try {
    hostname = new URL(pageUrl).hostname.toLowerCase();
  } catch {
    return false;
  }

  const knownHosts = [
    "ac.qq.com",
    "m.ac.qq.com",
    "comic.qq.com",
    "ac.qq.com.cn"
  ];

  const isKnownHost = knownHosts.some(host =>
    hostname === host ||
    hostname.endsWith(`.${host}`)
  );

  const hasTencentMarkers =
    /(?:var\s+DATA\s*=|picture\s*:|nonce\s*:|ac\.qq\.com)/i.test(html);

  return isKnownHost || hasTencentMarkers;
}

/**
 * Extracts images from a Tencent Comics chapter.
 */
export function extractTencent(
  html,
  pageUrl,
  collector
) {
  if (!isTencentPage(pageUrl, html)) {
    return {
      matched: false,
      extracted: 0
    };
  }

  const result = extractTencentChapter(
    html,
    pageUrl,
    collector
  );

  return {
    matched: true,
    ...result
  };
}

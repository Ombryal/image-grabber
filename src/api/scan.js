import { fetchRemote } from "../core/fetcher.js";
import { extractImages } from "../extractors/index.js";

const MAX_PAGE_SIZE = 5 * 1024 * 1024;

export async function scanPage(target) {
  const requested = new URL(target);

  if (requested.hostname === "m.ac.qq.com") {
    requested.searchParams.set("style", "plain");
  }

  const { response, url } = await fetchRemote(requested.href);

  const type = response.headers.get("content-type") || "";

  if (type.startsWith("image/")) {
    return {
      images: [{ url: url.href, sources: ["direct image"] }],
      log: ["Direct image link"]
    };
  }

  if (!type.includes("text/html")) {
    throw new Error("This link is not an HTML page or image.");
  }

  const length = Number(response.headers.get("content-length") || 0);

  if (length > MAX_PAGE_SIZE) {
    throw new Error("Page is too large to scan.");
  }

  const html = await response.text();

  if (html.length > MAX_PAGE_SIZE) {
    throw new Error("Page exceeded the scanning size limit.");
  }

  return extractImages({ html, url });
}

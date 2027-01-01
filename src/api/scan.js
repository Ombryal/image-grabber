import { ImageCollector } from "../core/image-collector.js";
import { fetchRemote } from "../core/fetcher.js";
import { extractGeneric } from "../extractors/index.js";
import { extractTencent } from "../extractors/sites/tencent/index.js";

const MAX_PAGE_SIZE = 8 * 1024 * 1024;

function isImageContentType(value) {
  return typeof value === "string" &&
    value.toLowerCase().startsWith("image/");
}

async function readLimitedText(response, limit) {
  const contentLength = Number(
    response.headers.get("content-length") || 0
  );

  if (contentLength > limit) {
    throw new Error("The remote page is too large to scan.");
  }

  const text = await response.text();

  if (text.length > limit) {
    throw new Error("The remote page is too large to scan.");
  }

  return text;
}

function buildImageResult(collector) {
  return collector.getAll().map((item, index) => ({
    id: index + 1,
    url: item.url,
    sources: item.sources
  }));
}

export async function scanPage(target) {
  const startedAt = Date.now();

  const collector = new ImageCollector(800);

  const { response, url } = await fetchRemote(target, {
    accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
  });

  const contentType = (
    response.headers.get("content-type") || ""
  ).toLowerCase();

  // Direct image URLs should work too.
  if (isImageContentType(contentType)) {
    collector.add(
      url.href,
      "direct-image",
      url.href
    );

    return {
      pageUrl: url.href,
      total: collector.size,
      images: buildImageResult(collector),
      duration: Date.now() - startedAt,
      directImage: true
    };
  }

  if (
    contentType &&
    !contentType.includes("text/html") &&
    !contentType.includes("application/xhtml+xml") &&
    !contentType.includes("text/plain")
  ) {
    throw new Error("The supplied URL does not point to an HTML page or image.");
  }

  const html = await readLimitedText(
    response,
    MAX_PAGE_SIZE
  );

  // Specialized site extraction runs before generic scanning.
  const tencentResult = extractTencent(
    html,
    url.href,
    collector
  );

  let genericResult = null;

  if (collector.remaining > 0) {
    genericResult = await extractGeneric(
      html,
      url.href,
      collector,
      async stylesheetUrl => {
        const result = await fetchRemote(stylesheetUrl, {
          referer: url.href,
          accept: "text/css,*/*;q=0.8",
          timeout: 8000,
          maxRedirects: 3
        });

        const cssType = (
          result.response.headers.get("content-type") || ""
        ).toLowerCase();

        if (
          cssType &&
          !cssType.includes("text/css") &&
          !cssType.includes("text/plain")
        ) {
          return "";
        }

        return readLimitedText(
          result.response,
          1024 * 1024
        );
      }
    );
  }

  const images = buildImageResult(collector);

  return {
    pageUrl: url.href,
    total: images.length,
    images,
    duration: Date.now() - startedAt,
    directImage: false,
    extractors: {
      tencent: tencentResult,
      generic: genericResult
    }
  };
}

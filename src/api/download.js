import { fetchRemote } from "../core/fetcher.js";
import { isImageMime } from "../utils/mime.js";

const MAX_IMAGE_SIZE = 25 * 1024 * 1024;

function safeFilename(url, contentType) {
  let filename = "image";

  try {
    const pathname = new URL(url).pathname;
    const segment = pathname.split("/").filter(Boolean).pop();

    if (segment) {
      filename = decodeURIComponent(segment);
    }
  } catch {
    // Keep the fallback filename.
  }

  filename = filename
    .replace(/[^\w.-]/g, "_")
    .slice(0, 120);

  if (!filename || filename === ".") {
    filename = "image";
  }

  if (!/\.[a-z0-9]{2,5}$/i.test(filename)) {
    const mime = (contentType || "").toLowerCase();

    const extension =
      mime.includes("webp") ? "webp" :
      mime.includes("png") ? "png" :
      mime.includes("gif") ? "gif" :
      mime.includes("svg") ? "svg" :
      mime.includes("avif") ? "avif" :
      "jpg";

    filename += `.${extension}`;
  }

  return filename;
}

export async function downloadImage(target) {
  const { response, url } = await fetchRemote(target, {
    accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    timeout: 15000,
    maxRedirects: 5
  });

  const contentType = (
    response.headers.get("content-type") || ""
  ).split(";")[0].trim().toLowerCase();

  if (!isImageMime(contentType)) {
    throw new Error("The remote URL did not return an image.");
  }

  const length = Number(
    response.headers.get("content-length") || 0
  );

  if (length > MAX_IMAGE_SIZE) {
    throw new Error("The image exceeds the 25 MB download limit.");
  }

  const body = await response.arrayBuffer();

  if (body.byteLength > MAX_IMAGE_SIZE) {
    throw new Error("The image exceeds the 25 MB download limit.");
  }

  const filename = safeFilename(
    url.href,
    contentType
  );

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": contentType,
      "content-length": String(body.byteLength),
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "public, max-age=3600",
      "x-content-type-options": "nosniff"
    }
  });
}

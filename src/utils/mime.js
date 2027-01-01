const MIME_EXTENSIONS = {
  "image/avif": "avif",
  "image/bmp": "bmp",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/svg+xml": "svg",
  "image/webp": "webp",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico"
};

const EXTENSION_MIMES = {
  avif: "image/avif",
  bmp: "image/bmp",
  gif: "image/gif",
  ico: "image/x-icon",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp"
};

export function normalizeMimeType(value) {
  if (!value) return "";

  return value
    .split(";")[0]
    .trim()
    .toLowerCase();
}

export function extensionFromMime(value) {
  const mime = normalizeMimeType(value);

  return MIME_EXTENSIONS[mime] || null;
}

export function mimeFromExtension(value) {
  if (!value) return null;

  const extension = value
    .replace(/^\./, "")
    .toLowerCase();

  return EXTENSION_MIMES[extension] || null;
}

export function extensionFromUrl(value) {
  try {
    const pathname = new URL(value).pathname;
    const match = pathname.match(/\.([a-z0-9]{2,5})$/i);

    if (!match) return null;

    const extension = match[1].toLowerCase();

    return EXTENSION_MIMES[extension]
      ? extension
      : null;
  } catch {
    return null;
  }
}

export function isImageMime(value) {
  return normalizeMimeType(value).startsWith("image/");
}

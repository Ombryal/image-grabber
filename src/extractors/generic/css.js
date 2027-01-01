function decodeCssValue(value) {
  return value
    .replace(/\\(["'])/g, "$1")
    .replace(/\\\//g, "/")
    .replace(/\\([0-9a-f]{1,6})\s?/gi, (_, hex) => {
      try {
        return String.fromCodePoint(
          parseInt(hex, 16)
        );
      } catch {
        return "";
      }
    })
    .trim();
}

function extractUrlFunctions(css) {
  const results = [];

  const pattern =
    /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi;

  let match;

  while ((match = pattern.exec(css)) !== null) {
    const value = (
      match[1] ??
      match[2] ??
      match[3] ??
      ""
    ).trim();

    if (value) {
      results.push(value);
    }
  }

  return results;
}

function extractImports(css) {
  const results = [];

  const pattern =
    /@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s);]+))/gi;

  let match;

  while ((match = pattern.exec(css)) !== null) {
    const value = (
      match[1] ??
      match[2] ??
      match[3] ??
      ""
    ).trim();

    if (value) {
      results.push(value);
    }
  }

  return results;
}

export function extractCss(
  css,
  baseUrl,
  collector
) {
  if (
    typeof css !== "string" ||
    !css.trim()
  ) {
    return 0;
  }

  const normalizedCss = decodeCssValue(
    css.replace(/&amp;/gi, "&")
  );

  const urls = [
    ...extractUrlFunctions(normalizedCss),
    ...extractImports(normalizedCss)
  ];

  let added = 0;

  for (const value of urls) {
    // Data URLs and other non-web resources are ignored
    // by ImageCollector's URL normalization.
    if (
      collector.add(
        value,
        "css",
        baseUrl
      )
    ) {
      added++;
    }
  }

  return added;
}

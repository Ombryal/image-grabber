function addAttribute(
  element,
  attribute,
  source,
  pageUrl,
  collector
) {
  const value = element.getAttribute(attribute);

  if (!value) return;

  collector.add(value, source, pageUrl);
}

function addSrcset(
  value,
  source,
  pageUrl,
  collector
) {
  if (!value) return;

  // Handles common srcset entries such as:
  // image.jpg 1x, image-large.jpg 2x
  const candidates = value.match(
    /(?:^|,)\s*([^\s,]+)(?:\s+[\d.]+[wx])?/g
  ) || [];

  for (const candidate of candidates) {
    const url = candidate
      .replace(/^[,\s]+/, "")
      .trim()
      .split(/\s+/)[0];

    if (url) {
      collector.add(url, source, pageUrl);
    }
  }
}

function addMetaImage(
  element,
  pageUrl,
  collector
) {
  const property = (
    element.getAttribute("property") ||
    element.getAttribute("name") ||
    element.getAttribute("itemprop") ||
    ""
  ).toLowerCase();

  const imageProperties = [
    "og:image",
    "og:image:url",
    "og:image:secure_url",
    "twitter:image",
    "twitter:image:src",
    "image",
    "thumbnail",
    "thumbnailurl"
  ];

  if (!imageProperties.includes(property)) {
    return;
  }

  addAttribute(
    element,
    "content",
    "metadata",
    pageUrl,
    collector
  );
}

function addIcon(
  element,
  pageUrl,
  collector
) {
  const rel = (
    element.getAttribute("rel") || ""
  ).toLowerCase();

  if (!rel.includes("icon")) {
    return;
  }

  addAttribute(
    element,
    "href",
    "favicon",
    pageUrl,
    collector
  );
}

function addStylesheet(
  element,
  pageUrl,
  stylesheets
) {
  const rel = (
    element.getAttribute("rel") || ""
  ).toLowerCase();

  if (!rel.split(/\s+/).includes("stylesheet")) {
    return;
  }

  const href = element.getAttribute("href");

  if (!href) return;

  try {
    const absolute = new URL(href, pageUrl);

    if (
      absolute.protocol === "http:" ||
      absolute.protocol === "https:"
    ) {
      stylesheets.push(absolute.href);
    }
  } catch {
    // Ignore malformed stylesheet URLs.
  }
}

export async function extractHtml(
  html,
  pageUrl,
  collector
) {
  if (typeof HTMLRewriter === "undefined") {
    throw new Error(
      "HTMLRewriter is unavailable in this runtime."
    );
  }

  const stylesheets = [];
  const inlineCss = [];
  const scripts = [];

  const response = new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8"
    }
  });

  const transformed = new HTMLRewriter()

    // Standard images.
    .on("img", {
      element(element) {
        const attributes = [
          "src",
          "data-src",
          "data-original",
          "data-lazy-src",
          "data-url",
          "data-image",
          "data-original-src",
          "data-echo"
        ];

        for (const attribute of attributes) {
          addAttribute(
            element,
            attribute,
            "image",
            pageUrl,
            collector
          );
        }

        addSrcset(
          element.getAttribute("srcset"),
          "srcset",
          pageUrl,
          collector
        );

        addSrcset(
          element.getAttribute("data-srcset"),
          "lazy-srcset",
          pageUrl,
          collector
        );

        addSrcset(
          element.getAttribute("data-lazy-srcset"),
          "lazy-srcset",
          pageUrl,
          collector
        );
      }
    })

    // Responsive image sources.
    .on("source", {
      element(element) {
        addAttribute(
          element,
          "src",
          "source",
          pageUrl,
          collector
        );

        addAttribute(
          element,
          "data-src",
          "lazy-source",
          pageUrl,
          collector
        );

        addSrcset(
          element.getAttribute("srcset"),
          "source-srcset",
          pageUrl,
          collector
        );

        addSrcset(
          element.getAttribute("data-srcset"),
          "lazy-source-srcset",
          pageUrl,
          collector
        );
      }
    })

    // Video thumbnails.
    .on("video", {
      element(element) {
        addAttribute(
          element,
          "poster",
          "video-poster",
          pageUrl,
          collector
        );

        addAttribute(
          element,
          "data-poster",
          "video-poster",
          pageUrl,
          collector
        );
      }
    })

    // Open Graph and Twitter metadata.
    .on("meta", {
      element(element) {
        addMetaImage(
          element,
          pageUrl,
          collector
        );
      }
    })

    // Favicons and external stylesheets.
    .on("link", {
      element(element) {
        addIcon(
          element,
          pageUrl,
          collector
        );

        addStylesheet(
          element,
          pageUrl,
          stylesheets
        );
      }
    })

    // Inline style attributes.
    .on("[style]", {
      element(element) {
        const style = element.getAttribute("style");

        if (style) {
          inlineCss.push(style);
        }
      }
    })

    // Inline style blocks.
    .on("style", {
      text(text) {
        inlineCss.push(text.text);
      }
    })

    // Inline scripts and embedded image URLs.
    .on("script", {
      element(element) {
        addAttribute(
          element,
          "src",
          "script-source",
          pageUrl,
          collector
        );
      },

      text(text) {
        scripts.push(text.text);
      }
    })

    .transform(response);

  // Force HTMLRewriter to process the complete document.
  await transformed.text();

  return {
    stylesheets,
    inlineCss,
    scripts
  };
}

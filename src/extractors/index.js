import { extractHtml } from "./generic/html.js";
import { extractCss } from "./generic/css.js";
import { extractScriptUrls } from "./generic/scripts.js";

/**
 * Runs the generic extraction pipeline.
 *
 * @param {string} html
 * @param {string} pageUrl
 * @param {ImageCollector} collector
 * @param {Function} fetchStylesheet
 */
export async function extractGeneric(
  html,
  pageUrl,
  collector,
  fetchStylesheet
) {
  const htmlResults = await extractHtml(
    html,
    pageUrl,
    collector
  );

  // Extract images from inline CSS.
  for (const css of htmlResults.inlineCss) {
    extractCss(css, pageUrl, collector);
  }

  // Extract image URLs hidden inside scripts.
  for (const script of htmlResults.scripts) {
    extractScriptUrls(script, pageUrl, collector);
  }

  // Fetch external stylesheets when a fetch function is supplied.
  if (typeof fetchStylesheet === "function") {
    const stylesheetLimit = 8;

    const stylesheets = [
      ...new Set(htmlResults.stylesheets)
    ].slice(0, stylesheetLimit);

    await Promise.all(
      stylesheets.map(async stylesheetUrl => {
        try {
          const css = await fetchStylesheet(stylesheetUrl);

          if (typeof css === "string" && css.length > 0) {
            extractCss(css, stylesheetUrl, collector);
          }
        } catch (error) {
          console.warn(
            "Could not extract stylesheet:",
            stylesheetUrl,
            error?.message || error
          );
        }
      })
    );
  }

  return {
    htmlImages: collector.size,
    stylesheetCount: htmlResults.stylesheets.length,
    inlineCssCount: htmlResults.inlineCss.length,
    scriptCount: htmlResults.scripts.length
  };
}

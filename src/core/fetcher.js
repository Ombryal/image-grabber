import { validateUrl } from "./url-validator.js";

const USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 ImageGrabber/2.0";

export async function fetchRemote(target, options = {}) {
  const {
    referer,
    timeout = 12000,
    maxRedirects = 5
  } = options;

  let url = validateUrl(target);

  for (let i = 0; i <= maxRedirects; i++) {
    const headers = {
      "user-agent": USER_AGENT,
      "accept": "*/*"
    };

    if (referer) headers.referer = referer;

    const response = await fetch(url, {
      method: "GET",
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(timeout)
    });

    if (
      response.status >= 300 &&
      response.status < 400
    ) {
      const location = response.headers.get("location");

      if (!location) {
        throw new Error("Redirect has no destination.");
      }

      url = validateUrl(new URL(location, url).href);
      continue;
    }

    if (!response.ok) {
      throw new Error(`Remote server returned HTTP ${response.status}.`);
    }

    return { response, url };
  }

  throw new Error("Maximum redirects exceeded.");
}

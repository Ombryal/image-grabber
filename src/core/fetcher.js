import { validateUrl } from "./url-validator.js";

const USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 ImageGrabber/2.0";

const DEFAULT_TIMEOUT = 12000;
const MAX_REDIRECTS = 5;

export async function fetchRemote(target, options = {}) {
  const {
    referer,
    timeout = DEFAULT_TIMEOUT,
    maxRedirects = MAX_REDIRECTS,
    accept = "*/*"
  } = options;

  let url = validateUrl(target);

  for (let attempt = 0; attempt <= maxRedirects; attempt++) {
    const headers = {
      "user-agent": USER_AGENT,
      "accept": accept
    };

    if (referer) {
      headers.referer = referer;
    }

    let response;

    try {
      response = await fetch(url, {
        method: "GET",
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(timeout)
      });
    } catch (error) {
      if (error.name === "TimeoutError") {
        throw new Error("The remote server took too long to respond.");
      }

      throw new Error("Could not connect to the remote server.");
    }

    if (
      response.status >= 300 &&
      response.status < 400
    ) {
      const location = response.headers.get("location");

      if (!location) {
        throw new Error("The remote server returned an invalid redirect.");
      }

      if (attempt === maxRedirects) {
        throw new Error("Maximum redirect limit exceeded.");
      }

      url = validateUrl(new URL(location, url).href);

      continue;
    }

    if (!response.ok) {
      throw new Error(
        `Remote server returned HTTP ${response.status}.`
      );
    }

    return {
      response,
      url
    };
  }

  throw new Error("Unable to complete the remote request.");
}

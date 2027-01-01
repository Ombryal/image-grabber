const BLOCKED_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal"
]);

function isIPv4(host) {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host);
}

function isValidIPv4(host) {
  const parts = host.split(".");

  return parts.length === 4 &&
    parts.every(part =>
      /^\d+$/.test(part) &&
      Number(part) >= 0 &&
      Number(part) <= 255
    );
}

function isPrivateIPv4(host) {
  if (!isValidIPv4(host)) return true;

  const [a, b] = host.split(".").map(Number);

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isPrivateIPv6(host) {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");

  return (
    h === "::" ||
    h === "::1" ||
    h.startsWith("fc") ||
    h.startsWith("fd") ||
    /^fe[89ab]/.test(h) ||
    h.startsWith("ff") ||
    h.startsWith("::ffff:")
  );
}

function isBlockedHostname(host) {
  return (
    BLOCKED_HOSTS.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost") ||
    host.endsWith(".test")
  );
}

export function validateUrl(value) {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("The supplied URL is invalid.");
  }

  const hostname = url.hostname.toLowerCase();
  const ipv6 = hostname.startsWith("[");
  const ipv4 = isIPv4(hostname);

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }

  if (url.username || url.password) {
    throw new Error("URLs containing login credentials are blocked.");
  }

  if (!hostname || isBlockedHostname(hostname)) {
    throw new Error("Private or internal hostnames are not allowed.");
  }

  if (ipv4 && isPrivateIPv4(hostname)) {
    throw new Error("Private IPv4 addresses are not allowed.");
  }

  if (ipv6 && isPrivateIPv6(hostname)) {
    throw new Error("Private IPv6 addresses are not allowed.");
  }

  if (url.port && !["80", "443"].includes(url.port)) {
    throw new Error("This network port is not supported.");
  }

  if (!ipv4 && !ipv6 && !hostname.includes(".")) {
    throw new Error("A valid public hostname is required.");
  }

  url.hash = "";

  return url;
}

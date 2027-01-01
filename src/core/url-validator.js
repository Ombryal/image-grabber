const BLOCKED_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal"
]);

function isPrivateIPv4(host) {
  const parts = host.split(".");

  if (
    parts.length !== 4 ||
    !parts.every(p => /^\d+$/.test(p) && Number(p) <= 255)
  ) return false;

  const [a, b] = parts.map(Number);

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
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

export function validateUrl(value) {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("Invalid URL.");
  }

  const hostname = url.hostname.toLowerCase();
  const isIPv6 = hostname.startsWith("[");
  const isIPv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS links are supported.");
  }

  if (url.username || url.password) {
    throw new Error("URLs containing credentials are not allowed.");
  }

  if (!hostname || BLOCKED_HOSTS.has(hostname)) {
    throw new Error("This hostname is not allowed.");
  }

  if (
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".test")
  ) {
    throw new Error("Private hostnames are not allowed.");
  }

  if (
    (isIPv4 && isPrivateIPv4(hostname)) ||
    (isIPv6 && isPrivateIPv6(hostname))
  ) {
    throw new Error("Private IP addresses are not allowed.");
  }

  if (url.port && !["80", "443"].includes(url.port)) {
    throw new Error("This port is not allowed.");
  }

  return url;
}

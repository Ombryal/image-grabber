const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Image grabber</title>
<style>
:root{color-scheme:light dark;--bg:#eef1f4;--fg:#17202b;--card:#fff;--accent:#2348c7}
@media(prefers-color-scheme:dark){:root{--bg:#121821;--fg:#e8edf4;--card:#1d2633;--accent:#8aa4ff}}
body{margin:0;padding:16px;background:var(--bg);color:var(--fg);font:16px system-ui,sans-serif}
form{display:flex;gap:8px}input{flex:1;min-width:0}
input,button{font:inherit;padding:12px;border-radius:6px;border:2px solid var(--accent)}
button{background:var(--accent);color:var(--bg)}
#grid{columns:160px;column-gap:8px}
#grid a{display:block;break-inside:avoid;margin-bottom:8px;background:var(--card)}
img{display:block;width:100%}
</style></head><body>
<h1>Image grabber</h1>
<form><input id="u" placeholder="Paste a page link" required><button>Get images</button></form>
<p id="s"></p><div id="grid"></div>
<script>
const $ = (id) => document.getElementById(id);
document.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  $("grid").textContent = "";
  $("s").textContent = "Looking for images...";
  try {
    let url = $("u").value.trim();
    if (!url.startsWith("http")) url = "https://" + url;
    const res = await fetch("/api?url=" + encodeURIComponent(url));
    const data = await res.json();
    if (data.error) { $("s").textContent = data.error; return; }
    $("s").textContent = data.images.length + " images found. Tap one to open it.";
    for (const src of data.images) {
      const a = document.createElement("a");
      a.href = src; a.target = "_blank"; a.rel = "noreferrer";
      const img = document.createElement("img");
      img.src = src; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
      img.onerror = () => a.remove();
      a.append(img); $("grid").append(a);
    }
  } catch { $("s").textContent = "Could not load that page. Check the link."; }
};
</script></body></html>`;

function allowed(u) {
  const h = u.hostname;
  return (u.protocol === "http:" || u.protocol === "https:") &&
    h.includes(".") && !h.startsWith("[") && !/^[\d.]+$/.test(h) &&
    !h.endsWith(".local") && !h.endsWith(".internal");
}

async function grab(target) {
  let url = new URL(target), res;
  for (let i = 0; i < 5; i++) {
    if (!allowed(url)) throw new Error("That address is not allowed.");
    res = await fetch(url, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 ImageGrabber" } });
    const next = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !next) break;
    url = new URL(next, url);
  }
  if (!res.ok) throw new Error("The site answered with error " + res.status + ".");
  if (!(res.headers.get("content-type") || "").includes("text/html"))
    throw new Error("That link is not a web page.");

  const found = new Set();
  let base = url;
  const add = (v) => {
    if (!v) return;
    try {
      const u = new URL(v.trim().replaceAll("&amp;", "&"), base);
      if (u.protocol.startsWith("http") && found.size < 500) found.add(u.href);
    } catch {}
  };
  const addSet = (v) => v && v.split(/,\s+/).forEach((p) => add(p.trim().split(/\s+/)[0]));

  await new HTMLRewriter()
    .on("base[href]", { element(e) { try { base = new URL(e.getAttribute("href"), url); } catch {} } })
    .on("img, source", { element(e) {
      for (const a of ["src", "data-src", "data-lazy-src"]) {
        if (e.tagName === "img" || a !== "src") add(e.getAttribute(a));
      }
      addSet(e.getAttribute("srcset"));
      addSet(e.getAttribute("data-srcset"));
    } })
    .on('meta[property="og:image"]', { element(e) { add(e.getAttribute("content")); } })
    .on("[style]", { element(e) {
      for (const m of e.getAttribute("style").matchAll(/url\(["']?([^"')]+)/g)) add(m[1]);
    } })
    .transform(res).arrayBuffer();

  return [...found].filter((u) => u.length < 2000);
}

export default {
  async fetch(request) {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname !== "/api")
      return new Response(PAGE, { headers: { "content-type": "text/html;charset=utf-8" } });
    try {
      return Response.json({ images: await grab(searchParams.get("url")) });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 400 });
    }
  },
};

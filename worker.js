const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Image grabber</title>
<style>
:root{color-scheme:light dark;--bg:#eef1f4;--fg:#17202b;--card:#fff;--accent:#2348c7}
@media(prefers-color-scheme:dark){:root{--bg:#121821;--fg:#e8edf4;--card:#1d2633;--accent:#8aa4ff}}
body{margin:0;padding:16px 16px 90px;background:var(--bg);color:var(--fg);font:16px system-ui,sans-serif}
input,select,button{font:inherit;padding:10px;border-radius:6px;border:2px solid var(--accent);background:var(--card);color:var(--fg)}
button{background:var(--accent);color:var(--bg)}
.row{display:flex;gap:8px;margin:8px 0;flex-wrap:wrap}#u{flex:1;min-width:0}
#grid{columns:160px;column-gap:8px}
figure{margin:0 0 8px;break-inside:avoid;background:var(--card);border:3px solid transparent;border-radius:6px}
figure.on{border-color:var(--accent)}
img{display:block;width:100%;min-height:40px}
figcaption{display:flex;justify-content:space-between;padding:6px;font-size:13px}a{color:var(--accent)}
#bar{position:fixed;left:0;right:0;bottom:0;padding:10px;background:var(--card);justify-content:center;margin:0}
pre{white-space:pre-wrap;word-break:break-all;font-size:12px}
</style></head><body>
<h1>Image grabber</h1>
<form class="row"><input id="u" placeholder="Paste a page link" required><button>Get images</button></form>
<div class="row"><select id="type"><option value="">All types</option><option>jpg</option><option>png</option><option>webp</option><option>gif</option><option>svg</option><option>avif</option></select>
<select id="min"><option value="0">Any size</option><option value="100">100px and up</option><option value="400">400px and up</option><option value="1000">1000px and up</option></select></div>
<p id="s"></p><details><summary>Behind the scenes</summary><pre id="log"></pre></details><div id="grid"></div>
<div id="bar" class="row"><button id="all">Select all shown</button><button id="zip">Download ZIP</button></div>
<script src="https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js"></script>
<script>
const $ = (id) => document.getElementById(id);
const proxy = (u) => "/img?url=" + encodeURIComponent(u);
const figs = () => Array.from(document.querySelectorAll("figure"));
const ext = (u) => {
  const e = new URL(u).pathname.split(".").pop().toLowerCase();
  return e === "jpeg" ? "jpg" : e;
};
function filter() {
  for (const f of figs()) {
    const ok = (!$("type").value || f.dataset.type === $("type").value) &&
      (+$("min").value === 0 || +f.dataset.w >= +$("min").value);
    f.hidden = !ok;
  }
}
$("type").onchange = $("min").onchange = filter;
function card(item) {
  const f = document.createElement("figure"), img = new Image(), cap = document.createElement("figcaption");
  const info = document.createElement("span"), save = document.createElement("a");
  f.dataset.url = item.url; f.dataset.type = ext(item.url); f.dataset.w = 0;
  img.loading = "lazy"; img.referrerPolicy = "no-referrer";
  img.onload = () => {
    f.dataset.w = img.naturalWidth;
    info.textContent = img.naturalWidth + " x " + img.naturalHeight;
    filter();
  };
  img.onerror = () => {
    if (img.dataset.retry) { f.remove(); return; }
    img.dataset.retry = 1; img.src = proxy(item.url);
  };
  img.onclick = () => f.classList.toggle("on");
  img.src = item.url;
  save.href = proxy(item.url); save.textContent = "Save";
  cap.append(info, save); f.append(img, cap); $("grid").append(f);
}
document.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  $("grid").textContent = ""; $("log").textContent = "";
  $("s").textContent = "Scanning the page and its stylesheets...";
  try {
    let url = $("u").value.trim();
    if (!url.startsWith("http")) url = "https://" + url;
    const data = await (await fetch("/api?url=" + encodeURIComponent(url))).json();
    if (data.error) { $("s").textContent = data.error; return; }
    $("log").textContent = data.log.join(String.fromCharCode(10));
    $("s").textContent = data.images.length + " images found. Tap pictures to select them.";
    data.images.forEach(card); filter();
  } catch { $("s").textContent = "Could not load that page. Check the link."; }
};
$("all").onclick = () => figs().forEach((f) => f.classList.toggle("on", !f.hidden));
$("zip").onclick = async () => {
  const picked = figs().filter((f) => f.classList.contains("on") && !f.hidden).slice(0, 100);
  if (!picked.length) { $("s").textContent = "Select some pictures first."; return; }
  $("zip").disabled = true;
  const files = {}; let done = 0, failed = 0;
  for (const f of picked) {
    $("s").textContent = "Packing " + (++done) + " of " + picked.length;
    try {
      const res = await fetch(proxy(f.dataset.url));
      if (!res.ok) throw 0;
      const type = res.headers.get("content-type").split("/")[1].split(";")[0].split("+")[0];
      files["image-" + done + "." + type] = new Uint8Array(await res.arrayBuffer());
    } catch { failed++; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([fflate.zipSync(files, { level: 0 })], { type: "application/zip" }));
  a.download = "images.zip"; a.click();
  $("s").textContent = "ZIP ready. " + (done - failed) + " saved, " + failed + " failed.";
  $("zip").disabled = false;
};
</script></body></html>`;

function allowed(u) {
  const h = u.hostname;
  return (u.protocol === "http:" || u.protocol === "https:") &&
    h.includes(".") && !h.startsWith("[") && !/^[\d.]+$/.test(h) &&
    !h.endsWith(".local") && !h.endsWith(".internal");
}

async function get(target, referer) {
  let url = new URL(target);
  for (let i = 0; i < 5; i++) {
    if (!allowed(url)) throw new Error("That address is not allowed.");
    const headers = { "user-agent": "Mozilla/5.0 (Linux; Android 14) ImageGrabber" };
    if (referer) headers.referer = referer;
    const res = await fetch(url, { redirect: "manual", headers, signal: AbortSignal.timeout(10000) });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) { url = new URL(next, url); continue; }
    if (!res.ok) throw new Error("The site answered with error " + res.status + ".");
    return { res, url };
  }
  throw new Error("Too many redirects.");
}

async function grab(target) {
  const started = Date.now();
  const { res, url } = await get(target);
  const type = res.headers.get("content-type") || "";
  if (type.startsWith("image/")) return { images: [{ url: url.href }], log: ["Direct image link"] };
  if (!type.includes("text/html")) throw new Error("That link is not a web page or image.");

  const found = new Map(), sheets = new Set(), log = ["Page: " + url.href];
  let base = url, text = "";
  const add = (v, source, from = base) => {
    if (!v) return;
    try {
      const u = new URL(v.trim().replaceAll("&amp;", "&"), from);
      u.hash = "";
      if (u.protocol.startsWith("http") && u.href.length < 2000 && found.size < 800 && !found.has(u.href))
        found.set(u.href, source);
    } catch {}
  };
  const largest = (set, source) => {
    if (!set) return;
    let best, size = -1;
    for (const m of set.matchAll(/\s*([^\s]*[^\s,])(\s+[^,]*)?,?/g)) {
      const n = parseFloat(m[2]) || 0;
      if (n > size) { best = m[1]; size = n; }
    }
    add(best, source);
  };
  const css = (code, source, from) => {
    for (const m of code.matchAll(/url\(\s*["']?([^"')]+)/g))
      if (!/\.(woff2?|ttf|otf|eot|css)($|\?)|^data:|^#/i.test(m[1])) add(m[1], source, from);
  };
  const isImage = /\.(jpe?g|png|gif|webp|avif|svg|bmp)($|\?)/i;

  await new HTMLRewriter()
    .on("base[href]", { element(e) { try { base = new URL(e.getAttribute("href"), url); } catch {} } })
    .on("img, source", { element(e) {
      for (const a of ["src", "data-src", "data-lazy-src", "data-original"])
        if (e.tagName === "img" || a !== "src") add(e.getAttribute(a), "img tag");
      largest(e.getAttribute("srcset"), "srcset");
      largest(e.getAttribute("data-srcset"), "srcset");
    } })
    .on("video[poster]", { element(e) { add(e.getAttribute("poster"), "video poster"); } })
    .on('meta[property="og:image"], meta[name="twitter:image"]', { element(e) { add(e.getAttribute("content"), "social preview"); } })
    .on('link[rel*="icon"]', { element(e) { add(e.getAttribute("href"), "icon"); } })
    .on('link[rel="stylesheet"]', { element(e) { const h = e.getAttribute("href"); if (h) sheets.add(h); } })
    .on("a[href]", { element(e) { const h = e.getAttribute("href"); if (isImage.test(h)) add(h, "link"); } })
    .on("[style]", { element(e) { css(e.getAttribute("style"), "inline style"); } })
    .on("style, script", { text(t) {
      if (text.length < 2000000) text += t.text;
      if (t.lastInTextNode) text += " ";
    } })
    .transform(res).arrayBuffer();

  css(text, "style block");
  for (const m of text.replaceAll("\\/", "/").matchAll(/https?:\/\/[^\s"'<>\\()]+?\.(?:jpe?g|png|gif|webp|avif|svg)(?:\?[^\s"'<>\\()]*)?(?=["'\s\\)]|$)/gi))
    add(m[0], "script data");

  await Promise.all([...sheets].slice(0, 8).map(async (href) => {
    try {
      const sheet = await get(new URL(href, base));
      css((await sheet.res.text()).slice(0, 1000000), "stylesheet", sheet.url);
    } catch { log.push("Skipped stylesheet: " + href); }
  }));

  const counts = {};
  for (const s of found.values()) counts[s] = (counts[s] || 0) + 1;
  for (const [s, n] of Object.entries(counts)) log.push(s + ": " + n);
  log.push("Stylesheets found: " + sheets.size, "Time: " + (Date.now() - started) + " ms");
  return { images: [...found.keys()].map((u) => ({ url: u })), log };
}

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname !== "/api" && pathname !== "/img")
      return new Response(PAGE, { headers: { "content-type": "text/html;charset=utf-8" } });
    const limiter = pathname === "/api" ? env.SCAN_LIMIT : env.IMG_LIMIT;
    const key = request.headers.get("cf-connecting-ip") || "local";
    if (limiter && !(await limiter.limit({ key })).success)
      return Response.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
    try {
      const target = searchParams.get("url");
      if (pathname === "/api") return Response.json(await grab(target));
      const { res } = await get(target, new URL(target).origin + "/");
      const type = res.headers.get("content-type") || "";
      if (!type.startsWith("image/")) throw new Error("Not an image.");
      const name = type.split("/")[1].split(";")[0].split("+")[0];
      return new Response(res.body, { headers: {
        "content-type": type,
        "content-disposition": 'attachment; filename="image.' + name + '"',
        "content-security-policy": "sandbox",
        "x-content-type-options": "nosniff",
      } });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 400 });
    }
  },
};

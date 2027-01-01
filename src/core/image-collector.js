export class ImageCollector {
  constructor(limit = 800) {
    this.limit = limit;
    this.images = new Map();
  }

  add(value, source = "unknown", baseUrl) {
    if (!value || this.images.size >= this.limit) return;

    try {
      const url = new URL(value.trim(), baseUrl);

      if (!["http:", "https:"].includes(url.protocol)) return;

      url.hash = "";

      const existing = this.images.get(url.href);

      if (existing) {
        existing.sources.add(source);
        return;
      }

      this.images.set(url.href, {
        url: url.href,
        sources: new Set([source])
      });
    } catch {}
  }

  getAll() {
    return [...this.images.values()].map(item => ({
      url: item.url,
      sources: [...item.sources]
    }));
  }

  get size() {
    return this.images.size;
  }
}

export class ImageCollector {
  constructor(limit = 800) {
    this.limit = limit;
    this.images = new Map();
  }

  normalize(value, baseUrl) {
    if (typeof value !== "string" || !value.trim()) {
      return null;
    }

    try {
      const url = new URL(
        value.trim().replaceAll("&amp;", "&"),
        baseUrl
      );

      if (!["http:", "https:"].includes(url.protocol)) {
        return null;
      }

      url.hash = "";

      if (url.href.length > 4000) {
        return null;
      }

      return url.href;
    } catch {
      return null;
    }
  }

  add(value, source = "unknown", baseUrl) {
    const url = this.normalize(value, baseUrl);

    if (!url) return false;

    const existing = this.images.get(url);

    if (existing) {
      existing.sources.add(source);
      return true;
    }

    if (this.images.size >= this.limit) {
      return false;
    }

    this.images.set(url, {
      url,
      sources: new Set([source])
    });

    return true;
  }

  addMany(values, source, baseUrl) {
    if (!Array.isArray(values)) return 0;

    let added = 0;

    for (const value of values) {
      if (this.add(value, source, baseUrl)) {
        added++;
      }
    }

    return added;
  }

  has(value, baseUrl) {
    const url = this.normalize(value, baseUrl);

    return url ? this.images.has(url) : false;
  }

  remove(value, baseUrl) {
    const url = this.normalize(value, baseUrl);

    if (!url) return false;

    return this.images.delete(url);
  }

  clear() {
    this.images.clear();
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

  get remaining() {
    return Math.max(0, this.limit - this.images.size);
  }
}

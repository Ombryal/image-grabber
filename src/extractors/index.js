import { extractTencent } from "./sites/tencent/index.js";
import { extractGeneric } from "./generic/html.js";

const extractors = [
  {
    name: "Tencent Comics",
    matches: url =>
      url.hostname === "m.ac.qq.com" ||
      url.hostname === "ac.qq.com",
    extract: extractTencent
  }
];

export async function extractImages(context) {
  const extractor = extractors.find(item =>
    item.matches(context.url)
  );

  if (extractor) {
    const result = await extractor.extract(context);

    return {
      ...result,
      log: [
        "Extractor: " + extractor.name,
        ...(result.log || [])
      ]
    };
  }

  return extractGeneric(context);
}

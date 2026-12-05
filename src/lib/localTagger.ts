"use client";
// Free, in-browser fallback tagger (no API key): MobileNet + COCO-SSD + simple color/light heuristics.
type Models = { mobilenet: import("@tensorflow-models/mobilenet").MobileNet; coco: import("@tensorflow-models/coco-ssd").ObjectDetection };
let models: Promise<Models> | null = null;

function load() {
  if (!models) {
    models = (async () => {
      await import("@tensorflow/tfjs");
      const [mn, cs] = await Promise.all([import("@tensorflow-models/mobilenet"), import("@tensorflow-models/coco-ssd")]);
      const [mobilenet, coco] = await Promise.all([mn.load({ version: 2, alpha: 0.5 }), cs.load({ base: "lite_mobilenet_v2" })]);
      return { mobilenet, coco };
    })();
  }
  return models;
}

const OBJ_MAP: Record<string, string> = {
  person: "people", laptop: "laptop", "cell phone": "phone", keyboard: "coding", mouse: "coding", tv: "screen",
  pizza: "pizza", donut: "snacks", cake: "cake", sandwich: "food", "hot dog": "food", banana: "food", apple: "food", orange: "food",
  cup: "coffee", bottle: "drinks", "wine glass": "drinks", chair: "venue", "dining table": "table", couch: "lounge", bed: "sleeping",
  book: "books", backpack: "swag", handbag: "swag", clock: "clock", "teddy bear": "plushie", scissors: "hardware",
};

function colorTags(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = 32; c.height = 32;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0, 32, 32);
  const d = x.getImageData(0, 0, 32, 32).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4; r /= n; g /= n; b /= n;
  const light = (r + g + b) / 3;
  const tags: string[] = [];
  if (light < 60) tags.push("dark", "night");
  else if (light > 190) tags.push("bright");
  const max = Math.max(r, g, b);
  if (max - Math.min(r, g, b) > 30) tags.push(max === r ? (g > b + 20 ? "orange" : "red") : max === g ? "green" : "blue");
  return tags;
}

export async function tagLocally(img: HTMLImageElement): Promise<string[]> {
  const tags = new Set<string>(colorTags(img));
  try {
    const { mobilenet, coco } = await load();
    const [cls, objs] = await Promise.all([mobilenet.classify(img, 5), coco.detect(img, 20, 0.4)]);
    const people = objs.filter((o) => o.class === "person").length;
    if (people === 1) tags.add("portrait shot");
    if (people >= 2 && people <= 5) tags.add("group photo");
    if (people > 5) tags.add("crowd");
    objs.forEach((o) => OBJ_MAP[o.class] && tags.add(OBJ_MAP[o.class]));
    if (objs.some((o) => o.class === "laptop" || o.class === "keyboard")) tags.add("hacking");
    cls.filter((c) => c.probability > 0.15).forEach((c) => tags.add(c.className.split(",")[0].trim().toLowerCase()));
  } catch {}
  return [...tags].slice(0, 12);
}

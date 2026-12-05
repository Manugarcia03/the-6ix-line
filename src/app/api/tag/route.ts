import { generateText } from "ai";

export const maxDuration = 30;

const MODEL = process.env.AI_TAG_MODEL || "google/gemini-2.5-flash-lite";

export async function POST(req: Request) {
  const { imageUrl, context } = (await req.json()) as { imageUrl?: string; context?: string };
  if (!imageUrl || !imageUrl.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://bxmkanmcqhliynfsjhvf.supabase.co")) {
    return Response.json({ tags: [], title: null, error: "bad image url" }, { status: 400 });
  }
  try {
    const { text } = await generateText({
      model: MODEL,
      messages: [{
        role: "user",
        content: [
          { type: "text", text: `You tag photos from a student hackathon in Toronto (${context ?? "event"}). Return ONLY JSON: {"title": "<4-7 word caption>", "tags": ["8-12 lowercase single or two-word keywords: people count (selfie, group photo, crowd), activities (coding, presenting, eating, sleeping, judging), objects (laptop, hardware, pizza, swag, whiteboard, stage), setting (night, sunrise, skyline, venue), mood (laughing, focused, celebrating), dominant color"]}` },
          { type: "image", image: new URL(imageUrl) },
        ],
      }],
    });
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const tags = Array.isArray(json.tags)
      ? [...new Set((json.tags as unknown[]).map((t) => String(t).toLowerCase().trim()).filter((t) => t && t.length < 30))].slice(0, 12)
      : [];
    return Response.json({ tags, title: typeof json.title === "string" ? json.title.slice(0, 120) : null });
  } catch (e) {
    return Response.json({ tags: [], title: null, error: String(e).slice(0, 200) });
  }
}

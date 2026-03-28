import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

export async function POST(request: NextRequest) {
  const { products } = await request.json();

  if (!products || !Array.isArray(products) || products.length === 0) {
    return NextResponse.json([], { status: 200 });
  }

  try {
    const imgMessage = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 6 }] as any[],
      messages: [
        {
          role: "user",
          content: `Find a product image URL for each of these:

${products.map((p: string, i: number) => `${i + 1}. ${p}`).join("\n")}

Search for each product and find one high-quality image URL (a direct link to a .jpg, .png, or .webp image file — not a webpage). Look for official product photos from manufacturer websites or major retailers.

Respond with ONLY a JSON array, no markdown, no citations, no <cite> tags:
[
  {"name": "product name", "imageUrl": "https://...image.jpg"},
  {"name": "product name", "imageUrl": "https://...image.jpg"},
  {"name": "product name", "imageUrl": "https://...image.jpg"}
]

If you cannot find a direct image URL for a product, use an empty string for imageUrl. Respond with ONLY the JSON array.`,
        },
      ],
    });

    let raw = "";
    for (const block of imgMessage.content) {
      if (block.type === "text") {
        raw += block.text;
      }
    }

    raw = raw.replace(/<\/?cite[^>]*>/g, "");
    raw = raw.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();
    const arrStart = raw.indexOf("[");
    const arrEnd = raw.lastIndexOf("]");
    if (arrStart !== -1 && arrEnd !== -1) {
      raw = raw.slice(arrStart, arrEnd + 1);
    }
    raw = raw.replace(/<\/?cite[^>]*>/g, "");

    const images = JSON.parse(raw);
    return NextResponse.json(images);
  } catch (err) {
    console.error("Images API error:", err);
    return NextResponse.json([], { status: 200 });
  }
}

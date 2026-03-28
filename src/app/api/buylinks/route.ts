import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

export async function POST(request: NextRequest) {
  const { products, query } = await request.json();

  if (!products || !Array.isArray(products) || products.length === 0) {
    return NextResponse.json({ error: "No products provided." }, { status: 400 });
  }

  try {
    const linkMessage = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 9 }] as any[],
      messages: [
        {
          role: "user",
          content: `The user searched for: "${query || ""}". Find the best links for each of these:

${products.map((p: string, i: number) => `${i + 1}. ${p}`).join("\n")}

INSTRUCTIONS:
- For PRODUCTS (electronics, shoes, etc.): Find direct product page URLs on retailers like Amazon, Best Buy, Walmart, etc. Each URL should go to the actual product page where someone can buy the item.
- For LOCAL BUSINESSES/SERVICES (restaurants, barbers, salons, etc.): Find the business's official website, booking page, Yelp page, or Google Maps link. Search for the actual business name to find their real website.

Search for each one individually. After searching, respond with ONLY a JSON array, no markdown, no citations, no <cite> tags:
[
  {"name": "name", "buyLinks": [{"store": "Website label", "url": "https://..."}]}
]

For the "store" label:
- Products: use the retailer name (e.g. "Amazon", "Best Buy")
- Local businesses: use "Website", "Book Online", "Yelp", or "Google Maps" as appropriate

IMPORTANT: Only include real, working URLs you found via search. No made-up URLs. Respond with ONLY the JSON array.`,
        },
      ],
    });

    let linksRaw = "";
    for (const block of linkMessage.content) {
      if (block.type === "text") {
        linksRaw += block.text;
      }
    }

    // Strip cite tags and markdown
    linksRaw = linksRaw.replace(/<\/?cite[^>]*>/g, "");
    linksRaw = linksRaw.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();
    const arrayStart = linksRaw.indexOf("[");
    const arrayEnd = linksRaw.lastIndexOf("]");
    if (arrayStart !== -1 && arrayEnd !== -1) {
      linksRaw = linksRaw.slice(arrayStart, arrayEnd + 1);
    }

    // Strip any remaining cite tags inside the JSON
    linksRaw = linksRaw.replace(/<\/?cite[^>]*>/g, "");

    const buyLinks = JSON.parse(linksRaw);
    return NextResponse.json(buyLinks);
  } catch (err) {
    console.error("Buy links API error:", err);
    return NextResponse.json([], { status: 200 });
  }
}

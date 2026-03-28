import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

interface Tier {
  tier: string;
  name: string;
  priceRange: string;
  description: string;
  features: string[];
  bestFor: string;
}

function stripCiteTags(str: string): string {
  return str.replace(/<\/?cite[^>]*>/g, "").trim();
}

function extractMinPrice(priceRange: string): number {
  const matches = priceRange.match(/\$[\d,]+/g);
  if (!matches) return 0;
  return Math.min(...matches.map((m) => Number(m.replace(/[$,]/g, ""))));
}

export async function POST(request: NextRequest) {
  const { query, budgetMin, budgetMax } = await request.json();

  if (!query || typeof query !== "string" || query.trim().length === 0) {
    return NextResponse.json({ error: "Please provide a product query." }, { status: 400 });
  }

  const hasBudget = budgetMin != null && budgetMax != null;

  try {
    // Single call with web search to get recommendations with real prices
    const recMessage = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 6 }] as any[],
      messages: [
        {
          role: "user",
          content: `I want: "${query.trim()}"

SEARCH INSTRUCTIONS:
- Search for "${query.trim()}" to find REAL, VERIFIED options.
- If the query mentions a specific location (city, neighborhood, etc.), you MUST only recommend options that are actually located there. Search for "${query.trim()}" and verify each recommendation exists at that location with real addresses. Do NOT make up business names — every result must be a real, verifiable place or business.
- If the query is about a product (not a local service), find real products with verified current prices.
${hasBudget
  ? `
BUDGET: $${budgetMin} to $${budgetMax}.
- Search for "${query.trim()} under $${budgetMax}" and "${query.trim()} between $${budgetMin} and $${budgetMax}".
- Every option must cost between $${budgetMin} and $${budgetMax}. NO EXCEPTIONS.
- Good = lower end, Better = middle, Best = upper end but still under $${budgetMax}.`
  : "I have no specific budget. Recommend options at entry-level, mid-range, and premium price points."}

Search and verify each recommendation. Return ONLY a JSON object (no markdown, no citations, no <cite> tags, no extra text):

{"product":"category name","tiers":[
  {"tier":"Good","name":"exact product name","priceRange":"$X – $X","description":"1-2 plain sentences","features":["Label: value"],"bestFor":"who"},
  {"tier":"Better","name":"exact product name","priceRange":"$X – $X","description":"1-2 plain sentences","features":["Label: value"],"bestFor":"who"},
  {"tier":"Best","name":"exact product name","priceRange":"$X – $X","description":"1-2 plain sentences","features":["Label: value"],"bestFor":"who"}
]}

RULES:
- "priceRange" should reflect the real price or price range you found via search (e.g. "$249 – $279").${hasBudget ? ` Every price must be between $${budgetMin} and $${budgetMax}.` : ""}
- "name" must be the real name of the product or business. For local services, include the business name and specific service (e.g. "Fellow Barber – Classic Haircut").
- Good = lowest price, Better = mid price, Best = highest price.
- All 3 tiers must use the same 6 feature labels in the same order.
- For local services, use labels like "Location", "Rating", "Walk-ins", etc.
- If a lower tier lacks a feature, still list it (e.g. "ANC: No" or "Appointments: Walk-in only").
- No citations or HTML tags anywhere in the JSON.`,
        },
      ],
    });

    // Extract text blocks only
    let recRaw = "";
    for (const block of recMessage.content) {
      if (block.type === "text") {
        recRaw += block.text;
      }
    }

    // Strip cite tags
    recRaw = stripCiteTags(recRaw);

    // Find JSON object
    recRaw = recRaw.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();
    const objStart = recRaw.indexOf("{");
    const objEnd = recRaw.lastIndexOf("}");
    if (objStart !== -1 && objEnd !== -1) {
      recRaw = recRaw.slice(objStart, objEnd + 1);
    }

    // Strip any remaining cite tags inside JSON strings
    recRaw = recRaw.replace(/<\/?cite[^>]*>/g, "");

    const recommendations = JSON.parse(recRaw);

    // Clean all fields and sort by price
    if (recommendations.tiers) {
      for (const tier of recommendations.tiers as Tier[]) {
        tier.name = stripCiteTags(tier.name);
        tier.description = stripCiteTags(tier.description);
        tier.priceRange = stripCiteTags(tier.priceRange);
        tier.bestFor = stripCiteTags(tier.bestFor);
        tier.features = tier.features.map(stripCiteTags);
      }

      // Sort by price ascending and relabel
      recommendations.tiers.sort((a: Tier, b: Tier) => extractMinPrice(a.priceRange) - extractMinPrice(b.priceRange));
      const labels = ["Good", "Better", "Best"];
      recommendations.tiers.forEach((tier: Tier, i: number) => {
        tier.tier = labels[i];
      });
    }

    return NextResponse.json(recommendations);
  } catch (err) {
    console.error("Recommend API error:", err);
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Failed to get recommendations: ${errorMessage}` }, { status: 500 });
  }
}

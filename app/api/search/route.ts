import { NextRequest, NextResponse } from "next/server";
import { scrapeRightmove } from "@/lib/rightmove";
import { enrichProperties } from "@/lib/osm";
import { scoreProperty } from "@/lib/scoring";
import { EnrichedProperty, SearchParams, SearchResponse } from "@/lib/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const params: SearchParams = {
    location: searchParams.get("location") || "East London",
    listingType: (searchParams.get("listingType") as "buy" | "rent") || "rent",
    minBedrooms: parseInt(searchParams.get("minBedrooms") || "1"),
    maxBedrooms: parseInt(searchParams.get("maxBedrooms") || "2"),
    minPrice: searchParams.get("minPrice") ? parseInt(searchParams.get("minPrice")!) : undefined,
    maxPrice: searchParams.get("maxPrice") ? parseInt(searchParams.get("maxPrice")!) : undefined,
    page: parseInt(searchParams.get("page") || "0"),
  };

  try {
    // Step 1: Scrape Rightmove
    const { properties: rawProperties, totalResults } = await scrapeRightmove(params);

    if (rawProperties.length === 0) {
      return NextResponse.json({
        properties: [],
        totalResults: 0,
        searchArea: params.location,
      } satisfies SearchResponse);
    }

    // Step 2: Enrich with OSM data (limit to first 12 to keep response fast)
    const toEnrich = rawProperties.slice(0, 12);
    const osmData = await enrichProperties(toEnrich, 2);

    // Step 3: Score each property
    const enrichedProperties: EnrichedProperty[] = toEnrich.map((raw) => {
      const osm = osmData.get(raw.id) || null;
      const scores = scoreProperty(raw, osm);
      return { raw, osm, scores };
    });

    // Sort by overall score descending
    enrichedProperties.sort((a, b) => b.scores.overall - a.scores.overall);

    return NextResponse.json({
      properties: enrichedProperties,
      totalResults,
      searchArea: params.location,
    } satisfies SearchResponse);
  } catch (error) {
    console.error("Search failed:", error);
    return NextResponse.json(
      { error: "Search failed. Please try again." },
      { status: 500 }
    );
  }
}

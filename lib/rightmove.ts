import * as cheerio from "cheerio";
import { RawProperty, SearchParams } from "./types";

const RIGHTMOVE_BASE = "https://www.rightmove.co.uk";

const LOCATION_CODES: Record<string, string> = {
  "east london": "REGION%5E93929",
  "north london": "REGION%5E93930",
  "south london": "REGION%5E93932",
  "west london": "REGION%5E93933",
  "central london": "REGION%5E93928",
  london: "REGION%5E87490",
  hackney: "REGION%5E93953",
  "tower hamlets": "REGION%5E93965",
  newham: "REGION%5E93958",
  walthamstow: "REGION%5E87562",
  stratford: "REGION%5E87533",
  bow: "REGION%5E61228",
  lewisham: "REGION%5E93956",
  greenwich: "REGION%5E93951",
  southwark: "REGION%5E93963",
  lambeth: "REGION%5E93955",
  camden: "REGION%5E93943",
  islington: "REGION%5E93954",
};

function getLocationCode(location: string): string {
  const key = location.toLowerCase().trim();
  return LOCATION_CODES[key] || LOCATION_CODES["east london"];
}

function buildSearchUrl(params: SearchParams): string {
  const locationCode = getLocationCode(params.location);
  const isRent = params.listingType === "rent";
  const basePath = isRent ? "/property-to-rent/find.html" : "/property-for-sale/find.html";

  // Default max price: 500k for buy, no default for rent
  const maxPrice = params.maxPrice ?? (isRent ? undefined : 500000);

  const parts = [
    `locationIdentifier=${locationCode}`,
    `minBedrooms=${params.minBedrooms}`,
    `maxBedrooms=${params.maxBedrooms}`,
    `propertyTypes=flat`,
    `includeSSTC=false`,
    `mustHave=`,
    `dontShow=`,
    `furnishTypes=`,
    `keywords=`,
  ];

  if (params.minPrice) parts.push(`minPrice=${params.minPrice}`);
  if (maxPrice) parts.push(`maxPrice=${maxPrice}`);
  if (params.page && params.page > 0) {
    parts.push(`index=${params.page * 24}`);
  }

  return `${RIGHTMOVE_BASE}${basePath}?${parts.join("&")}`;
}

export async function scrapeRightmove(params: SearchParams): Promise<{
  properties: RawProperty[];
  totalResults: number;
}> {
  const url = buildSearchUrl(params);
  console.log(`Scraping Rightmove: ${url}`);

  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-GB,en;q=0.9",
    },
  });

  if (!response.ok) {
    throw new Error(`Rightmove returned ${response.status}: ${response.statusText}`);
  }

  const html = await response.text();
  return parseSearchResults(html, params.listingType);
}

function parseSearchResults(
  html: string,
  listingType: "buy" | "rent"
): {
  properties: RawProperty[];
  totalResults: number;
} {
  const $ = cheerio.load(html);
  const properties: RawProperty[] = [];
  const channel = listingType === "rent" ? "RES_LET" : "RES_BUY";

  // Get total results count
  const resultsCountEl = $('[class*="ResultsCount"] p span').first();
  const totalResults = parseInt(resultsCountEl.text().replace(/,/g, "")) || 0;

  // Each property has an anchor like <a id="prop172415441">
  // followed by a card container with data-testid="propertyCard-N"
  $('a[id^="prop"]').each((_, anchor) => {
    const $anchor = $(anchor);
    const id = $anchor.attr("id")?.replace("prop", "") || "";
    if (!id) return;

    // The card wrapper is the parent of the anchor
    const $wrapper = $anchor.parent();

    // Address from aria-label
    const addressEl = $wrapper.find('[data-testid="property-address"] address');
    const addressLabel = addressEl.attr("aria-label") || "";
    const address = addressLabel.replace(/^Property address:\s*/i, "").trim();

    // Price
    const priceEl = $wrapper.find('[class*="PropertyPrice_price__"]');
    const price = priceEl.text().replace(/\s+/g, " ").trim();

    // Bedrooms
    const bedroomEl = $wrapper.find('[class*="PropertyInformation_bedroomsCount"]');
    const bedrooms = parseInt(bedroomEl.text().trim()) || 0;

    // Property type
    const typeEl = $wrapper.find('[class*="PropertyInformation_propertyType"]');
    const propertyType = typeEl.attr("aria-label") || typeEl.text().trim();

    // Description
    const descEl = $wrapper.find('[data-testid="property-description"]');
    const description = descEl.text().trim();

    // Image - first property image src
    const imgEl = $wrapper.find('.propertyCard-img img[src*="rightmove"]').first();
    const imageUrl = imgEl.attr("src") || "";

    // Agent / marketed by
    const agentEl = $wrapper.find('[data-testid="marketed-by-text"]');
    const agent = agentEl.text().trim();

    // Link
    const link = `${RIGHTMOVE_BASE}/properties/${id}#/?channel=${channel}`;

    properties.push({
      id,
      title: address || `Property ${id}`,
      price: price || "Price on request",
      address,
      bedrooms,
      description,
      link,
      imageUrl,
      propertyType,
      floorInfo: extractFloorInfo(description, propertyType),
      agent,
    });
  });

  return { properties, totalResults };
}

function extractFloorInfo(description: string, title: string): string {
  const combined = `${description} ${title}`.toLowerCase();
  const floorPatterns = [
    /(\d+)(?:st|nd|rd|th)\s+floor/i,
    /floor\s+(\d+)/i,
    /level\s+(\d+)/i,
    /ground\s+floor/i,
    /first\s+floor/i,
    /second\s+floor/i,
    /third\s+floor/i,
    /fourth\s+floor/i,
    /fifth\s+floor/i,
    /sixth\s+floor/i,
    /top\s+floor/i,
    /upper\s+floor/i,
    /penthouse/i,
  ];

  for (const pattern of floorPatterns) {
    const match = combined.match(pattern);
    if (match) return match[0];
  }

  return "";
}

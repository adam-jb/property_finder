import { OSMData, RawProperty } from "./types";

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";
const OVERPASS_BASE = "https://overpass-api.de/api/interpreter";

// Rate limiting for Nominatim (max 1 request per second)
let lastNominatimRequest = 0;
async function rateLimitNominatim() {
  const now = Date.now();
  const timeSinceLast = now - lastNominatimRequest;
  if (timeSinceLast < 1100) {
    await new Promise((resolve) => setTimeout(resolve, 1100 - timeSinceLast));
  }
  lastNominatimRequest = Date.now();
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  await rateLimitNominatim();

  // Append London UK to help geocoding
  const query = address.includes("London") ? address : `${address}, London, UK`;

  try {
    const res = await fetch(
      `${NOMINATIM_BASE}/search?` +
        new URLSearchParams({
          q: query,
          format: "json",
          limit: "1",
          countrycodes: "gb",
        }),
      {
        headers: {
          "User-Agent": "PropertyFinder/1.0 (personal project)",
        },
      }
    );

    if (!res.ok) return null;
    const data: NominatimResult[] = await res.json();
    if (data.length === 0) return null;

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  } catch (err) {
    console.error(`Geocoding failed for "${address}":`, err);
    return null;
  }
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

async function queryOverpass(query: string): Promise<OverpassElement[]> {
  try {
    const res = await fetch(OVERPASS_BASE, {
      method: "POST",
      body: `data=${encodeURIComponent(query)}`,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    if (!res.ok) {
      console.error(`Overpass API error: ${res.status}`);
      return [];
    }
    const data = await res.json();
    return data.elements || [];
  } catch (err) {
    console.error("Overpass query failed:", err);
    return [];
  }
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getElementCoords(el: OverpassElement): { lat: number; lon: number } | null {
  if (el.lat !== undefined && el.lon !== undefined) return { lat: el.lat, lon: el.lon };
  if (el.center) return el.center;
  return null;
}

export async function enrichWithOSM(property: RawProperty): Promise<OSMData | null> {
  const coords = await geocodeAddress(property.address);
  if (!coords) return null;

  const { lat, lng } = coords;
  const radius = 1500; // 1.5km search radius

  // Single Overpass query for all data we need
  const query = `
    [out:json][timeout:25];
    (
      // Tube stations
      node["station"="subway"](around:${radius},${lat},${lng});
      node["railway"="station"]["network"~"London Underground|Elizabeth line|DLR"](around:${radius},${lat},${lng});
      // Green spaces
      way["leisure"="park"](around:${radius},${lat},${lng});
      way["leisure"="garden"](around:${radius},${lat},${lng});
      way["landuse"="grass"](around:${radius},${lat},${lng});
      relation["leisure"="park"](around:${radius},${lat},${lng});
      // Main roads
      way["highway"="primary"](around:200,${lat},${lng});
      way["highway"="trunk"](around:200,${lat},${lng});
      way["highway"="a_road"](around:200,${lat},${lng});
      way["highway"="secondary"](around:200,${lat},${lng});
    );
    out center;
  `;

  const elements = await queryOverpass(query);

  // Process tube stations
  const tubeStations = elements
    .filter(
      (el) =>
        el.tags?.station === "subway" ||
        (el.tags?.railway === "station" &&
          (el.tags?.network?.includes("London Underground") ||
            el.tags?.network?.includes("DLR") ||
            el.tags?.network?.includes("Elizabeth")))
    )
    .map((el) => {
      const c = getElementCoords(el);
      if (!c) return null;
      return {
        name: el.tags?.name || "Unknown station",
        distanceMeters: Math.round(haversineDistance(lat, lng, c.lat, c.lon)),
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  // Process green spaces
  const greenSpaces = elements
    .filter(
      (el) =>
        el.tags?.leisure === "park" ||
        el.tags?.leisure === "garden" ||
        el.tags?.landuse === "grass"
    )
    .map((el) => {
      const c = getElementCoords(el);
      if (!c) return null;
      return {
        name: el.tags?.name || "Green space",
        distanceMeters: Math.round(haversineDistance(lat, lng, c.lat, c.lon)),
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 5);

  // Process main roads
  const mainRoads = elements
    .filter(
      (el) =>
        el.tags?.highway === "primary" ||
        el.tags?.highway === "trunk" ||
        el.tags?.highway === "secondary" ||
        el.tags?.highway === "a_road"
    )
    .map((el) => {
      const c = getElementCoords(el);
      if (!c) return null;
      return {
        name: el.tags?.name || el.tags?.ref || "Main road",
        distanceMeters: Math.round(haversineDistance(lat, lng, c.lat, c.lon)),
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  return {
    lat,
    lng,
    nearestTubeStation: tubeStations[0] || null,
    greenSpaces,
    nearestMainRoad: mainRoads[0] || null,
    isOnMainRoad: mainRoads.length > 0 && mainRoads[0].distanceMeters < 50,
  };
}

export async function enrichProperties(
  properties: RawProperty[],
  maxConcurrent: number = 3
): Promise<Map<string, OSMData | null>> {
  const results = new Map<string, OSMData | null>();

  // Process in batches to respect rate limits
  for (let i = 0; i < properties.length; i += maxConcurrent) {
    const batch = properties.slice(i, i + maxConcurrent);
    const batchResults = await Promise.all(batch.map((p) => enrichWithOSM(p)));
    batch.forEach((p, idx) => results.set(p.id, batchResults[idx]));
  }

  return results;
}

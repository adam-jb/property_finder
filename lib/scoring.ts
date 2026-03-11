import { RawProperty, OSMData, ScoreBreakdown } from "./types";

const WEIGHTS = {
  buildingType: 0.2,
  floorLevel: 0.2,
  tubeDistance: 0.2,
  greenSpace: 0.2,
  roadQuietness: 0.2,
};

// Keywords that suggest council/social housing or "ugly" buildings
const COUNCIL_KEYWORDS = [
  "council",
  "local authority",
  "housing association",
  "social housing",
  "ex-council",
  "ex council",
  "tower block",
  "estate",
  "maisonette",
  "purpose built",
  "purpose-built",
  "1960s",
  "1970s",
  "1950s",
  "brutalist",
  "concrete",
  "block of flats",
];

const LIFT_KEYWORDS = ["no lift", "no elevator", "walk up", "walk-up", "without lift"];

function scoreBuildingType(property: RawProperty): number {
  const text = `${property.title} ${property.description} ${property.propertyType} ${property.agent}`.toLowerCase();
  let score = 0;

  for (const keyword of COUNCIL_KEYWORDS) {
    if (text.includes(keyword)) {
      score += 15;
    }
  }

  // Cap at 100
  return Math.min(score, 100);
}

function scoreFloorLevel(property: RawProperty): number {
  const text = `${property.floorInfo} ${property.description}`.toLowerCase();
  let score = 0;

  // Check floor number
  const floorMatch = text.match(/(\d+)(?:st|nd|rd|th)\s+floor/);
  if (floorMatch) {
    const floor = parseInt(floorMatch[1]);
    if (floor >= 3) score += 50;
    if (floor >= 5) score += 20;
    if (floor >= 8) score += 10;
  }

  // Named floors
  if (text.includes("third floor")) score += 50;
  if (text.includes("fourth floor")) score += 60;
  if (text.includes("fifth floor")) score += 70;
  if (text.includes("top floor")) score += 60;
  if (text.includes("upper floor")) score += 40;
  if (text.includes("penthouse")) score += 40;

  // Bonus for no lift
  for (const keyword of LIFT_KEYWORDS) {
    if (text.includes(keyword)) {
      score += 30;
      break;
    }
  }

  return Math.min(score, 100);
}

function scoreTubeDistance(osm: OSMData | null): number {
  if (!osm || !osm.nearestTubeStation) return 50; // Unknown = neutral

  const distanceMeters = osm.nearestTubeStation.distanceMeters;
  // 800m ≈ 10 min walk. We want >= 10 min walk
  if (distanceMeters >= 1200) return 100;
  if (distanceMeters >= 800) return 80;
  if (distanceMeters >= 600) return 50;
  if (distanceMeters >= 400) return 30;
  return 10;
}

function scoreGreenSpace(osm: OSMData | null): number {
  if (!osm) return 50;

  const parks = osm.greenSpaces;
  if (parks.length === 0) return 10;

  let score = 0;

  // Nearest park distance
  const nearest = parks[0].distanceMeters;
  if (nearest < 200) score += 50;
  else if (nearest < 500) score += 35;
  else if (nearest < 800) score += 20;
  else score += 10;

  // Number of nearby green spaces
  if (parks.length >= 3) score += 30;
  else if (parks.length >= 2) score += 20;
  else score += 10;

  // Bonus for very close parks
  const veryClose = parks.filter((p) => p.distanceMeters < 300).length;
  score += veryClose * 10;

  return Math.min(score, 100);
}

function scoreRoadQuietness(osm: OSMData | null): number {
  if (!osm) return 50;

  if (osm.isOnMainRoad) return 10;

  if (!osm.nearestMainRoad) return 90; // No main roads nearby = quiet

  const dist = osm.nearestMainRoad.distanceMeters;
  if (dist > 150) return 90;
  if (dist > 100) return 70;
  if (dist > 50) return 50;
  return 30;
}

export function scoreProperty(property: RawProperty, osm: OSMData | null): ScoreBreakdown {
  const buildingType = scoreBuildingType(property);
  const floorLevel = scoreFloorLevel(property);
  const tubeDistance = scoreTubeDistance(osm);
  const greenSpace = scoreGreenSpace(osm);
  const roadQuietness = scoreRoadQuietness(osm);

  const overall = Math.round(
    buildingType * WEIGHTS.buildingType +
      floorLevel * WEIGHTS.floorLevel +
      tubeDistance * WEIGHTS.tubeDistance +
      greenSpace * WEIGHTS.greenSpace +
      roadQuietness * WEIGHTS.roadQuietness
  );

  return {
    buildingType,
    floorLevel,
    tubeDistance,
    greenSpace,
    roadQuietness,
    overall,
  };
}

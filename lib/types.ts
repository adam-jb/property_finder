export interface SearchParams {
  location: string;
  listingType: "buy" | "rent";
  minBedrooms: number;
  maxBedrooms: number;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
}

export interface RawProperty {
  id: string;
  title: string;
  price: string;
  address: string;
  bedrooms: number;
  description: string;
  link: string;
  imageUrl: string;
  propertyType: string;
  floorInfo: string;
  agent: string;
}

export interface OSMData {
  lat: number;
  lng: number;
  nearestTubeStation: { name: string; distanceMeters: number } | null;
  greenSpaces: { name: string; distanceMeters: number }[];
  nearestMainRoad: { name: string; distanceMeters: number } | null;
  isOnMainRoad: boolean;
}

export interface ScoreBreakdown {
  buildingType: number;
  floorLevel: number;
  tubeDistance: number;
  greenSpace: number;
  roadQuietness: number;
  overall: number;
}

export interface EnrichedProperty {
  raw: RawProperty;
  osm: OSMData | null;
  scores: ScoreBreakdown;
}

export interface SearchResponse {
  properties: EnrichedProperty[];
  totalResults: number;
  searchArea: string;
}

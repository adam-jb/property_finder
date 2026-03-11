"use client";

import { useState } from "react";
import SearchForm from "@/components/SearchForm";
import PropertyCard from "@/components/PropertyCard";
import { EnrichedProperty } from "@/lib/types";

type SortBy = "score" | "price" | "tube";

export default function Home() {
  const [properties, setProperties] = useState<EnrichedProperty[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalResults, setTotalResults] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("score");

  const handleSearch = async (params: {
    location: string;
    listingType: "buy" | "rent";
    minBedrooms: number;
    maxBedrooms: number;
    maxPrice?: number;
  }) => {
    setIsLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const query = new URLSearchParams({
        location: params.location,
        listingType: params.listingType,
        minBedrooms: params.minBedrooms.toString(),
        maxBedrooms: params.maxBedrooms.toString(),
      });
      if (params.maxPrice) query.set("maxPrice", params.maxPrice.toString());

      const res = await fetch(`/api/search?${query}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Search failed");
      }

      const data = await res.json();
      setProperties(data.properties);
      setTotalResults(data.totalResults);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setProperties([]);
    } finally {
      setIsLoading(false);
    }
  };

  const sortedProperties = [...properties].sort((a, b) => {
    switch (sortBy) {
      case "score":
        return b.scores.overall - a.scores.overall;
      case "price": {
        const priceA = parseInt(a.raw.price.replace(/[^0-9]/g, "")) || 0;
        const priceB = parseInt(b.raw.price.replace(/[^0-9]/g, "")) || 0;
        return priceA - priceB;
      }
      case "tube":
        return (
          (b.osm?.nearestTubeStation?.distanceMeters || 0) -
          (a.osm?.nearestTubeStation?.distanceMeters || 0)
        );
      default:
        return 0;
    }
  });

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Property Finder</h1>
          <p className="text-sm text-gray-500 mt-1">
            Find flats scored by your preferences: character buildings, high floors, distance from tube, green space &amp; quiet streets
          </p>
        </div>

        <SearchForm onSearch={handleSearch} isLoading={isLoading} />

        {isLoading && (
          <div className="mt-8 space-y-4">
            <p className="text-sm text-gray-500">
              Searching Rightmove and enriching with map data... This may take 30-60 seconds.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="border border-gray-200 rounded-lg overflow-hidden bg-white animate-pulse">
                  <div className="h-48 bg-gray-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-6 bg-gray-200 rounded w-1/3" />
                    <div className="space-y-2">
                      <div className="h-2 bg-gray-200 rounded" />
                      <div className="h-2 bg-gray-200 rounded" />
                      <div className="h-2 bg-gray-200 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
            {error}
          </div>
        )}

        {!isLoading && hasSearched && properties.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-600">
                Showing {properties.length} of {totalResults.toLocaleString()} results
              </p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortBy)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm"
                >
                  <option value="score">Best Match</option>
                  <option value="price">Price (Low to High)</option>
                  <option value="tube">Furthest from Tube</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedProperties.map((property) => (
                <PropertyCard key={property.raw.id} property={property} />
              ))}
            </div>
          </div>
        )}

        {!isLoading && hasSearched && properties.length === 0 && !error && (
          <div className="mt-8 text-center py-12">
            <p className="text-gray-500">No properties found. Try a different area or adjust your filters.</p>
          </div>
        )}
      </div>
    </main>
  );
}

"use client";

import { useState } from "react";

interface SearchFormProps {
  onSearch: (params: {
    location: string;
    listingType: "buy" | "rent";
    minBedrooms: number;
    maxBedrooms: number;
    maxPrice?: number;
  }) => void;
  isLoading: boolean;
}

export default function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [location, setLocation] = useState("East London");
  const [listingType, setListingType] = useState<"buy" | "rent">("rent");
  const [minBedrooms, setMinBedrooms] = useState(1);
  const [maxBedrooms, setMaxBedrooms] = useState(2);
  const [maxPrice, setMaxPrice] = useState<string>("2000");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(maxPrice);
    onSearch({
      location,
      listingType,
      minBedrooms,
      maxBedrooms,
      maxPrice: parsed > 0 ? parsed : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex flex-wrap gap-4 items-end">
        {/* Location */}
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-gray-600 mb-1">Area</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. East London, Hackney..."
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        {/* Buy / Rent Toggle */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
          <div className="flex rounded overflow-hidden border border-gray-300">
            <button
              type="button"
              onClick={() => { setListingType("rent"); setMaxPrice("2000"); }}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                listingType === "rent"
                  ? "bg-purple-600 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              Rent
            </button>
            <button
              type="button"
              onClick={() => { setListingType("buy"); setMaxPrice("500000"); }}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                listingType === "buy"
                  ? "bg-purple-600 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              Buy
            </button>
          </div>
        </div>

        {/* Bedrooms */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Bedrooms</label>
          <div className="flex items-center gap-2">
            <select
              value={minBedrooms}
              onChange={(e) => setMinBedrooms(parseInt(e.target.value))}
              className="border border-gray-300 rounded px-2 py-2 text-sm"
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span className="text-gray-400">to</span>
            <select
              value={maxBedrooms}
              onChange={(e) => setMaxBedrooms(parseInt(e.target.value))}
              className="border border-gray-300 rounded px-2 py-2 text-sm"
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Max Price */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Max Price {listingType === "rent" ? "(pcm)" : ""}
          </label>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={listingType === "buy" ? "500000" : "2000"}
            className="w-28 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        {/* Search Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-medium py-2 px-6 rounded text-sm transition-colors"
        >
          {isLoading ? "Searching..." : "Search"}
        </button>
      </div>

      <p className="text-xs text-gray-400 mt-2">
        Searches for flats matching your preferences: high floors, council-style buildings, far from tube, near green space, quiet streets
      </p>
    </form>
  );
}

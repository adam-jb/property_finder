"use client";

import { EnrichedProperty } from "@/lib/types";
import ScoreBreakdown from "./ScoreBreakdown";

function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

function walkTime(meters: number): string {
  const minutes = Math.round(meters / 80); // ~80m per minute walking
  return `${minutes} min walk`;
}

export default function PropertyCard({ property }: { property: EnrichedProperty }) {
  const { raw, osm, scores } = property;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
      {/* Image */}
      <div className="relative">
        {raw.imageUrl ? (
          <img
            src={raw.imageUrl}
            alt={raw.title}
            className="w-full h-48 object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-48 bg-gray-100 flex items-center justify-center text-gray-400">
            No image
          </div>
        )}
        <div className="absolute top-2 right-2 bg-black/75 text-white text-sm font-bold px-2 py-1 rounded">
          Score: {scores.overall}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* Title & Price */}
        <div>
          <h3 className="font-semibold text-gray-900 text-sm leading-tight">{raw.title}</h3>
          <p className="text-lg font-bold text-green-700 mt-1">{raw.price}</p>
        </div>

        {/* Key Facts */}
        <div className="flex flex-wrap gap-2 text-xs">
          {raw.bedrooms > 0 && (
            <span className="bg-gray-100 px-2 py-1 rounded">{raw.bedrooms} bed</span>
          )}
          {raw.floorInfo && (
            <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded">{raw.floorInfo}</span>
          )}
          {raw.propertyType && (
            <span className="bg-gray-100 px-2 py-1 rounded">{raw.propertyType}</span>
          )}
        </div>

        {/* OSM Data */}
        {osm && (
          <div className="text-xs text-gray-600 space-y-1">
            {osm.nearestTubeStation && (
              <p>
                🚇 {osm.nearestTubeStation.name} — {formatDistance(osm.nearestTubeStation.distanceMeters)} ({walkTime(osm.nearestTubeStation.distanceMeters)})
              </p>
            )}
            {osm.greenSpaces.length > 0 && (
              <p>
                🌳 {osm.greenSpaces[0].name} — {formatDistance(osm.greenSpaces[0].distanceMeters)}
                {osm.greenSpaces.length > 1 && ` (+${osm.greenSpaces.length - 1} more)`}
              </p>
            )}
            {osm.isOnMainRoad ? (
              <p className="text-red-600">⚠️ On main road ({osm.nearestMainRoad?.name})</p>
            ) : osm.nearestMainRoad ? (
              <p>🤫 Nearest main road: {formatDistance(osm.nearestMainRoad.distanceMeters)}</p>
            ) : (
              <p className="text-green-700">✓ No major roads nearby</p>
            )}
          </div>
        )}

        {/* Score Breakdown */}
        <ScoreBreakdown scores={scores} />

        {/* Description snippet */}
        {raw.description && (
          <p className="text-xs text-gray-500 line-clamp-2">{raw.description}</p>
        )}

        {/* Link */}
        <a
          href={raw.link}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium py-2 px-4 rounded transition-colors"
        >
          View on Rightmove
        </a>
      </div>
    </div>
  );
}

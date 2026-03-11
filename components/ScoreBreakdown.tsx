"use client";

import { ScoreBreakdown as ScoreBreakdownType } from "@/lib/types";

const LABELS: Record<keyof Omit<ScoreBreakdownType, "overall">, { label: string; emoji: string }> = {
  buildingType: { label: "Building Character", emoji: "🏢" },
  floorLevel: { label: "High Floor / No Lift", emoji: "🪜" },
  tubeDistance: { label: "Far from Tube", emoji: "🚇" },
  greenSpace: { label: "Green Space", emoji: "🌳" },
  roadQuietness: { label: "Quiet Location", emoji: "🤫" },
};

function getBarColor(score: number): string {
  if (score >= 70) return "bg-green-500";
  if (score >= 40) return "bg-yellow-500";
  return "bg-red-400";
}

export default function ScoreBreakdown({ scores }: { scores: ScoreBreakdownType }) {
  const categories = Object.entries(LABELS) as [keyof typeof LABELS, (typeof LABELS)[keyof typeof LABELS]][];

  return (
    <div className="space-y-1.5">
      {categories.map(([key, { label, emoji }]) => {
        const score = scores[key];
        return (
          <div key={key} className="flex items-center gap-2 text-xs">
            <span className="w-4 text-center">{emoji}</span>
            <span className="w-32 text-gray-600 truncate">{label}</span>
            <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${getBarColor(score)}`}
                style={{ width: `${score}%` }}
              />
            </div>
            <span className="w-7 text-right text-gray-500 font-mono">{score}</span>
          </div>
        );
      })}
    </div>
  );
}

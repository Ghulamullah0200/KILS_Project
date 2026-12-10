"use client";

import React from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export interface SkillRadarPoint {
  subject: string;
  score: number;
  fullMark: number;
}

export function SkillRadarChart({ data }: { data: SkillRadarPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-muted border border-dashed border-line rounded">
        Complete a 3C Test to visualize your skill radar.
      </div>
    );
  }

  return (
    <div className="h-64 w-full" aria-label="Skill 3C score radar chart">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
          <PolarGrid stroke="#D8DEE6" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: "#1F2937", fontSize: 12, fontWeight: 600 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: "#6B7280", fontSize: 10 }}
          />
          <Radar
            name="Score"
            dataKey="score"
            stroke="#0E7C86"
            fill="#0E7C86"
            fillOpacity={0.22}
            strokeWidth={2}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #D8DEE6",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

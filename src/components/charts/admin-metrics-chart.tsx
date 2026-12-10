"use client";

import React from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export function AdminRoleBarChart({
  data,
}: {
  data: { role: string; count: number }[];
}) {
  return (
    <div className="h-64 w-full" aria-label="Users by role chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#D8DEE6" />
          <XAxis dataKey="role" tick={{ fill: "#1F2937", fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: "#6B7280", fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #D8DEE6",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="count" name="Users" fill="#0A1330" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AdminActivityLineChart({
  data,
}: {
  data: { day: string; tests: number; reviews: number }[];
}) {
  return (
    <div className="h-64 w-full" aria-label="Platform activity over time chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#D8DEE6" />
          <XAxis dataKey="day" tick={{ fill: "#1F2937", fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: "#6B7280", fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #D8DEE6",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          />
          <Line
            type="monotone"
            dataKey="tests"
            name="3C Tests"
            stroke="#0E7C86"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="reviews"
            name="Peer Reviews"
            stroke="#0A1330"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

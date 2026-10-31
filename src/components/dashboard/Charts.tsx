"use client";

import React from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// Default monthly cost vs budget data matching design system Screen 1
const defaultCostVsBudgetData = [
  { month: "Jan", actualCost: 1.2, budget: 1.5 },
  { month: "Feb", actualCost: 2.1, budget: 2.4 },
  { month: "Mar", actualCost: 3.4, budget: 3.2 },
  { month: "Apr", actualCost: 4.0, budget: 4.5 },
  { month: "May", actualCost: 4.8, budget: 5.2 },
  { month: "Jun", actualCost: 5.5, budget: 6.0 },
  { month: "Jul", actualCost: 6.2, budget: 6.8 },
  { month: "Aug", actualCost: 7.1, budget: 7.5 },
  { month: "Sep", actualCost: 7.8, budget: 8.0 },
  { month: "Oct", actualCost: 8.2, budget: 8.5 },
  { month: "Nov", actualCost: 8.9, budget: 9.2 },
  { month: "Dec", actualCost: 9.4, budget: 9.8 },
];

export function ProjectCostVsBudgetChart({
  data = defaultCostVsBudgetData,
}: {
  data?: any[];
}) {
  return (
    <div className="w-full h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="colorBudget" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e2e8f0"
            className="dark:stroke-slate-800"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: "#e2e8f0" }}
          />
          <YAxis
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `${val}M ETB`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0f172a",
              borderColor: "#1e293b",
              borderRadius: "0.75rem",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            formatter={(value: any, name: any) => [
              `${Number(value).toFixed(2)}M ETB`,
              name === "actualCost" ? "Actual Cost" : "Budget",
            ]}
          />
          <Area
            type="monotone"
            dataKey="actualCost"
            stroke="#06b6d4"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#colorActual)"
            name="actualCost"
          />
          <Area
            type="monotone"
            dataKey="budget"
            stroke="#10b981"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#colorBudget)"
            name="budget"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// Donut Chart for Project Status
export function ProjectStatusDonutChart({
  onTrack = 7,
  atRisk = 3,
  delayed = 2,
}: {
  onTrack?: number;
  atRisk?: number;
  delayed?: number;
}) {
  const total = onTrack + atRisk + delayed;
  const data = [
    { name: "On Track", value: onTrack, color: "#10b981" },
    { name: "At Risk", value: atRisk, color: "#f59e0b" },
    { name: "Delayed", value: delayed, color: "#ef4444" },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 h-[280px]">
      <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
              strokeWidth={0}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#1e293b",
                borderRadius: "0.5rem",
                color: "#ffffff",
                fontSize: "12px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* Center Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
            {total}
          </span>
          <span className="text-[11px] font-medium text-slate-400 leading-tight">
            Total Projects
          </span>
        </div>
      </div>

      {/* Legend list on the right */}
      <div className="flex-1 space-y-3 w-full pr-2">
        {data.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between text-xs font-medium"
          >
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-slate-600 dark:text-slate-300">
                {item.name}
              </span>
            </div>
            <span className="font-bold text-slate-900 dark:text-white font-mono">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Expense Breakdown Horizontal Bars
export function ExpenseBreakdownBars({
  items = [
    { label: "Materials", percentage: 42, color: "bg-blue-600" },
    { label: "Labor", percentage: 28, color: "bg-cyan-500" },
    { label: "Equipment", percentage: 15, color: "bg-indigo-500" },
    { label: "Subcontractors", percentage: 10, color: "bg-purple-500" },
    { label: "Others", percentage: 5, color: "bg-slate-400" },
  ],
}: {
  items?: { label: string; percentage: number; color: string }[];
}) {
  return (
    <div className="space-y-4 pt-1">
      {items.map((item) => (
        <div key={item.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700 dark:text-slate-300">
              {item.label}
            </span>
            <span className="text-slate-900 dark:text-white font-mono">
              {item.percentage}%
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${item.color} transition-all duration-500`}
              style={{ width: `${item.percentage}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// Backward-compatible original components
export function ProjectBudgetChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={data}
        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="name" fontSize={11} stroke="#94a3b8" />
        <YAxis fontSize={11} stroke="#94a3b8" />
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "ETB",
            }).format(value as number)
          }
        />
        <Legend />
        <Bar dataKey="budget" name="Total Budget" fill="#2563eb" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const COLORS = ["#10b981", "#2563eb", "#f59e0b", "#ef4444"];

export function EquipmentStatusChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) =>
            `${name} ${((percent || 0) * 100).toFixed(0)}%`
          }
          outerRadius={100}
          fill="#8884d8"
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}

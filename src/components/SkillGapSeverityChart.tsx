import React from "react";
import {
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

export interface SkillGapSeverityChartProps {
  skillGapReport: Array<{ skill: string; importance: string }>;
  heightClassName?: string;
}

export const SkillGapSeverityChart: React.FC<SkillGapSeverityChartProps> = ({
  skillGapReport,
  heightClassName = "h-56",
}) => {
  const data = skillGapReport.map((sg) => ({
    name: sg.skill,
    severity: sg.importance.toLowerCase().includes("critical")
      ? 95
      : sg.importance.toLowerCase().includes("high")
      ? 75
      : sg.importance.toLowerCase().includes("medium")
      ? 50
      : 30,
  }));

  return (
    <div className={`${heightClassName} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(161,161,170,0.2)"
            vertical={false}
          />
          <XAxis
            dataKey="name"
            stroke="#71717a"
            tick={{ fill: "#71717a", fontSize: 10, fontWeight: 700 }}
            tickMargin={10}
          />
          <YAxis
            stroke="#71717a"
            tick={{ fill: "#71717a", fontSize: 10 }}
            tickFormatter={(val) => `${val}%`}
          />
          <RechartsTooltip
            cursor={{ fill: "rgba(126,34,206,0.08)" }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 p-3 rounded-lg shadow-xl">
                    <p className="text-zinc-950 dark:text-white text-xs font-bold uppercase">
                      {payload[0].payload.name}
                    </p>
                    <p className="text-rose-600 dark:text-rose-400 text-[10px] font-black uppercase mt-1">
                      Gap Severity: {payload[0].value}%
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar
            dataKey="severity"
            fill="#e11d48"
            radius={[4, 4, 0, 0]}
            barSize={20}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SkillGapSeverityChart;

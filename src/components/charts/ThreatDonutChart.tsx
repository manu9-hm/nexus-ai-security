import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { ThreatCategory } from "../../types";

interface Props {
  data: ThreatCategory[];
}

export default function ThreatDonutChart({ data }: Props) {
  // Safe mapping to make sure color properties align
  const COLORS = ["#ef4444", "#00d2ff", "#f59e0b", "#10b981"];

  return (
    <div className="w-full h-[320px] bg-[#0b0f19] p-6 rounded-[4px] border border-white/10 shadow-2xl relative overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-4 relative z-10">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-white">
            Threat Categories
          </h3>
          <p className="text-[10px] text-white/30">Distribution of vectors classified by AI</p>
        </div>
      </div>

      <div className="w-full h-[240px] flex items-center justify-center relative">
        {/* Centered Total Indicator */}
        <div className="absolute flex flex-col items-center justify-center pointer-events-none" style={{ transform: "translateY(-12px)" }}>
          <span className="text-[9px] text-white/40 uppercase font-bold tracking-widest">Total</span>
          <span className="text-sm font-bold text-white font-mono leading-none mt-0.5">
            {data.reduce((acc, curr) => acc + curr.value, 0)}
          </span>
        </div>

        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="45%"
              innerRadius={55}
              outerRadius={75}
              paddingAngle={4}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color || COLORS[index % COLORS.length]}
                  stroke="#0b0f19"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#0b0f19",
                borderColor: "rgba(255, 255, 255, 0.1)",
                borderRadius: "4px",
                color: "#f8fafc",
                fontSize: "11px",
                fontFamily: "monospace",
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: "10px", color: "rgba(255, 255, 255, 0.6)", textTransform: "uppercase" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

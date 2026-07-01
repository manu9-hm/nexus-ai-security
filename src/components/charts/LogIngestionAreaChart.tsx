import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { TimelinePoint } from "../../types";

interface Props {
  data: TimelinePoint[];
}

export default function LogIngestionAreaChart({ data }: Props) {
  // Safe formatters
  const formatNumber = (num: number) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  };

  return (
    <div className="w-full h-[320px] bg-[#0b0f19] p-6 rounded-[4px] border border-white/10 shadow-2xl relative overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-4 relative z-10">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-white">
            Log Ingestion vs Threat Detection
          </h3>
          <p className="text-[10px] text-white/30">System analysis over last 24 hours</p>
        </div>
      </div>

      <div className="flex-1 w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorLogs" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00d2ff" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#00d2ff" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="colorThreats" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
            <XAxis
              dataKey="hour"
              stroke="rgba(255, 255, 255, 0.3)"
              fontSize={10}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="left"
              stroke="#00d2ff"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              tickFormatter={formatNumber}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="#ef4444"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              tickFormatter={formatNumber}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0b0f19",
                borderColor: "rgba(255, 255, 255, 0.1)",
                borderRadius: "4px",
                color: "#f8fafc",
                fontSize: "11px",
                fontFamily: "monospace",
              }}
              labelClassName="text-[#00d2ff] font-semibold"
            />
            <Legend
              verticalAlign="top"
              height={36}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: "10px", color: "rgba(255, 255, 255, 0.6)", textTransform: "uppercase" }}
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="logs"
              name="Logs Processed"
              stroke="#00d2ff"
              strokeWidth={1.5}
              fillOpacity={1}
              fill="url(#colorLogs)"
            />
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="threats"
              name="Threats Detected"
              stroke="#ef4444"
              strokeWidth={1.5}
              fillOpacity={1}
              fill="url(#colorThreats)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

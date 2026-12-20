import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function RootCauseChart({ causes, color, title }) {
  const chartHeight = Math.max(220, causes.length * 38 + 32);

  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart
        data={causes}
        layout="vertical"
        margin={{ top: 8, right: 16, bottom: 8, left: 4 }}
        accessibilityLayer
        title={`${title} occurrence chart`}
      >
        <CartesianGrid
          horizontal={false}
          stroke="var(--border-color)"
          strokeDasharray="3 3"
        />
        <XAxis
          type="number"
          allowDecimals={false}
          tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
          axisLine={{ stroke: "var(--border-color)" }}
          tickLine={{ stroke: "var(--border-color)" }}
        />
        <YAxis
          type="category"
          dataKey="cause"
          width={125}
          tickFormatter={(value) =>
            value.length > 19 ? `${value.slice(0, 17)}…` : value
          }
          tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "var(--surface-secondary)" }}
          contentStyle={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border-color)",
            borderRadius: "0.75rem",
            color: "var(--text-primary)",
          }}
          labelStyle={{ color: "var(--text-primary)" }}
        />
        <Bar
          dataKey="count"
          name="Occurrences"
          fill={color}
          radius={[0, 5, 5, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

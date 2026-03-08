import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { BodyStats } from "@/types/fitness";

interface BodyStatsChartProps {
  data: BodyStats[];
  type: "composition" | "strength";
}

const BodyStatsChart = ({ data, type }: BodyStatsChartProps) => {
  const formattedData = data.map((d) => ({
    ...d,
    date: d.date.slice(5), // MM-DD
  }));

  return (
    <div className="glass-card p-6">
      <h3 className="font-display font-semibold text-foreground mb-4">
        {type === "composition" ? "체성분 변화" : "스트렝스 변화"}
      </h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={formattedData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
            <XAxis dataKey="date" stroke="hsl(220, 10%, 55%)" fontSize={12} />
            <YAxis stroke="hsl(220, 10%, 55%)" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(220, 18%, 10%)",
                border: "1px solid hsl(220, 15%, 18%)",
                borderRadius: "0.75rem",
                color: "hsl(0, 0%, 95%)",
                fontSize: "13px",
              }}
            />
            <Legend />
            {type === "composition" ? (
              <>
                <Line type="monotone" dataKey="muscleMass" name="근육량(kg)" stroke="hsl(82, 85%, 55%)" strokeWidth={2} dot={{ fill: "hsl(82, 85%, 55%)", r: 4 }} />
                <Line type="monotone" dataKey="bodyFat" name="체지방(%)" stroke="hsl(0, 72%, 51%)" strokeWidth={2} dot={{ fill: "hsl(0, 72%, 51%)", r: 4 }} />
                <Line type="monotone" dataKey="weight" name="체중(kg)" stroke="hsl(45, 93%, 47%)" strokeWidth={2} dot={{ fill: "hsl(45, 93%, 47%)", r: 4 }} />
              </>
            ) : (
              <>
                <Line type="monotone" dataKey="benchPress" name="벤치프레스(kg)" stroke="hsl(82, 85%, 55%)" strokeWidth={2} dot={{ fill: "hsl(82, 85%, 55%)", r: 4 }} />
                <Line type="monotone" dataKey="squat" name="스쿼트(kg)" stroke="hsl(199, 89%, 48%)" strokeWidth={2} dot={{ fill: "hsl(199, 89%, 48%)", r: 4 }} />
                <Line type="monotone" dataKey="deadlift" name="데드리프트(kg)" stroke="hsl(45, 93%, 47%)" strokeWidth={2} dot={{ fill: "hsl(45, 93%, 47%)", r: 4 }} />
              </>
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default BodyStatsChart;

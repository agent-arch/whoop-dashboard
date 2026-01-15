import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { MoreHorizontal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface HealthScoreChartProps {
  recoveryScore: number;
  sleepScore: number;
  strainScore: number;
}

export function HealthScoreChart({ recoveryScore, sleepScore, strainScore }: HealthScoreChartProps) {
  // Normalize scores for the chart
  const total = recoveryScore + sleepScore + strainScore;
  const available = Math.max(0, 100 - total);
  
  const data = [
    { name: 'Recovery', value: recoveryScore, color: 'hsl(103, 38%, 67%)' },
    { name: 'Sleep', value: sleepScore, color: 'hsl(215, 18%, 34%)' },
    { name: 'Strain', value: strainScore, color: 'hsl(40, 58%, 58%)' },
    { name: 'Available', value: available, color: 'hsl(0, 0%, 91%)' },
  ];

  const overallScore = Math.round((recoveryScore + sleepScore + (strainScore / 21) * 100) / 3);

  return (
    <Card className="rounded-2xl border-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">Health Score</CardTitle>
        <button className="text-muted-foreground hover:text-foreground">
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </CardHeader>
      <CardContent className="flex items-center gap-6">
        {/* Donut Chart */}
        <div className="relative w-[130px] h-[130px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={42}
                outerRadius={58}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[22px] font-bold text-foreground">{overallScore}%</span>
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          {data.slice(0, 3).map((item) => (
            <div key={item.name} className="flex items-center gap-2">
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: item.color }}
              />
              <div>
                <p className="text-xs text-foreground">{item.name}</p>
                <p className="text-2xs text-muted-foreground">{item.value}%</p>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-gray-200" />
            <div>
              <p className="text-xs text-foreground">Available</p>
              <p className="text-2xs text-muted-foreground">{available}%</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

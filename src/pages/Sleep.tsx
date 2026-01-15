import { Moon, Clock, Zap, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format } from 'date-fns';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useTodaySleep, useSleepHistory } from '@/hooks/useFitnessData';

export default function Sleep() {
  const { data: today } = useTodaySleep();
  const { data: history = [] } = useSleepHistory(7);

  // Sleep phases breakdown
  const phases = [
    { name: 'Deep', hours: today?.deep_sleep_hours ?? 1.6, color: 'hsl(215, 18%, 34%)' },
    { name: 'REM', hours: today?.rem_sleep_hours ?? 2.4, color: 'hsl(103, 38%, 67%)' },
    { name: 'Light', hours: today?.light_sleep_hours ?? 3.1, color: 'hsl(40, 58%, 58%)' },
    { name: 'Awake', hours: today?.awake_hours ?? 0.4, color: 'hsl(11, 67%, 64%)' },
  ];

  const totalSleep = phases.reduce((acc, phase) => acc + phase.hours, 0);

  // Transform history for chart
  const chartData = history.length > 0 
    ? history.map(item => ({
        date: format(new Date(item.date), 'EEE'),
        hours: item.total_hours || 0,
        performance: item.performance_percentage || 0,
      }))
    : [
        { date: 'Mon', hours: 7.2, performance: 85 },
        { date: 'Tue', hours: 6.8, performance: 78 },
        { date: 'Wed', hours: 8.1, performance: 92 },
        { date: 'Thu', hours: 7.5, performance: 88 },
        { date: 'Fri', hours: 6.5, performance: 72 },
        { date: 'Sat', hours: 8.5, performance: 95 },
        { date: 'Sun', hours: 7.5, performance: 88 },
      ];

  const metrics = [
    {
      label: 'Performance',
      value: today?.performance_percentage ?? 88,
      icon: Zap,
    },
    {
      label: 'Efficiency',
      value: today?.efficiency_percentage ?? 95,
      icon: TrendingUp,
    },
    {
      label: 'Consistency',
      value: today?.consistency_percentage ?? 83,
      icon: Clock,
    },
  ];

  return (
    <DashboardLayout>
      <Header title="Sleep" />

      {/* Main Sleep Card */}
      <Card className="rounded-2xl border-0 shadow-sm mb-6 bg-secondary">
        <CardContent className="p-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm mb-2">Last Night's Sleep</p>
              <p className="text-6xl font-bold text-white">
                {today?.total_hours?.toFixed(1) ?? '7.5'}h
              </p>
              <p className="text-white/60 text-sm mt-2">
                {(today?.performance_percentage ?? 88)}% sleep performance
              </p>
            </div>
            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
              <Moon className="w-12 h-12 text-white" />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Sleep Phases */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Sleep Phases</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {phases.map((phase) => (
              <div key={phase.name}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: phase.color }}
                    />
                    <span className="text-sm text-foreground">{phase.name}</span>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {phase.hours.toFixed(1)}h
                  </span>
                </div>
                <Progress 
                  value={(phase.hours / totalSleep) * 100} 
                  className="h-2"
                  style={{ 
                    '--progress-background': phase.color 
                  } as React.CSSProperties}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Sleep Metrics */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Sleep Quality</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {metrics.map((metric) => (
              <div key={metric.label} className="flex items-center gap-4">
                <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center">
                  <metric.icon className="w-6 h-6 text-secondary" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <div className="flex items-center gap-3">
                    <p className="text-2xl font-semibold text-foreground">{metric.value}%</p>
                    <Progress value={metric.value} className="flex-1 h-2" />
                  </div>
                </div>
              </div>
            ))}
            
            {today?.respiratory_rate && (
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">Respiratory Rate</p>
                <p className="text-xl font-semibold text-foreground">
                  {today.respiratory_rate} <span className="text-sm text-muted-foreground">breaths/min</span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Sleep Chart */}
      <Card className="rounded-2xl border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Weekly Sleep</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#888' }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#888' }}
                  domain={[0, 10]}
                  tickFormatter={(value) => `${value}h`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: 'none', 
                    borderRadius: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                  }}
                  formatter={(value: number) => [`${value.toFixed(1)}h`, 'Sleep']}
                />
                <Bar dataKey="hours" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.hours >= 7 ? 'hsl(215, 18%, 34%)' : 'hsl(215, 18%, 54%)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

import { useState } from 'react';
import { Moon, Clock, Zap, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { DatePicker } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/dashboard/EmptyState';
import { useSleepForDate, useSleepHistory } from '@/hooks/useFitnessData';
import { useWhoopSync } from '@/hooks/useWhoopSync';

export default function Sleep() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { data: sleep, isLoading } = useSleepForDate(selectedDate);
  const { data: history = [] } = useSleepHistory(7);
  const { sync, isSyncing } = useWhoopSync();

  const hasData = sleep !== null && sleep !== undefined;

  // Sleep phases breakdown
  const phases = hasData ? [
    { name: 'Diep', hours: sleep.deep_sleep_hours ?? 0, color: 'hsl(215, 18%, 34%)' },
    { name: 'REM', hours: sleep.rem_sleep_hours ?? 0, color: 'hsl(103, 38%, 67%)' },
    { name: 'Licht', hours: sleep.light_sleep_hours ?? 0, color: 'hsl(40, 58%, 58%)' },
    { name: 'Wakker', hours: sleep.awake_hours ?? 0, color: 'hsl(11, 67%, 64%)' },
  ] : [];

  const totalSleep = phases.reduce((acc, phase) => acc + phase.hours, 0);

  // Transform history for chart
  const chartData = history.map(item => ({
    date: format(new Date(item.date), 'EEE', { locale: nl }),
    hours: item.total_hours || 0,
    performance: item.performance_percentage || 0,
  }));

  const metrics = hasData ? [
    {
      label: 'Prestatie',
      value: sleep.performance_percentage,
      icon: Zap,
    },
    {
      label: 'Efficiëntie',
      value: sleep.efficiency_percentage,
      icon: TrendingUp,
    },
    {
      label: 'Consistentie',
      value: sleep.consistency_percentage,
      icon: Clock,
    },
  ] : [];

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-foreground">Slaap</h1>
          <DatePicker 
            date={selectedDate} 
            onDateChange={(date) => date && setSelectedDate(date)} 
          />
        </div>
      </div>

      {isLoading ? (
        <Card className="rounded-2xl border-0 shadow-sm mb-6">
          <CardContent className="p-8">
            <div className="animate-pulse flex items-center gap-4">
              <div className="w-24 h-24 bg-muted rounded-full" />
              <div className="flex-1">
                <div className="h-4 bg-muted rounded w-1/4 mb-2" />
                <div className="h-12 bg-muted rounded w-1/3" />
              </div>
            </div>
          </CardContent>
        </Card>
      ) : !hasData ? (
        <Card className="rounded-2xl border-0 shadow-sm mb-6">
          <CardContent className="p-0">
            <EmptyState
              icon={Moon}
              title="Geen data beschikbaar"
              description={`Er is geen slaap data voor ${format(selectedDate, 'd MMMM yyyy', { locale: nl })}. Sync je Whoop data of selecteer een andere datum.`}
              actionLabel={isSyncing ? "Synchroniseren..." : "Sync Data"}
              onAction={() => sync()}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Main Sleep Card */}
          <Card className="rounded-2xl border-0 shadow-sm mb-6 bg-secondary">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/80 text-sm mb-2">
                    Slaap op {format(selectedDate, 'd MMMM', { locale: nl })}
                  </p>
                  <p className="text-6xl font-bold text-white">
                    {sleep.total_hours?.toFixed(1) ?? '0'}u
                  </p>
                  <p className="text-white/60 text-sm mt-2">
                    {sleep.performance_percentage ?? 0}% slaap prestatie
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
                <CardTitle className="text-lg font-semibold">Slaap Fases</CardTitle>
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
                        {phase.hours.toFixed(1)}u
                      </span>
                    </div>
                    <Progress 
                      value={totalSleep > 0 ? (phase.hours / totalSleep) * 100 : 0} 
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
                <CardTitle className="text-lg font-semibold">Slaap Kwaliteit</CardTitle>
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
                        <p className="text-2xl font-semibold text-foreground">{metric.value ?? 0}%</p>
                        <Progress value={metric.value ?? 0} className="flex-1 h-2" />
                      </div>
                    </div>
                  </div>
                ))}
                
                {sleep.respiratory_rate && (
                  <div className="pt-4 border-t">
                    <p className="text-sm text-muted-foreground">Ademhalingsfrequentie</p>
                    <p className="text-xl font-semibold text-foreground">
                      {sleep.respiratory_rate} <span className="text-sm text-muted-foreground">ademhalingen/min</span>
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Weekly Sleep Chart */}
      {chartData.length > 0 && (
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Wekelijkse Slaap</CardTitle>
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
                    tickFormatter={(value) => `${value}u`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: 'none', 
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                    formatter={(value: number) => [`${value.toFixed(1)}u`, 'Slaap']}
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
      )}
    </DashboardLayout>
  );
}

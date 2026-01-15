import { useState } from 'react';
import { Flame, Heart, Zap, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/dashboard/EmptyState';
import { useStrainForDate, useStrainHistory, useWorkoutsForDate } from '@/hooks/useFitnessData';
import { useWhoopSync } from '@/hooks/useWhoopSync';

export default function Strain() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { data: strain, isLoading } = useStrainForDate(selectedDate);
  const { data: history = [] } = useStrainHistory(7);
  const { data: workouts = [] } = useWorkoutsForDate(selectedDate);
  const { sync, isSyncing } = useWhoopSync();

  // Transform history data for chart
  const chartData = history.map(item => ({
    date: format(new Date(item.date), 'EEE', { locale: nl }),
    strain: item.strain_score ? Number(item.strain_score.toFixed(1)) : 0,
    calories: item.calories_burned || 0,
  }));

  const hasData = strain !== null && strain !== undefined;

  const getStrainLevel = (score: number | null) => {
    if (!score) return { label: '-', color: 'text-muted-foreground' };
    if (score >= 18) return { label: 'All-Out', color: 'text-destructive' };
    if (score >= 14) return { label: 'Overreaching', color: 'text-fitness-warning' };
    if (score >= 10) return { label: 'Strenuous', color: 'text-fitness-strain' };
    if (score >= 6) return { label: 'Moderate', color: 'text-fitness-recovery' };
    return { label: 'Light', color: 'text-fitness-info' };
  };

  const strainLevel = getStrainLevel(strain?.strain_score ?? null);

  const metrics = hasData ? [
    {
      label: 'Day Strain',
      value: strain.strain_score?.toFixed(1) ?? '-',
      unit: '/21',
      icon: Flame,
      color: 'text-fitness-strain',
      bgColor: 'bg-fitness-strain/10',
    },
    {
      label: 'Calories Burned',
      value: strain.calories_burned ?? '-',
      unit: 'kcal',
      icon: Zap,
      color: 'text-fitness-warning',
      bgColor: 'bg-fitness-warning/10',
    },
    {
      label: 'Avg Heart Rate',
      value: strain.avg_heart_rate ?? '-',
      unit: 'bpm',
      icon: Heart,
      color: 'text-fitness-info',
      bgColor: 'bg-fitness-info/10',
    },
    {
      label: 'Max Heart Rate',
      value: strain.max_heart_rate ?? '-',
      unit: 'bpm',
      icon: TrendingUp,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
    },
  ] : [];

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-foreground">Strain</h1>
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
              icon={Flame}
              title="Geen data beschikbaar"
              description={`Er is geen strain data voor ${format(selectedDate, 'd MMMM yyyy', { locale: nl })}. Sync je Whoop data of selecteer een andere datum.`}
              actionLabel={isSyncing ? "Synchroniseren..." : "Sync Data"}
              onAction={() => sync()}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Main Strain Score */}
          <Card className="rounded-2xl border-0 shadow-sm mb-6 bg-fitness-strain">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/80 text-sm mb-2">
                    Strain op {format(selectedDate, 'd MMMM', { locale: nl })}
                  </p>
                  <p className="text-6xl font-bold text-white">
                    {strain.strain_score?.toFixed(1) ?? '-'}
                    <span className="text-2xl text-white/60">/21</span>
                  </p>
                  <p className={`text-white/80 text-sm mt-2 font-medium`}>
                    {strainLevel.label} Activity Level
                  </p>
                </div>
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
                  <Flame className="w-12 h-12 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Metrics Grid */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {metrics.map((metric) => (
              <Card key={metric.label} className="rounded-2xl border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className={`w-10 h-10 rounded-xl ${metric.bgColor} flex items-center justify-center mb-3`}>
                    <metric.icon className={`w-5 h-5 ${metric.color}`} />
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">{metric.label}</p>
                  <p className="text-xl font-semibold text-foreground">
                    {metric.value}
                    <span className="text-sm text-muted-foreground ml-1">{metric.unit}</span>
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Workouts for the day */}
          {workouts.length > 0 && (
            <Card className="rounded-2xl border-0 shadow-sm mb-6">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Workouts van vandaag</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {workouts.map((workout) => (
                    <div key={workout.id} className="flex items-center justify-between p-4 bg-muted rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-fitness-strain/10 rounded-xl flex items-center justify-center">
                          <Flame className="w-5 h-5 text-fitness-strain" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{workout.workout_type}</p>
                          <p className="text-sm text-muted-foreground">
                            {workout.duration_minutes ? `${workout.duration_minutes} min` : '-'}
                            {workout.calories ? ` • ${workout.calories} kcal` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-fitness-strain">
                          {workout.strain_score?.toFixed(1) ?? '-'}
                        </p>
                        <p className="text-xs text-muted-foreground">Strain</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Trend Chart */}
      {chartData.length > 0 && (
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">7-Daagse Strain Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="strainGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(40, 58%, 58%)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(40, 58%, 58%)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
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
                    domain={[0, 21]}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: 'none', 
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                    formatter={(value: number) => [`${value.toFixed(1)}`, 'Strain']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="strain" 
                    stroke="hsl(40, 58%, 58%)" 
                    strokeWidth={2}
                    fill="url(#strainGradient)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}

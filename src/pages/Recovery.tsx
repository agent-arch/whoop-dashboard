import { useState } from 'react';
import { Heart, Activity, Droplets, Thermometer, RefreshCw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/dashboard/EmptyState';
import { useRecoveryForDate, useRecoveryHistory } from '@/hooks/useFitnessData';
import { useWhoopSync } from '@/hooks/useWhoopSync';

export default function Recovery() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { data: recovery, isLoading } = useRecoveryForDate(selectedDate);
  const { data: history = [] } = useRecoveryHistory(7);
  const { sync, isSyncing } = useWhoopSync();

  // Transform history data for chart
  const chartData = history.map(item => ({
    date: format(new Date(item.date), 'EEE', { locale: nl }),
    recovery: item.recovery_score || 0,
    hrv: item.hrv_ms || 0,
  }));

  const hasData = recovery !== null && recovery !== undefined;

  const metrics = hasData ? [
    {
      label: 'Recovery Score',
      value: recovery.recovery_score,
      unit: '%',
      icon: Heart,
      color: 'text-fitness-recovery',
      bgColor: 'bg-fitness-recovery/10',
    },
    {
      label: 'HRV',
      value: recovery.hrv_ms,
      unit: 'ms',
      icon: Activity,
      color: 'text-fitness-info',
      bgColor: 'bg-fitness-info/10',
    },
    {
      label: 'Resting HR',
      value: recovery.resting_hr,
      unit: 'bpm',
      icon: Heart,
      color: 'text-fitness-warning',
      bgColor: 'bg-fitness-warning/10',
    },
    {
      label: 'SpO2',
      value: recovery.spo2_percentage,
      unit: '%',
      icon: Droplets,
      color: 'text-fitness-info',
      bgColor: 'bg-fitness-info/10',
    },
    {
      label: 'Skin Temp',
      value: recovery.skin_temp_celsius,
      unit: '°C',
      icon: Thermometer,
      color: 'text-fitness-strain',
      bgColor: 'bg-fitness-strain/10',
    },
  ] : [];

  const getRecoveryMessage = (score: number | null) => {
    if (!score) return '';
    if (score >= 67) return 'Uitstekend! Je bent goed hersteld';
    if (score >= 34) return 'Matig herstel - neem het rustig aan';
    return 'Laag herstel - overweeg een rustdag';
  };

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-foreground">Recovery</h1>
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
              icon={Heart}
              title="Geen data beschikbaar"
              description={`Er is geen recovery data voor ${format(selectedDate, 'd MMMM yyyy', { locale: nl })}. Sync je Whoop data of selecteer een andere datum.`}
              actionLabel={isSyncing ? "Synchroniseren..." : "Sync Data"}
              onAction={() => sync()}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Main Recovery Score */}
          <Card className="rounded-2xl border-0 shadow-sm mb-6 bg-fitness-recovery">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/80 text-sm mb-2">
                    Recovery op {format(selectedDate, 'd MMMM', { locale: nl })}
                  </p>
                  <p className="text-6xl font-bold text-white">{recovery.recovery_score}%</p>
                  <p className="text-white/60 text-sm mt-2">
                    {getRecoveryMessage(recovery.recovery_score)}
                  </p>
                </div>
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
                  <Heart className="w-12 h-12 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Metrics Grid */}
          <div className="grid grid-cols-5 gap-4 mb-6">
            {metrics.map((metric) => (
              <Card key={metric.label} className="rounded-2xl border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className={`w-10 h-10 rounded-xl ${metric.bgColor} flex items-center justify-center mb-3`}>
                    <metric.icon className={`w-5 h-5 ${metric.color}`} />
                  </div>
                  <p className="text-2xs text-muted-foreground mb-1">{metric.label}</p>
                  <p className="text-xl font-semibold text-foreground">
                    {metric.value ?? '-'}
                    <span className="text-sm text-muted-foreground ml-1">{metric.unit}</span>
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Trend Chart */}
      {chartData.length > 0 && (
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">7-Daagse Recovery Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="recoveryGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(103, 38%, 67%)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(103, 38%, 67%)" stopOpacity={0}/>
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
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: 'none', 
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="recovery" 
                    stroke="hsl(103, 38%, 67%)" 
                    strokeWidth={2}
                    fill="url(#recoveryGradient)" 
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

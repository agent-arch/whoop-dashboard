import { Heart, Activity, Droplets, Thermometer } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTodayRecovery, useRecoveryHistory } from '@/hooks/useFitnessData';

export default function Recovery() {
  const { data: today } = useTodayRecovery();
  const { data: history = [] } = useRecoveryHistory(7);

  // Transform history data for chart
  const chartData = history.map(item => ({
    date: format(new Date(item.date), 'EEE'),
    recovery: item.recovery_score || 0,
    hrv: item.hrv_ms || 0,
  }));

  // Mock data if no real data
  const mockChartData = [
    { date: 'Mon', recovery: 65, hrv: 48 },
    { date: 'Tue', recovery: 72, hrv: 52 },
    { date: 'Wed', recovery: 58, hrv: 45 },
    { date: 'Thu', recovery: 80, hrv: 58 },
    { date: 'Fri', recovery: 75, hrv: 55 },
    { date: 'Sat', recovery: 68, hrv: 50 },
    { date: 'Sun', recovery: 56, hrv: 51 },
  ];

  const displayData = chartData.length > 0 ? chartData : mockChartData;

  const metrics = [
    {
      label: 'Recovery Score',
      value: today?.recovery_score ?? 56,
      unit: '%',
      icon: Heart,
      color: 'text-fitness-recovery',
      bgColor: 'bg-fitness-recovery/10',
    },
    {
      label: 'HRV',
      value: today?.hrv_ms ?? 50.6,
      unit: 'ms',
      icon: Activity,
      color: 'text-fitness-info',
      bgColor: 'bg-fitness-info/10',
    },
    {
      label: 'Resting HR',
      value: today?.resting_hr ?? 64,
      unit: 'bpm',
      icon: Heart,
      color: 'text-fitness-warning',
      bgColor: 'bg-fitness-warning/10',
    },
    {
      label: 'SpO2',
      value: today?.spo2_percentage ?? 96.2,
      unit: '%',
      icon: Droplets,
      color: 'text-fitness-info',
      bgColor: 'bg-fitness-info/10',
    },
    {
      label: 'Skin Temp',
      value: today?.skin_temp_celsius ?? 34.1,
      unit: '°C',
      icon: Thermometer,
      color: 'text-fitness-strain',
      bgColor: 'bg-fitness-strain/10',
    },
  ];

  return (
    <DashboardLayout>
      <Header title="Recovery" />

      {/* Main Recovery Score */}
      <Card className="rounded-2xl border-0 shadow-sm mb-6 bg-fitness-recovery">
        <CardContent className="p-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm mb-2">Today's Recovery</p>
              <p className="text-6xl font-bold text-white">{today?.recovery_score ?? 56}%</p>
              <p className="text-white/60 text-sm mt-2">
                {(today?.recovery_score ?? 56) >= 67 
                  ? 'Great! You\'re well recovered' 
                  : (today?.recovery_score ?? 56) >= 34 
                    ? 'Moderate recovery - take it easy' 
                    : 'Low recovery - consider rest day'}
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
                {metric.value}
                <span className="text-sm text-muted-foreground ml-1">{metric.unit}</span>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Trend Chart */}
      <Card className="rounded-2xl border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">7-Day Recovery Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData}>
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
    </DashboardLayout>
  );
}

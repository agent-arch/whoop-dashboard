import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRecoveryHistory, useSleepHistory, useStrainHistory } from '@/hooks/useFitnessData';

interface SummaryMetric {
  label: string;
  value: string;
  trend: 'up' | 'down' | 'neutral';
  trendValue: string;
  color: string;
}

export function WeeklySummary() {
  const { data: recoveryHistory = [] } = useRecoveryHistory(14);
  const { data: sleepHistory = [] } = useSleepHistory(14);
  const { data: strainHistory = [] } = useStrainHistory(14);

  // Calculate weekly averages
  const calculateWeeklyAvg = <T,>(
    data: T[], 
    getValue: (item: T) => number | null,
    currentWeekDays: number = 7
  ): { current: number; previous: number } => {
    const currentWeek = data.slice(-currentWeekDays);
    const previousWeek = data.slice(-currentWeekDays * 2, -currentWeekDays);

    const calcAvg = (items: T[]) => {
      const values = items.map(getValue).filter((v): v is number => v !== null);
      return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    };

    return {
      current: calcAvg(currentWeek),
      previous: calcAvg(previousWeek),
    };
  };

  const recoveryAvg = calculateWeeklyAvg(recoveryHistory, (r) => r.recovery_score);
  const sleepAvg = calculateWeeklyAvg(sleepHistory, (s) => s.total_hours);
  const strainAvg = calculateWeeklyAvg(strainHistory, (s) => s.strain_score ? Number(s.strain_score) : null);

  const getTrend = (current: number, previous: number): 'up' | 'down' | 'neutral' => {
    const diff = current - previous;
    if (Math.abs(diff) < 0.5) return 'neutral';
    return diff > 0 ? 'up' : 'down';
  };

  const getTrendValue = (current: number, previous: number): string => {
    const diff = current - previous;
    const sign = diff >= 0 ? '+' : '';
    return `${sign}${diff.toFixed(1)}`;
  };

  const metrics: SummaryMetric[] = [
    {
      label: 'Gem. Recovery',
      value: `${recoveryAvg.current.toFixed(0)}%`,
      trend: getTrend(recoveryAvg.current, recoveryAvg.previous),
      trendValue: `${getTrendValue(recoveryAvg.current, recoveryAvg.previous)}%`,
      color: 'text-fitness-recovery',
    },
    {
      label: 'Gem. Slaap',
      value: `${sleepAvg.current.toFixed(1)}u`,
      trend: getTrend(sleepAvg.current, sleepAvg.previous),
      trendValue: `${getTrendValue(sleepAvg.current, sleepAvg.previous)}u`,
      color: 'text-fitness-sleep',
    },
    {
      label: 'Gem. Strain',
      value: strainAvg.current.toFixed(1),
      trend: getTrend(strainAvg.current, strainAvg.previous),
      trendValue: getTrendValue(strainAvg.current, strainAvg.previous),
      color: 'text-fitness-strain',
    },
  ];

  const TrendIcon = ({ trend }: { trend: 'up' | 'down' | 'neutral' }) => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4 text-fitness-recovery" />;
    if (trend === 'down') return <TrendingDown className="w-4 h-4 text-destructive" />;
    return <Minus className="w-4 h-4 text-muted-foreground" />;
  };

  return (
    <Card className="rounded-2xl border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Weekly Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="text-center">
              <p className="text-xs text-muted-foreground mb-1">{metric.label}</p>
              <p className={`text-2xl font-bold ${metric.color}`}>{metric.value}</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendIcon trend={metric.trend} />
                <span className={`text-xs ${
                  metric.trend === 'up' ? 'text-fitness-recovery' : 
                  metric.trend === 'down' ? 'text-destructive' : 
                  'text-muted-foreground'
                }`}>
                  {metric.trendValue} vs vorige week
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

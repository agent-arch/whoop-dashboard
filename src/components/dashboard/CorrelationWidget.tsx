import { Brain, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRecoveryHistory, useSleepHistory } from '@/hooks/useFitnessData';

interface Insight {
  title: string;
  description: string;
  type: 'positive' | 'negative' | 'neutral';
}

export function CorrelationWidget() {
  const { data: recoveryHistory = [] } = useRecoveryHistory(14);
  const { data: sleepHistory = [] } = useSleepHistory(14);

  // Analyze correlations between sleep and recovery
  const analyzeCorrelation = (): Insight[] => {
    const insights: Insight[] = [];
    
    if (sleepHistory.length < 3 || recoveryHistory.length < 3) {
      return [{ 
        title: 'Meer data nodig', 
        description: 'Sync meer dagen om inzichten te krijgen over hoe je slaap je herstel beïnvloedt.',
        type: 'neutral'
      }];
    }

    // Calculate average sleep hours for good vs bad recovery days
    const goodRecoveryDays = recoveryHistory.filter(r => (r.recovery_score ?? 0) >= 67);
    const badRecoveryDays = recoveryHistory.filter(r => (r.recovery_score ?? 0) < 50);

    // Match sleep data with recovery dates
    const sleepByDate = new Map(sleepHistory.map(s => [s.date, s]));
    
    const avgSleepGoodRecovery = goodRecoveryDays.length > 0 
      ? goodRecoveryDays
          .map(r => sleepByDate.get(r.date)?.total_hours)
          .filter((h): h is number => h !== null && h !== undefined)
          .reduce((a, b, _, arr) => a + b / arr.length, 0)
      : 0;

    const avgSleepBadRecovery = badRecoveryDays.length > 0 
      ? badRecoveryDays
          .map(r => sleepByDate.get(r.date)?.total_hours)
          .filter((h): h is number => h !== null && h !== undefined)
          .reduce((a, b, _, arr) => a + b / arr.length, 0)
      : 0;

    if (avgSleepGoodRecovery > 0 && avgSleepBadRecovery > 0) {
      const diff = avgSleepGoodRecovery - avgSleepBadRecovery;
      if (diff > 0.5) {
        insights.push({
          title: 'Slaap beïnvloedt je herstel',
          description: `Bij goede recovery (67%+) slaap je gemiddeld ${diff.toFixed(1)} uur meer.`,
          type: 'positive'
        });
      }
    }

    // Recent trend analysis
    const last7Days = recoveryHistory.slice(-7);
    const avgRecovery = last7Days.reduce((sum, r) => sum + (r.recovery_score ?? 0), 0) / last7Days.length;
    
    if (avgRecovery >= 67) {
      insights.push({
        title: 'Sterke week',
        description: 'Je gemiddelde recovery van de afgelopen 7 dagen is uitstekend!',
        type: 'positive'
      });
    } else if (avgRecovery < 50) {
      insights.push({
        title: 'Herstel nodig',
        description: 'Je recovery is laag. Overweeg extra rust en meer slaap.',
        type: 'negative'
      });
    }

    // Check sleep consistency
    const sleepLast7 = sleepHistory.slice(-7);
    const sleepHours = sleepLast7.map(s => s.total_hours).filter((h): h is number => h !== null);
    
    if (sleepHours.length >= 5) {
      const avgSleep = sleepHours.reduce((a, b) => a + b, 0) / sleepHours.length;
      const variance = sleepHours.reduce((sum, h) => sum + Math.pow(h - avgSleep, 2), 0) / sleepHours.length;
      
      if (variance < 0.5) {
        insights.push({
          title: 'Consistente slaap',
          description: 'Je slaappatroon is stabiel, dat is goed voor je herstel!',
          type: 'positive'
        });
      } else if (variance > 2) {
        insights.push({
          title: 'Wisselende slaap',
          description: 'Je slaaptijden variëren veel. Probeer consistenter te slapen.',
          type: 'negative'
        });
      }
    }

    return insights.length > 0 ? insights : [{
      title: 'Alles stabiel',
      description: 'Je metrics zien er goed uit. Blijf zo doorgaan!',
      type: 'neutral'
    }];
  };

  const insights = analyzeCorrelation();

  return (
    <Card className="rounded-2xl border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Brain className="w-5 h-5 text-fitness-info" />
          Inzichten
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {insights.map((insight, index) => (
            <div 
              key={index} 
              className={`p-3 rounded-xl ${
                insight.type === 'positive' ? 'bg-fitness-recovery/10' :
                insight.type === 'negative' ? 'bg-destructive/10' :
                'bg-muted'
              }`}
            >
              <div className="flex items-start gap-2">
                <ArrowRight className={`w-4 h-4 mt-0.5 ${
                  insight.type === 'positive' ? 'text-fitness-recovery' :
                  insight.type === 'negative' ? 'text-destructive' :
                  'text-muted-foreground'
                }`} />
                <div>
                  <p className="font-medium text-foreground text-sm">{insight.title}</p>
                  <p className="text-xs text-muted-foreground">{insight.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

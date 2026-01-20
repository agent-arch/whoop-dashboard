import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Heart, Moon, Database } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { HealthScoreChart } from '@/components/dashboard/HealthScoreChart';
import { LastActivityCard } from '@/components/dashboard/LastActivityCard';
import { ProgressCard } from '@/components/dashboard/ProgressCard';
import { WeeklySummary } from '@/components/dashboard/WeeklySummary';
import { CorrelationWidget } from '@/components/dashboard/CorrelationWidget';
import { DatePicker } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/dashboard/EmptyState';
import { ActionBanner } from '@/components/dashboard/ActionBanner';
import { Card, CardContent } from '@/components/ui/card';
import { 
  useRecoveryForDate, 
  useSleepForDate, 
  useStrainForDate,
  useWorkoutsForDate,
  useAllRecoveryData 
} from '@/hooks/useFitnessData';
import { useWhoopSync } from '@/hooks/useWhoopSync';
import { useProfile } from '@/hooks/useProfile';

export default function Index() {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { data: recovery } = useRecoveryForDate(selectedDate);
  const { data: sleep } = useSleepForDate(selectedDate);
  const { data: strain } = useStrainForDate(selectedDate);
  const { data: workouts = [] } = useWorkoutsForDate(selectedDate);
  const { data: allRecovery = [] } = useAllRecoveryData();
  const { data: profile } = useProfile();
  const { 
    sync, 
    isSyncing, 
    fullImport, 
    isFullImporting, 
    checkToken, 
    tokenStatus,
    connectWhoop,
    isConnecting 
  } = useWhoopSync();

  // Check token on mount
  useEffect(() => {
    checkToken().catch(() => {});
  }, [checkToken]);

  const hasAnyData = recovery || sleep || strain;
  const hasAnyHistoricalData = allRecovery.length > 0;
  const whoopConnected = tokenStatus?.connected ?? false;
  const lastSync = profile?.updated_at ? new Date(profile.updated_at) : null;

  const recoveryScore = recovery?.recovery_score;
  const sleepHours = sleep?.total_hours;
  const sleepPerformance = sleep?.performance_percentage;
  const strainScore = strain?.strain_score;

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-foreground">Overzicht</h1>
          <DatePicker 
            date={selectedDate} 
            onDateChange={(date) => date && setSelectedDate(date)} 
          />
        </div>
      </div>
      
      {/* Action Banner */}
      <ActionBanner
        whoopConnected={whoopConnected}
        hasData={hasAnyHistoricalData}
        lastSync={lastSync}
        onConnect={() => navigate('/settings')}
        onSync={() => sync()}
        onImport={() => fullImport()}
        isSyncing={isSyncing}
        isImporting={isFullImporting}
        isConnecting={isConnecting}
      />

      {/* Hero Section */}
      <div className="flex gap-8 mb-8">
        {/* Left Column - Text */}
        <div className="max-w-[280px] flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-foreground leading-tight mb-3">
            Bekijk je<br />gezondheidsdata
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Monitor je herstel, slaapkwaliteit en dagelijkse belasting om je prestaties en welzijn te optimaliseren.
          </p>
        </div>

        {/* Right Column - Metric Cards */}
        <div className="flex gap-4">
          <MetricCard
            number=""
            title=""
            value=""
            icon={<Plus className="w-5 h-5 text-muted-foreground" />}
            variant="add"
          />
          <MetricCard
            number="01"
            title="Herstel"
            value={recoveryScore !== undefined && recoveryScore !== null ? `${recoveryScore}%` : '-'}
            icon={<Heart className="w-5 h-5 text-white" />}
            variant="recovery"
          />
          <MetricCard
            number="02"
            title="Slaap"
            value={sleepHours !== undefined && sleepHours !== null 
              ? `${sleepHours.toFixed(1)}u • ${sleepPerformance ?? 0}%` 
              : '-'}
            icon={<Moon className="w-5 h-5 text-white" />}
            variant="sleep"
          />
          <ProgressCard />
        </div>
      </div>

      {/* No Data State */}
      {!hasAnyData && (
        <Card className="rounded-2xl border-0 shadow-sm mb-6">
          <CardContent className="p-0">
            <EmptyState
              icon={Database}
              title="Geen data beschikbaar"
              description={`Er is geen data voor ${format(selectedDate, 'd MMMM yyyy', { locale: nl })}. Sync je Whoop data of selecteer een andere datum.`}
              actionLabel={isSyncing ? "Synchroniseren..." : "Sync Data"}
              onAction={() => sync()}
            />
          </CardContent>
        </Card>
      )}

      {/* Bottom Grid */}
      {hasAnyData && (
        <div className="grid grid-cols-2 gap-6 mb-6">
          <HealthScoreChart 
            recoveryScore={recoveryScore ?? 0}
            sleepScore={sleepPerformance ?? 0}
            strainScore={strainScore ? Math.round((strainScore / 21) * 100) : 0}
          />
          <LastActivityCard workouts={workouts} />
        </div>
      )}

      {/* Weekly Summary & Insights */}
      <div className="grid grid-cols-2 gap-6">
        <WeeklySummary />
        <CorrelationWidget />
      </div>
    </DashboardLayout>
  );
}

import { Plus, Heart, Moon } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { HealthScoreChart } from '@/components/dashboard/HealthScoreChart';
import { LastActivityCard } from '@/components/dashboard/LastActivityCard';
import { ProgressCard } from '@/components/dashboard/ProgressCard';
import { 
  useTodayRecovery, 
  useTodaySleep, 
  useTodayStrain,
  useRecentWorkouts 
} from '@/hooks/useFitnessData';

export default function Index() {
  const { data: recovery } = useTodayRecovery();
  const { data: sleep } = useTodaySleep();
  const { data: strain } = useTodayStrain();
  const { data: workouts = [] } = useRecentWorkouts(4);

  // Default/mock values if no data
  const recoveryScore = recovery?.recovery_score ?? 56;
  const sleepHours = sleep?.total_hours ?? 7.5;
  const sleepPerformance = sleep?.performance_percentage ?? 88;
  const strainScore = strain?.strain_score ?? 5.5;

  return (
    <DashboardLayout>
      <Header title="Overview" />
      
      {/* Hero Section */}
      <div className="flex gap-8 mb-8">
        {/* Left Column - Text */}
        <div className="max-w-[280px] flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-foreground leading-tight mb-3">
            Track your<br />health metrics
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Monitor your recovery, sleep quality, and daily strain to optimize your performance and well-being.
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
            title="Recovery"
            value={`${recoveryScore}%`}
            icon={<Heart className="w-5 h-5 text-white" />}
            variant="recovery"
          />
          <MetricCard
            number="02"
            title="Sleep"
            value={`${sleepHours}h • ${sleepPerformance}%`}
            icon={<Moon className="w-5 h-5 text-white" />}
            variant="sleep"
          />
          <ProgressCard />
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-2 gap-6">
        <HealthScoreChart 
          recoveryScore={recoveryScore}
          sleepScore={sleepPerformance}
          strainScore={Math.round((strainScore / 21) * 100)}
        />
        <LastActivityCard workouts={workouts} />
      </div>
    </DashboardLayout>
  );
}

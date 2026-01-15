import { ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Workout } from '@/hooks/useFitnessData';

interface LastActivityCardProps {
  workouts: Workout[];
}

const workoutEmojis: Record<string, string> = {
  'Activity': '🏃',
  'Running': '🏃',
  'Weightlifting': '🏋️',
  'Kickboxing': '🥊',
  'Padel': '🎾',
  'Cycling': '🚴',
  'Swimming': '🏊',
  'Yoga': '🧘',
  'HIIT': '💪',
  'Walking': '🚶',
};

const workoutColors: Record<string, string> = {
  'Activity': 'bg-fitness-recovery/20',
  'Running': 'bg-fitness-recovery/20',
  'Weightlifting': 'bg-fitness-info/20',
  'Kickboxing': 'bg-fitness-warning/20',
  'Padel': 'bg-fitness-strain/20',
  'Cycling': 'bg-blue-100',
  'Swimming': 'bg-cyan-100',
  'Yoga': 'bg-purple-100',
  'HIIT': 'bg-red-100',
  'Walking': 'bg-green-100',
};

export function LastActivityCard({ workouts }: LastActivityCardProps) {
  return (
    <Card className="rounded-2xl border-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">Last Activity</CardTitle>
        <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          All
          <ChevronDown className="w-4 h-4" />
        </button>
      </CardHeader>
      <CardContent className="space-y-0">
        {workouts.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No workouts yet. Add your first workout!
          </p>
        ) : (
          workouts.slice(0, 4).map((workout, index) => (
            <div key={workout.id}>
              <div className="flex items-center gap-3 py-3">
                {/* Emoji Icon */}
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${workoutColors[workout.workout_type] || 'bg-gray-100'}`}>
                  <span className="text-lg">
                    {workoutEmojis[workout.workout_type] || '🏃'}
                  </span>
                </div>
                
                {/* Workout Name */}
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {workout.workout_type}.activity
                  </p>
                </div>
                
                {/* Avatar placeholder */}
                <div className="flex -space-x-1">
                  <div className="w-6 h-6 rounded-full bg-fitness-recovery text-[10px] font-medium text-white flex items-center justify-center border-2 border-card">
                    RS
                  </div>
                </div>
                
                {/* Date */}
                <span className="text-xs text-muted-foreground">
                  {format(new Date(workout.date), 'MMM dd')}
                </span>
              </div>
              {index < Math.min(workouts.length, 4) - 1 && (
                <Separator className="bg-gray-100" />
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

import { useState } from 'react';
import { Dumbbell, Plus, Trash2, Clock, Flame, Heart } from 'lucide-react';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/dashboard/EmptyState';
import { useRecentWorkouts, useAddWorkout, useDeleteWorkout } from '@/hooks/useFitnessData';
import { toast } from 'sonner';

const workoutTypes = [
  { value: 'Running', emoji: '🏃', label: 'Hardlopen' },
  { value: 'Weightlifting', emoji: '🏋️', label: 'Krachttraining' },
  { value: 'Kickboxing', emoji: '🥊', label: 'Kickboksen' },
  { value: 'Padel', emoji: '🎾', label: 'Padel' },
  { value: 'Cycling', emoji: '🚴', label: 'Fietsen' },
  { value: 'Swimming', emoji: '🏊', label: 'Zwemmen' },
  { value: 'Yoga', emoji: '🧘', label: 'Yoga' },
  { value: 'HIIT', emoji: '💪', label: 'HIIT' },
  { value: 'Walking', emoji: '🚶', label: 'Wandelen' },
  { value: 'Activity', emoji: '🏃', label: 'Activiteit' },
];

export default function Workouts() {
  const { data: workouts = [], isLoading } = useRecentWorkouts(20);
  const addWorkout = useAddWorkout();
  const deleteWorkout = useDeleteWorkout();
  
  const [open, setOpen] = useState(false);
  const [workoutDate, setWorkoutDate] = useState<Date>(new Date());
  const [formData, setFormData] = useState({
    workout_type: '',
    duration_minutes: '',
    calories: '',
    strain_score: '',
    avg_heart_rate: '',
    max_heart_rate: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await addWorkout.mutateAsync({
        workout_type: formData.workout_type,
        date: format(workoutDate, 'yyyy-MM-dd'),
        duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
        calories: formData.calories ? parseInt(formData.calories) : null,
        strain_score: formData.strain_score ? parseFloat(formData.strain_score) : null,
        avg_heart_rate: formData.avg_heart_rate ? parseInt(formData.avg_heart_rate) : null,
        max_heart_rate: formData.max_heart_rate ? parseInt(formData.max_heart_rate) : null,
      });
      
      toast.success('Workout toegevoegd!');
      setOpen(false);
      setFormData({
        workout_type: '',
        duration_minutes: '',
        calories: '',
        strain_score: '',
        avg_heart_rate: '',
        max_heart_rate: '',
      });
      setWorkoutDate(new Date());
    } catch {
      toast.error('Workout toevoegen mislukt');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteWorkout.mutateAsync(id);
      toast.success('Workout verwijderd');
    } catch {
      toast.error('Workout verwijderen mislukt');
    }
  };

  const getEmoji = (type: string) => {
    return workoutTypes.find(w => w.value === type)?.emoji || '🏃';
  };

  const getLabel = (type: string) => {
    return workoutTypes.find(w => w.value === type)?.label || type;
  };

  // Group workouts by date
  const groupedWorkouts = workouts.reduce((acc, workout) => {
    const dateKey = workout.date;
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(workout);
    return acc;
  }, {} as Record<string, typeof workouts>);

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-foreground">Workouts</h1>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="w-10 h-10 bg-fitness-recovery/10 rounded-xl flex items-center justify-center mb-3">
              <Dumbbell className="w-5 h-5 text-fitness-recovery" />
            </div>
            <p className="text-2xs text-muted-foreground">Totaal Workouts</p>
            <p className="text-2xl font-semibold text-foreground">{workouts.length}</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="w-10 h-10 bg-fitness-strain/10 rounded-xl flex items-center justify-center mb-3">
              <Flame className="w-5 h-5 text-fitness-strain" />
            </div>
            <p className="text-2xs text-muted-foreground">Totaal Calorieën</p>
            <p className="text-2xl font-semibold text-foreground">
              {workouts.reduce((acc, w) => acc + (w.calories || 0), 0).toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="w-10 h-10 bg-fitness-info/10 rounded-xl flex items-center justify-center mb-3">
              <Clock className="w-5 h-5 text-fitness-info" />
            </div>
            <p className="text-2xs text-muted-foreground">Totaal Duur</p>
            <p className="text-2xl font-semibold text-foreground">
              {Math.round(workouts.reduce((acc, w) => acc + (w.duration_minutes || 0), 0) / 60)}u
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="w-10 h-10 bg-fitness-warning/10 rounded-xl flex items-center justify-center mb-3">
              <Heart className="w-5 h-5 text-fitness-warning" />
            </div>
            <p className="text-2xs text-muted-foreground">Gem. Strain</p>
            <p className="text-2xl font-semibold text-foreground">
              {workouts.length > 0 
                ? (workouts.reduce((acc, w) => acc + (w.strain_score || 0), 0) / workouts.length).toFixed(1)
                : '0'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Add Workout Button */}
      <div className="flex justify-end mb-4">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl">
              <Plus className="w-4 h-4 mr-2" />
              Workout Toevoegen
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle>Nieuwe Workout</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Type Workout</Label>
                <Select 
                  value={formData.workout_type}
                  onValueChange={(value) => setFormData({ ...formData, workout_type: value })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Selecteer type" />
                  </SelectTrigger>
                  <SelectContent>
                    {workoutTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.emoji} {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Datum</Label>
                <DatePicker 
                  date={workoutDate}
                  onDateChange={(date) => date && setWorkoutDate(date)}
                  className="w-full"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duur (min)</Label>
                  <Input 
                    type="number" 
                    placeholder="45"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Calorieën</Label>
                  <Input 
                    type="number" 
                    placeholder="350"
                    value={formData.calories}
                    onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                    className="rounded-xl"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Strain</Label>
                  <Input 
                    type="number" 
                    step="0.1"
                    placeholder="8.5"
                    value={formData.strain_score}
                    onChange={(e) => setFormData({ ...formData, strain_score: e.target.value })}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Gem. HR</Label>
                  <Input 
                    type="number" 
                    placeholder="145"
                    value={formData.avg_heart_rate}
                    onChange={(e) => setFormData({ ...formData, avg_heart_rate: e.target.value })}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max HR</Label>
                  <Input 
                    type="number" 
                    placeholder="175"
                    value={formData.max_heart_rate}
                    onChange={(e) => setFormData({ ...formData, max_heart_rate: e.target.value })}
                    className="rounded-xl"
                  />
                </div>
              </div>
              
              <Button 
                type="submit" 
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                disabled={!formData.workout_type || addWorkout.isPending}
              >
                {addWorkout.isPending ? 'Toevoegen...' : 'Workout Toevoegen'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Workouts List */}
      <Card className="rounded-2xl border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Workout Geschiedenis</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Laden...</div>
          ) : workouts.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="Nog geen workouts"
              description="Voeg je eerste workout toe om je voortgang bij te houden."
            />
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedWorkouts).map(([dateKey, dayWorkouts]) => (
                <div key={dateKey}>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">
                    {format(new Date(dateKey), 'd MMMM yyyy', { locale: nl })}
                  </h3>
                  <div className="space-y-2">
                    {dayWorkouts.map((workout) => (
                      <div 
                        key={workout.id}
                        className="flex items-center gap-4 p-4 bg-background rounded-xl hover:bg-muted/50 transition-colors"
                      >
                        <div className="w-12 h-12 bg-fitness-recovery/10 rounded-xl flex items-center justify-center text-xl">
                          {getEmoji(workout.workout_type)}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{getLabel(workout.workout_type)}</p>
                        </div>
                        <div className="flex items-center gap-6 text-sm">
                          {workout.duration_minutes && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="w-4 h-4" />
                              {workout.duration_minutes}min
                            </div>
                          )}
                          {workout.calories && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Flame className="w-4 h-4" />
                              {workout.calories}kcal
                            </div>
                          )}
                          {workout.strain_score && (
                            <div className="flex items-center gap-1 text-fitness-strain font-medium">
                              Strain: {workout.strain_score}
                            </div>
                          )}
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleDelete(workout.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

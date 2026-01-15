import { useState } from 'react';
import { Dumbbell, Plus, Trash2, Clock, Flame, Heart } from 'lucide-react';
import { format } from 'date-fns';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useRecentWorkouts, useAddWorkout, useDeleteWorkout } from '@/hooks/useFitnessData';
import { toast } from 'sonner';

const workoutTypes = [
  { value: 'Running', emoji: '🏃' },
  { value: 'Weightlifting', emoji: '🏋️' },
  { value: 'Kickboxing', emoji: '🥊' },
  { value: 'Padel', emoji: '🎾' },
  { value: 'Cycling', emoji: '🚴' },
  { value: 'Swimming', emoji: '🏊' },
  { value: 'Yoga', emoji: '🧘' },
  { value: 'HIIT', emoji: '💪' },
  { value: 'Walking', emoji: '🚶' },
  { value: 'Activity', emoji: '🏃' },
];

export default function Workouts() {
  const { data: workouts = [], isLoading } = useRecentWorkouts(20);
  const addWorkout = useAddWorkout();
  const deleteWorkout = useDeleteWorkout();
  
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    workout_type: '',
    date: format(new Date(), 'yyyy-MM-dd'),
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
        date: formData.date,
        duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
        calories: formData.calories ? parseInt(formData.calories) : null,
        strain_score: formData.strain_score ? parseFloat(formData.strain_score) : null,
        avg_heart_rate: formData.avg_heart_rate ? parseInt(formData.avg_heart_rate) : null,
        max_heart_rate: formData.max_heart_rate ? parseInt(formData.max_heart_rate) : null,
      });
      
      toast.success('Workout added successfully!');
      setOpen(false);
      setFormData({
        workout_type: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        duration_minutes: '',
        calories: '',
        strain_score: '',
        avg_heart_rate: '',
        max_heart_rate: '',
      });
    } catch {
      toast.error('Failed to add workout');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteWorkout.mutateAsync(id);
      toast.success('Workout deleted');
    } catch {
      toast.error('Failed to delete workout');
    }
  };

  const getEmoji = (type: string) => {
    return workoutTypes.find(w => w.value === type)?.emoji || '🏃';
  };

  return (
    <DashboardLayout>
      <Header title="Workouts" />

      {/* Stats Overview */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="w-10 h-10 bg-fitness-recovery/10 rounded-xl flex items-center justify-center mb-3">
              <Dumbbell className="w-5 h-5 text-fitness-recovery" />
            </div>
            <p className="text-2xs text-muted-foreground">Total Workouts</p>
            <p className="text-2xl font-semibold text-foreground">{workouts.length}</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="w-10 h-10 bg-fitness-strain/10 rounded-xl flex items-center justify-center mb-3">
              <Flame className="w-5 h-5 text-fitness-strain" />
            </div>
            <p className="text-2xs text-muted-foreground">Total Calories</p>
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
            <p className="text-2xs text-muted-foreground">Total Duration</p>
            <p className="text-2xl font-semibold text-foreground">
              {Math.round(workouts.reduce((acc, w) => acc + (w.duration_minutes || 0), 0) / 60)}h
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="w-10 h-10 bg-fitness-warning/10 rounded-xl flex items-center justify-center mb-3">
              <Heart className="w-5 h-5 text-fitness-warning" />
            </div>
            <p className="text-2xs text-muted-foreground">Avg Strain</p>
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
              Add Workout
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle>Add New Workout</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Workout Type</Label>
                <Select 
                  value={formData.workout_type}
                  onValueChange={(value) => setFormData({ ...formData, workout_type: value })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Select workout type" />
                  </SelectTrigger>
                  <SelectContent>
                    {workoutTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.emoji} {type.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Date</Label>
                <Input 
                  type="date" 
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="rounded-xl"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duration (min)</Label>
                  <Input 
                    type="number" 
                    placeholder="45"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Calories</Label>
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
                  <Label>Avg HR</Label>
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
                {addWorkout.isPending ? 'Adding...' : 'Add Workout'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Workouts List */}
      <Card className="rounded-2xl border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Workout History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : workouts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No workouts yet. Add your first workout!
            </div>
          ) : (
            <div className="space-y-3">
              {workouts.map((workout) => (
                <div 
                  key={workout.id}
                  className="flex items-center gap-4 p-4 bg-background rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <div className="w-12 h-12 bg-fitness-recovery/10 rounded-xl flex items-center justify-center text-xl">
                    {getEmoji(workout.workout_type)}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{workout.workout_type}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(workout.date), 'MMM dd, yyyy')}
                    </p>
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
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

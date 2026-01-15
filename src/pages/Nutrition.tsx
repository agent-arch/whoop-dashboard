import { useState } from 'react';
import { Apple, Beef, Target, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useTodayNutrition, useNutritionHistory, useUpsertNutrition } from '@/hooks/useFitnessData';
import { toast } from 'sonner';

export default function Nutrition() {
  const { data: today } = useTodayNutrition();
  const { data: history = [] } = useNutritionHistory(7);
  const upsertNutrition = useUpsertNutrition();

  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');

  const targetCalories = today?.target_calories ?? 2500;
  const targetProtein = today?.target_protein_grams ?? 180;
  const currentCalories = today?.calories ?? 0;
  const currentProtein = today?.protein_grams ?? 0;

  const calorieProgress = Math.min((currentCalories / targetCalories) * 100, 100);
  const proteinProgress = Math.min((currentProtein / targetProtein) * 100, 100);

  // Chart data
  const chartData = history.length > 0
    ? history.map(item => ({
        date: format(new Date(item.date), 'EEE'),
        calories: item.calories,
        protein: item.protein_grams,
      }))
    : [
        { date: 'Mon', calories: 2200, protein: 165 },
        { date: 'Tue', calories: 2450, protein: 180 },
        { date: 'Wed', calories: 2100, protein: 155 },
        { date: 'Thu', calories: 2600, protein: 190 },
        { date: 'Fri', calories: 2350, protein: 175 },
        { date: 'Sat', calories: 2800, protein: 200 },
        { date: 'Sun', calories: 2400, protein: 170 },
      ];

  const handleAddIntake = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newCalories = parseInt(calories) || 0;
    const newProtein = parseInt(protein) || 0;
    
    if (newCalories === 0 && newProtein === 0) {
      toast.error('Please enter calories or protein');
      return;
    }

    try {
      await upsertNutrition.mutateAsync({
        date: format(new Date(), 'yyyy-MM-dd'),
        calories: currentCalories + newCalories,
        protein_grams: currentProtein + newProtein,
        target_calories: targetCalories,
        target_protein_grams: targetProtein,
      });
      
      toast.success('Nutrition updated!');
      setCalories('');
      setProtein('');
    } catch {
      toast.error('Failed to update nutrition');
    }
  };

  return (
    <DashboardLayout>
      <Header title="Nutrition" />

      {/* Today's Progress */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Calories Card */}
        <Card className="rounded-2xl border-0 shadow-sm bg-fitness-strain">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Apple className="w-6 h-6 text-white" />
              </div>
              <span className="text-white/60 text-sm">Today</span>
            </div>
            <p className="text-5xl font-bold text-white mb-1">{currentCalories}</p>
            <p className="text-white/60 text-sm mb-4">of {targetCalories} kcal</p>
            <Progress 
              value={calorieProgress} 
              className="h-2 bg-white/20"
            />
            <p className="text-white/80 text-xs mt-2">
              {targetCalories - currentCalories > 0 
                ? `${targetCalories - currentCalories} kcal remaining`
                : 'Target reached! 🎉'}
            </p>
          </CardContent>
        </Card>

        {/* Protein Card */}
        <Card className="rounded-2xl border-0 shadow-sm bg-fitness-recovery">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Beef className="w-6 h-6 text-white" />
              </div>
              <span className="text-white/60 text-sm">Today</span>
            </div>
            <p className="text-5xl font-bold text-white mb-1">{currentProtein}g</p>
            <p className="text-white/60 text-sm mb-4">of {targetProtein}g protein</p>
            <Progress 
              value={proteinProgress} 
              className="h-2 bg-white/20"
            />
            <p className="text-white/80 text-xs mt-2">
              {targetProtein - currentProtein > 0 
                ? `${targetProtein - currentProtein}g remaining`
                : 'Target reached! 💪'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Add Form */}
      <Card className="rounded-2xl border-0 shadow-sm mb-6">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Target className="w-5 h-5 text-fitness-strain" />
            Log Intake
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddIntake} className="flex items-end gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="calories">Calories (kcal)</Label>
              <Input
                id="calories"
                type="number"
                placeholder="e.g. 450"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="protein">Protein (g)</Label>
              <Input
                id="protein"
                type="number"
                placeholder="e.g. 35"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <Button 
              type="submit"
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl px-8"
              disabled={upsertNutrition.isPending}
            >
              {upsertNutrition.isPending ? 'Adding...' : 'Add'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Weekly Trend */}
      <Card className="rounded-2xl border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-fitness-info" />
            Weekly Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="caloriesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(40, 58%, 58%)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(40, 58%, 58%)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="proteinGradient" x1="0" y1="0" x2="0" y2="1">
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
                  yAxisId="calories"
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#888' }}
                  orientation="left"
                />
                <YAxis 
                  yAxisId="protein"
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#888' }}
                  orientation="right"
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
                  yAxisId="calories"
                  type="monotone" 
                  dataKey="calories" 
                  stroke="hsl(40, 58%, 58%)" 
                  strokeWidth={2}
                  fill="url(#caloriesGradient)"
                  name="Calories"
                />
                <Area 
                  yAxisId="protein"
                  type="monotone" 
                  dataKey="protein" 
                  stroke="hsl(103, 38%, 67%)" 
                  strokeWidth={2}
                  fill="url(#proteinGradient)"
                  name="Protein (g)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-8 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-fitness-strain" />
              <span className="text-sm text-muted-foreground">Calories</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-fitness-recovery" />
              <span className="text-sm text-muted-foreground">Protein</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

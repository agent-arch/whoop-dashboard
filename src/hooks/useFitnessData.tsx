import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { format, subDays } from 'date-fns';

// Types
export interface DailyRecovery {
  id: string;
  user_id: string;
  date: string;
  recovery_score: number | null;
  hrv_ms: number | null;
  resting_hr: number | null;
  spo2_percentage: number | null;
  skin_temp_celsius: number | null;
  created_at: string;
}

export interface DailySleep {
  id: string;
  user_id: string;
  date: string;
  total_hours: number | null;
  deep_sleep_hours: number | null;
  rem_sleep_hours: number | null;
  light_sleep_hours: number | null;
  awake_hours: number | null;
  performance_percentage: number | null;
  efficiency_percentage: number | null;
  consistency_percentage: number | null;
  respiratory_rate: number | null;
  created_at: string;
}

export interface DailyStrain {
  id: string;
  user_id: string;
  date: string;
  strain_score: number | null;
  calories_burned: number | null;
  avg_heart_rate: number | null;
  max_heart_rate: number | null;
  created_at: string;
}

export interface Workout {
  id: string;
  user_id: string;
  date: string;
  workout_type: string;
  strain_score: number | null;
  calories: number | null;
  duration_minutes: number | null;
  avg_heart_rate: number | null;
  max_heart_rate: number | null;
  created_at: string;
}

export interface DailyNutrition {
  id: string;
  user_id: string;
  date: string;
  calories: number;
  protein_grams: number;
  target_calories: number | null;
  target_protein_grams: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// Today's data hooks
export function useTodayRecovery() {
  const { user } = useAuth();
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['recovery', 'today', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('daily_recovery')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();
      
      if (error) throw error;
      return data as DailyRecovery | null;
    },
    enabled: !!user,
  });
}

export function useTodaySleep() {
  const { user } = useAuth();
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['sleep', 'today', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('daily_sleep')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();
      
      if (error) throw error;
      return data as DailySleep | null;
    },
    enabled: !!user,
  });
}

export function useTodayStrain() {
  const { user } = useAuth();
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['strain', 'today', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('daily_strain')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();
      
      if (error) throw error;
      return data as DailyStrain | null;
    },
    enabled: !!user,
  });
}

export function useTodayNutrition() {
  const { user } = useAuth();
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['nutrition', 'today', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('daily_nutrition')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();
      
      if (error) throw error;
      return data as DailyNutrition | null;
    },
    enabled: !!user,
  });
}

// Historical data hooks
export function useRecoveryHistory(days: number = 7) {
  const { user } = useAuth();
  const startDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['recovery', 'history', days, user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('daily_recovery')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDate)
        .order('date', { ascending: true });
      
      if (error) throw error;
      return data as DailyRecovery[];
    },
    enabled: !!user,
  });
}

// All recovery data (for checking if any data exists)
export function useAllRecoveryData() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['recovery', 'all', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('daily_recovery')
        .select('id, date')
        .eq('user_id', user.id)
        .limit(1);
      
      if (error) throw error;
      return data as { id: string; date: string }[];
    },
    enabled: !!user,
  });
}

export function useSleepHistory(days: number = 7) {
  const { user } = useAuth();
  const startDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['sleep', 'history', days, user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('daily_sleep')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDate)
        .order('date', { ascending: true });
      
      if (error) throw error;
      return data as DailySleep[];
    },
    enabled: !!user,
  });
}

export function useStrainHistory(days: number = 7) {
  const { user } = useAuth();
  const startDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['strain', 'history', days, user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('daily_strain')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDate)
        .order('date', { ascending: true });
      
      if (error) throw error;
      return data as DailyStrain[];
    },
    enabled: !!user,
  });
}

export function useNutritionHistory(days: number = 7) {
  const { user } = useAuth();
  const startDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['nutrition', 'history', days, user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('daily_nutrition')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDate)
        .order('date', { ascending: true });
      
      if (error) throw error;
      return data as DailyNutrition[];
    },
    enabled: !!user,
  });
}

// Date-specific hooks
export function useRecoveryForDate(date: Date) {
  const { user } = useAuth();
  const dateStr = format(date, 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['recovery', 'date', dateStr, user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('daily_recovery')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', dateStr)
        .maybeSingle();
      
      if (error) throw error;
      return data as DailyRecovery | null;
    },
    enabled: !!user,
  });
}

export function useSleepForDate(date: Date) {
  const { user } = useAuth();
  const dateStr = format(date, 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['sleep', 'date', dateStr, user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('daily_sleep')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', dateStr)
        .maybeSingle();
      
      if (error) throw error;
      return data as DailySleep | null;
    },
    enabled: !!user,
  });
}

export function useStrainForDate(date: Date) {
  const { user } = useAuth();
  const dateStr = format(date, 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['strain', 'date', dateStr, user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('daily_strain')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', dateStr)
        .maybeSingle();
      
      if (error) throw error;
      return data as DailyStrain | null;
    },
    enabled: !!user,
  });
}

export function useWorkoutsForDate(date: Date) {
  const { user } = useAuth();
  const dateStr = format(date, 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['workouts', 'date', dateStr, user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('workouts')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', dateStr)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Workout[];
    },
    enabled: !!user,
  });
}

// Workouts hooks
export function useRecentWorkouts(limit: number = 10) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['workouts', 'recent', limit, user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('workouts')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return data as Workout[];
    },
    enabled: !!user,
  });
}

// Mutations
export function useUpsertNutrition() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { 
      date: string; 
      calories: number; 
      protein_grams: number;
      target_calories?: number;
      target_protein_grams?: number;
      notes?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data: result, error } = await supabase
        .from('daily_nutrition')
        .upsert({
          user_id: user.id,
          ...data,
        }, { onConflict: 'user_id,date' })
        .select()
        .single();
      
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrition'] });
    },
  });
}

export function useAddWorkout() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<Workout, 'id' | 'user_id' | 'created_at'>) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data: result, error } = await supabase
        .from('workouts')
        .insert({
          user_id: user.id,
          ...data,
        })
        .select()
        .single();
      
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
    },
  });
}

export function useDeleteWorkout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('workouts')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
    },
  });
}

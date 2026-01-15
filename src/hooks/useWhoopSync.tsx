import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SyncResult {
  success: boolean;
  message: string;
  results?: Record<string, unknown>;
  errors?: string[];
  syncedAt: string;
  totalSaved?: {
    recovery: number;
    sleep: number;
    strain: number;
    workouts: number;
  };
}

interface TokenCheckResult {
  valid: boolean;
  expired?: boolean;
  message: string;
  data?: Record<string, unknown>;
}

export function useWhoopSync() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);
  const [isCheckingToken, setIsCheckingToken] = useState(false);
  const queryClient = useQueryClient();

  const syncMutation = useMutation({
    mutationFn: async (): Promise<SyncResult> => {
      setIsSyncing(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('sync-whoop', {
        body: { action: 'sync' },
      });

      if (error) {
        throw error;
      }

      return data as SyncResult;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.message);
      } else {
        toast.warning(data.message);
        if (data.errors) {
          console.warn('Sync errors:', data.errors);
        }
      }
      
      // Invalidate all fitness data queries to refetch
      queryClient.invalidateQueries({ queryKey: ['recovery'] });
      queryClient.invalidateQueries({ queryKey: ['sleep'] });
      queryClient.invalidateQueries({ queryKey: ['strain'] });
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error: Error) => {
      toast.error(`Sync failed: ${error.message}`);
    },
    onSettled: () => {
      setIsSyncing(false);
    },
  });

  const bulkSyncMutation = useMutation({
    mutationFn: async (days: number): Promise<SyncResult> => {
      setIsBulkSyncing(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('sync-whoop', {
        body: { action: 'bulk-sync', days },
      });

      if (error) {
        throw error;
      }

      return data as SyncResult;
    },
    onSuccess: (data) => {
      if (data.success) {
        const saved = data.totalSaved;
        if (saved) {
          toast.success(
            `Geïmporteerd: ${saved.recovery} recovery, ${saved.sleep} slaap, ${saved.strain} strain, ${saved.workouts} workouts`
          );
        } else {
          toast.success(data.message);
        }
      } else {
        toast.warning(data.message);
        if (data.errors) {
          console.warn('Bulk sync errors:', data.errors);
        }
      }
      
      // Invalidate all fitness data queries to refetch
      queryClient.invalidateQueries({ queryKey: ['recovery'] });
      queryClient.invalidateQueries({ queryKey: ['sleep'] });
      queryClient.invalidateQueries({ queryKey: ['strain'] });
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error: Error) => {
      toast.error(`Import mislukt: ${error.message}`);
    },
    onSettled: () => {
      setIsBulkSyncing(false);
    },
  });

  const [isFullImporting, setIsFullImporting] = useState(false);

  const fullImportMutation = useMutation({
    mutationFn: async (startDate: string): Promise<SyncResult> => {
      setIsFullImporting(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('sync-whoop', {
        body: { action: 'full-import', start_date: startDate },
      });

      if (error) {
        throw error;
      }

      return data as SyncResult;
    },
    onSuccess: (data) => {
      if (data.success) {
        const saved = data.totalSaved;
        if (saved) {
          toast.success(
            `Volledig geïmporteerd: ${saved.recovery} recovery, ${saved.sleep} slaap, ${saved.strain} strain, ${saved.workouts} workouts`
          );
        } else {
          toast.success(data.message);
        }
      } else {
        toast.warning(data.message);
        if (data.errors) {
          console.warn('Full import errors:', data.errors);
        }
      }
      
      // Invalidate all fitness data queries to refetch
      queryClient.invalidateQueries({ queryKey: ['recovery'] });
      queryClient.invalidateQueries({ queryKey: ['sleep'] });
      queryClient.invalidateQueries({ queryKey: ['strain'] });
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error: Error) => {
      toast.error(`Volledige import mislukt: ${error.message}`);
    },
    onSettled: () => {
      setIsFullImporting(false);
    },
  });

  const checkTokenMutation = useMutation({
    mutationFn: async (): Promise<TokenCheckResult> => {
      setIsCheckingToken(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('sync-whoop', {
        body: { action: 'check-token' },
      });

      if (error) {
        throw error;
      }

      return data as TokenCheckResult;
    },
    onSettled: () => {
      setIsCheckingToken(false);
    },
  });

  const listToolsMutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('sync-whoop', {
        body: { action: 'list-tools' },
      });

      if (error) {
        throw error;
      }

      return data;
    },
  });

  return {
    // Daily sync
    sync: syncMutation.mutate,
    isSyncing,
    lastSyncResult: syncMutation.data,
    
    // Bulk sync for historical data
    bulkSync: bulkSyncMutation.mutate,
    isBulkSyncing,
    bulkSyncResult: bulkSyncMutation.data,
    
    // Full import from specific date
    fullImport: fullImportMutation.mutate,
    isFullImporting,
    fullImportResult: fullImportMutation.data,
    
    // Token check
    checkToken: checkTokenMutation.mutateAsync,
    isCheckingToken,
    tokenStatus: checkTokenMutation.data,
    
    // Tools
    listTools: listToolsMutation.mutate,
    tools: listToolsMutation.data,
  };
}

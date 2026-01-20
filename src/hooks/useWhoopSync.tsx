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
  needsReconnect?: boolean;
}

interface TokenCheckResult {
  valid: boolean;
  connected: boolean;
  expired?: boolean;
  expiresAt?: string;
  message: string;
}

export function useWhoopSync() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);
  const [isCheckingToken, setIsCheckingToken] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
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
      if (data.needsReconnect) {
        toast.error('Whoop niet verbonden - verbind opnieuw via Instellingen');
        return;
      }
      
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
      if (data.needsReconnect) {
        toast.error('Whoop niet verbonden - verbind opnieuw via Instellingen');
        return;
      }
      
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
    mutationFn: async (): Promise<SyncResult> => {
      setIsFullImporting(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('sync-whoop', {
        body: { 
          action: 'full-import', 
          start_date: '2026-01-01' 
        },
      });

      if (error) {
        throw error;
      }

      return data as SyncResult;
    },
    onSuccess: (data) => {
      if (data.needsReconnect) {
        toast.error('Whoop niet verbonden - verbind opnieuw via Instellingen');
        return;
      }
      
      if (data.success) {
        const saved = data.totalSaved;
        if (saved) {
          toast.success(
            `2026 data geïmporteerd: ${saved.recovery} recovery, ${saved.sleep} slaap, ${saved.strain} strain, ${saved.workouts} workouts`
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
      toast.error(`Import 2026 mislukt: ${error.message}`);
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

  const connectWhoopMutation = useMutation({
    mutationFn: async (): Promise<void> => {
      setIsConnecting(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('whoop-auth', {
        body: { redirect_url: `${window.location.origin}/settings` },
      });

      if (error) {
        throw error;
      }

      if (data?.authUrl) {
        // Redirect to Whoop OAuth
        window.location.href = data.authUrl;
      } else {
        throw new Error('No auth URL received');
      }
    },
    onError: (error: Error) => {
      toast.error(`Verbinding mislukt: ${error.message}`);
      setIsConnecting(false);
    },
  });

  const disconnectWhoopMutation = useMutation({
    mutationFn: async (): Promise<void> => {
      setIsDisconnecting(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('sync-whoop', {
        body: { action: 'disconnect' },
      });

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error('Disconnect failed');
      }
    },
    onSuccess: () => {
      // Refresh token status
      checkTokenMutation.mutate();
    },
    onError: (error: Error) => {
      toast.error(`Ontkoppelen mislukt: ${error.message}`);
    },
    onSettled: () => {
      setIsDisconnecting(false);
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
    
    // Full import 2026
    fullImport: fullImportMutation.mutate,
    isFullImporting,
    fullImportResult: fullImportMutation.data,
    
    // Token check
    checkToken: checkTokenMutation.mutateAsync,
    isCheckingToken,
    tokenStatus: checkTokenMutation.data,
    
    // Connect Whoop
    connectWhoop: connectWhoopMutation.mutate,
    isConnecting,
    
    // Disconnect Whoop
    disconnectWhoop: disconnectWhoopMutation.mutateAsync,
    isDisconnecting,
  };
}

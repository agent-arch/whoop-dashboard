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
}

export function useWhoopSync() {
  const [isSyncing, setIsSyncing] = useState(false);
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
    },
    onError: (error: Error) => {
      toast.error(`Sync failed: ${error.message}`);
    },
    onSettled: () => {
      setIsSyncing(false);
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
    sync: syncMutation.mutate,
    listTools: listToolsMutation.mutate,
    isSyncing,
    lastSyncResult: syncMutation.data,
    tools: listToolsMutation.data,
  };
}

import { useState } from 'react';
import { Search, Bell, LogOut, RefreshCw, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTodayRecovery } from '@/hooks/useFitnessData';
import { useWhoopSync } from '@/hooks/useWhoopSync';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  const { signOut } = useAuth();
  const { data: recovery } = useTodayRecovery();
  const { sync, isSyncing } = useWhoopSync();

  return (
    <header className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        {recovery?.recovery_score && (
          <Badge className="bg-primary text-primary-foreground text-2xs px-2.5 py-1 rounded-xl">
            {recovery.recovery_score}% Recovery
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search..." 
            className="pl-9 w-48 h-9 bg-card border-0 rounded-xl text-sm"
          />
        </div>
        
        <Button 
          variant="ghost" 
          size="icon" 
          className="w-9 h-9 bg-card hover:bg-card/80 rounded-lg"
        >
          <Bell className="w-4 h-4 text-muted-foreground" />
        </Button>
        
        <Button 
          variant="ghost" 
          size="icon" 
          className="w-9 h-9 bg-card hover:bg-card/80 rounded-lg"
          onClick={signOut}
        >
          <LogOut className="w-4 h-4 text-muted-foreground" />
        </Button>
        
        <Button 
          className="bg-primary hover:bg-primary/90 text-primary-foreground text-sm px-5 h-9 rounded-xl"
          onClick={() => sync()}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </Button>
      </div>
    </header>
  );
}

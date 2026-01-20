import { AlertCircle, CheckCircle, Download, Link, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ActionBannerProps {
  whoopConnected: boolean;
  hasData: boolean;
  lastSync?: Date | null;
  onConnect: () => void;
  onSync: () => void;
  onImport: () => void;
  isSyncing: boolean;
  isImporting: boolean;
  isConnecting: boolean;
}

type BannerStatus = 'connect' | 'import' | 'sync' | 'success';

function getBannerStatus(
  whoopConnected: boolean,
  hasData: boolean,
  lastSync?: Date | null
): BannerStatus {
  if (!whoopConnected) return 'connect';
  if (!hasData) return 'import';
  
  if (lastSync) {
    const hoursSinceSync = (Date.now() - lastSync.getTime()) / (1000 * 60 * 60);
    if (hoursSinceSync > 24) return 'sync';
  }
  
  return 'success';
}

const bannerConfig: Record<BannerStatus, {
  title: string;
  description: string;
  icon: typeof AlertCircle;
  variant: 'warning' | 'info' | 'success';
  actionLabel: string;
}> = {
  connect: {
    title: 'Verbind je Whoop account',
    description: 'Koppel je Whoop om je gezondheidsdata te synchroniseren.',
    icon: Link,
    variant: 'warning',
    actionLabel: 'Verbinden',
  },
  import: {
    title: 'Importeer je 2026 data',
    description: 'Haal al je data op vanaf 1 januari 2026 om te beginnen.',
    icon: Download,
    variant: 'info',
    actionLabel: 'Importeer 2026',
  },
  sync: {
    title: 'Je data is niet up-to-date',
    description: 'Synchroniseer je laatste Whoop data.',
    icon: RefreshCw,
    variant: 'warning',
    actionLabel: 'Synchroniseren',
  },
  success: {
    title: 'Je data is gesynchroniseerd',
    description: 'Alles is up-to-date.',
    icon: CheckCircle,
    variant: 'success',
    actionLabel: '',
  },
};

export function ActionBanner({
  whoopConnected,
  hasData,
  lastSync,
  onConnect,
  onSync,
  onImport,
  isSyncing,
  isImporting,
  isConnecting,
}: ActionBannerProps) {
  const status = getBannerStatus(whoopConnected, hasData, lastSync);
  const config = bannerConfig[status];
  const Icon = config.icon;
  
  const isLoading = isSyncing || isImporting || isConnecting;
  
  const handleAction = () => {
    switch (status) {
      case 'connect':
        onConnect();
        break;
      case 'import':
        onImport();
        break;
      case 'sync':
        onSync();
        break;
    }
  };

  return (
    <div
      className={cn(
        'flex items-center justify-between p-4 rounded-xl mb-6',
        config.variant === 'warning' && 'bg-orange-500/10 border border-orange-500/20',
        config.variant === 'info' && 'bg-blue-500/10 border border-blue-500/20',
        config.variant === 'success' && 'bg-green-500/10 border border-green-500/20'
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'p-2 rounded-lg',
            config.variant === 'warning' && 'bg-orange-500/20 text-orange-500',
            config.variant === 'info' && 'bg-blue-500/20 text-blue-500',
            config.variant === 'success' && 'bg-green-500/20 text-green-500'
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-medium text-foreground">{config.title}</h3>
          <p className="text-sm text-muted-foreground">{config.description}</p>
        </div>
      </div>
      
      {status !== 'success' && (
        <Button
          onClick={handleAction}
          disabled={isLoading}
          variant={config.variant === 'warning' ? 'default' : 'secondary'}
          className={cn(
            config.variant === 'warning' && 'bg-orange-500 hover:bg-orange-600',
            config.variant === 'info' && 'bg-blue-500 hover:bg-blue-600 text-white'
          )}
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Bezig...
            </>
          ) : (
            config.actionLabel
          )}
        </Button>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { 
  Activity, 
  LayoutDashboard, 
  Heart, 
  Moon, 
  Flame,
  Dumbbell, 
  Apple, 
  Settings, 
  ChevronDown,
  Plus,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { useWhoopSync } from '@/hooks/useWhoopSync';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { nl } from 'date-fns/locale';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

const navItems = [
  { title: 'Overview', url: '/', icon: LayoutDashboard },
  { title: 'Recovery', url: '/recovery', icon: Heart },
  { title: 'Sleep', url: '/sleep', icon: Moon },
  { title: 'Strain', url: '/strain', icon: Flame },
  { title: 'Workouts', url: '/workouts', icon: Dumbbell },
  { title: 'Nutrition', url: '/nutrition', icon: Apple },
  { title: 'Settings', url: '/settings', icon: Settings },
];

const metricItems = [
  { title: 'Recovery', color: 'bg-fitness-recovery' },
  { title: 'Sleep', color: 'bg-fitness-strain' },
  { title: 'Strain', color: 'bg-fitness-warning' },
];

export function AppSidebar() {
  const location = useLocation();
  const { data: profile } = useProfile();
  const { sync, isSyncing, lastSyncResult, checkToken, tokenStatus } = useWhoopSync();
  const [metricsOpen, setMetricsOpen] = useState(true);
  const [hasCheckedToken, setHasCheckedToken] = useState(false);

  const isActive = (url: string) => location.pathname === url;

  // Check token on mount
  useEffect(() => {
    if (!hasCheckedToken) {
      checkToken().then(() => setHasCheckedToken(true)).catch(() => setHasCheckedToken(true));
    }
  }, [checkToken, hasCheckedToken]);

  // Get initials from profile name
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isTokenValid = tokenStatus?.valid;
  const isTokenExpired = tokenStatus?.expired;

  return (
    <aside className="w-[200px] min-h-screen bg-muted flex flex-col p-4">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-2 mb-8">
        <div className="w-7 h-7 bg-foreground rounded-lg flex items-center justify-center">
          <Activity className="w-4 h-4 text-background" />
        </div>
        <span className="text-sm font-semibold text-foreground">ruben's fitness</span>
      </Link>

      {/* Profile Section */}
      <div className="flex flex-col items-center mb-8">
        <div className="relative mb-3">
          <div className="w-20 h-20 rounded-full bg-gradient-to-b from-fitness-recovery via-[#3D8B7A] to-[#2D6B5A] flex items-center justify-center">
            <span className="text-2xl font-semibold text-white">
              {profile?.full_name ? getInitials(profile.full_name) : 'RS'}
            </span>
          </div>
          <div className="absolute bottom-0 right-0 w-5 h-5 bg-fitness-recovery rounded-full flex items-center justify-center border-2 border-muted">
            <Plus className="w-3 h-3 text-white" />
          </div>
        </div>
        <span className="text-sm font-semibold text-foreground">
          {profile?.full_name || 'Ruben Strootman'}
        </span>
        <span className="text-xs text-muted-foreground">
          {profile?.height_m ? `${profile.height_m}m` : '1.84m'} • {profile?.weight_kg ? `${profile.weight_kg}kg` : '102kg'}
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {navItems.slice(0, 1).map((item) => (
          <Link
            key={item.url}
            to={item.url}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              isActive(item.url)
                ? "bg-background text-foreground"
                : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
            )}
          >
            <item.icon className="w-[18px] h-[18px]" />
            <span>{item.title}</span>
          </Link>
        ))}

        {/* Metrics Submenu */}
        <Collapsible open={metricsOpen} onOpenChange={setMetricsOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-background/50 hover:text-foreground transition-colors">
            <span>Metrics</span>
            <ChevronDown className={cn(
              "w-4 h-4 transition-transform",
              metricsOpen && "rotate-180"
            )} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pl-3 space-y-1 mt-1">
            {metricItems.map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground"
              >
                <div className={cn("w-2 h-2 rounded-sm", item.color)} />
                <span>{item.title}</span>
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>

        {navItems.slice(1).map((item) => (
          <Link
            key={item.url}
            to={item.url}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              isActive(item.url)
                ? "bg-background text-foreground"
                : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
            )}
          >
            <item.icon className="w-[18px] h-[18px]" />
            <span>{item.title}</span>
          </Link>
        ))}
      </nav>

      {/* Sync Card */}
      <div className="bg-secondary rounded-2xl p-4 mt-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-white">Sync Data</p>
              {isTokenValid ? (
                <CheckCircle2 className="w-3 h-3 text-fitness-recovery" />
              ) : isTokenExpired ? (
                <XCircle className="w-3 h-3 text-destructive" />
              ) : null}
            </div>
            <p className="text-2xs text-gray-400">
              {isTokenExpired ? 'Token Verlopen' : 'Whoop Connected'}
            </p>
          </div>
          <button 
            onClick={() => sync()}
            disabled={isSyncing || !isTokenValid}
            className="w-10 h-10 border-2 border-dashed border-gray-500 rounded-xl flex items-center justify-center hover:border-gray-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSyncing ? (
              <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 text-gray-400" />
            )}
          </button>
        </div>
        {(lastSyncResult?.syncedAt || profile?.updated_at) && (
          <p className="text-2xs text-gray-500">
            Laatste sync: {formatDistanceToNow(new Date(lastSyncResult?.syncedAt || profile?.updated_at || ''), { addSuffix: true, locale: nl })}
          </p>
        )}
        {isTokenExpired && (
          <Link 
            to="/settings" 
            className="text-2xs text-primary hover:underline mt-1 block"
          >
            → Ga naar instellingen
          </Link>
        )}
      </div>
    </aside>
  );
}

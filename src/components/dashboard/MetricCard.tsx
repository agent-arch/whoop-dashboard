import { ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  number: string;
  title: string;
  value: string;
  icon: ReactNode;
  variant: 'recovery' | 'sleep' | 'strain' | 'add';
  className?: string;
}

const variantStyles = {
  recovery: 'bg-fitness-recovery',
  sleep: 'bg-secondary',
  strain: 'bg-fitness-strain',
  add: 'border-2 border-dashed border-muted-foreground/30 bg-transparent',
};

export function MetricCard({ number, title, value, icon, variant, className }: MetricCardProps) {
  if (variant === 'add') {
    return (
      <div className={cn(
        "w-[120px] h-[160px] rounded-2xl flex items-center justify-center cursor-pointer hover:border-muted-foreground/50 transition-colors",
        variantStyles.add,
        className
      )}>
        <div className="w-10 h-10 border-2 border-dashed border-muted-foreground/30 rounded-xl flex items-center justify-center">
          {icon}
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "w-[140px] h-[160px] rounded-2xl p-4 flex flex-col relative",
      variantStyles[variant],
      className
    )}>
      {/* Number Badge */}
      <span className="absolute top-3 left-3 text-2xs text-white/80 bg-white/20 px-2 py-0.5 rounded">
        {number}
      </span>
      
      {/* Menu Button */}
      <button className="absolute top-3 right-3 text-white/60 hover:text-white">
        <MoreHorizontal className="w-4 h-4" />
      </button>
      
      {/* Icon */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-11 h-11 bg-white/20 rounded-full flex items-center justify-center">
          {icon}
        </div>
      </div>
      
      {/* Label and Value */}
      <div className="mt-auto">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-white/80">{value}</p>
      </div>
    </div>
  );
}

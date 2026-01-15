import { cn } from '@/lib/utils';

interface ProgressCardProps {
  className?: string;
}

export function ProgressCard({ className }: ProgressCardProps) {
  return (
    <div 
      className={cn(
        "w-[100px] h-[160px] rounded-2xl relative overflow-hidden cursor-pointer",
        className
      )}
      style={{
        background: 'linear-gradient(135deg, #F5E6D3 0%, #2D2D2D 50%, #E07B67 100%)',
      }}
    >
      <div className="absolute bottom-4 left-4">
        <p className="text-xs font-medium text-white">Your</p>
        <p className="text-xs font-medium text-white">Progress</p>
      </div>
    </div>
  );
}

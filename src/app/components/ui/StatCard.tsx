import React from 'react';
import { LucideIcon, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: {
    value: number;
    label: string;
    isPositive?: boolean;
  };
  subValue?: string;
  subValueColor?: string;
  className?: string;
}

export function StatCard({
  title,
  value,
  unit,
  icon: Icon,
  trend,
  iconColor = '#1E88E5',
  subValue,
  subValueColor,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl p-6 shadow-sm border border-gray-100',
        'transition-all duration-200 hover:shadow-md hover:border-gray-200',
        'cursor-default',
        className
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className="p-3 rounded-lg transition-transform duration-200 hover:scale-105"
          style={{ backgroundColor: `${iconColor}15` }}
        >
          <Icon className="w-6 h-6" style={{ color: iconColor }} />
        </div>
        {trend && (
          <div
            className={cn(
              'flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md font-semibold',
              trend.isPositive
                ? 'bg-green-50 text-[#2E7D32]'
                : 'bg-red-50 text-[#D32F2F]'
            )}
          >
            {trend.isPositive ? (
              <ArrowUp className="w-3.5 h-3.5" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5" />
            )}
            <span>{trend.value}%</span>
          </div>
        )}
      </div>
      <div className="space-y-2">
        <p className="text-sm text-[#4B5563] font-medium">{title}</p>
        <div className="flex items-baseline gap-2">
          <h3 className="text-3xl font-bold text-[#1F2937] tabular-nums tracking-tight">{value}</h3>
          {unit && <span className="text-base text-[#4B5563] font-medium">{unit}</span>}
        </div>
        {subValue && (
          <p className="text-sm font-medium" style={{ color: subValueColor || '#4B5563' }}>
            {subValue}
          </p>
        )}
        {trend && (
          <p className="text-xs text-[#4B5563]">{trend.label}</p>
        )}
      </div>
    </div>
  );
}
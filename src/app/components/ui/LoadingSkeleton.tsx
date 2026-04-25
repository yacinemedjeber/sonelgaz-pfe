import React from 'react';
import { cn } from '../../lib/utils';

interface LoadingSkeletonProps {
  className?: string;
  variant?: 'text' | 'card' | 'stat' | 'table' | 'chart';
  rows?: number;
}

export function LoadingSkeleton({ className = '', variant = 'text', rows = 3 }: LoadingSkeletonProps) {
  const baseClass = 'animate-pulse bg-gray-200 rounded-lg';

  if (variant === 'text') {
    return (
      <div className={cn('space-y-3', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className={cn(baseClass, 'h-4')}
            style={{ width: `${Math.random() * 30 + 60}%` }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={cn('bg-white rounded-xl shadow-sm border border-gray-100 p-6', className)}>
        <div className={cn(baseClass, 'h-6 w-1/3 mb-4')} />
        <div className="space-y-3">
          <div className={cn(baseClass, 'h-4 w-full')} />
          <div className={cn(baseClass, 'h-4 w-5/6')} />
          <div className={cn(baseClass, 'h-4 w-4/6')} />
        </div>
      </div>
    );
  }

  if (variant === 'stat') {
    return (
      <div className={cn('bg-white rounded-xl shadow-sm border border-gray-100 p-6', className)}>
        <div className="flex items-start justify-between mb-4">
          <div className={cn(baseClass, 'h-5 w-28')} />
          <div className={cn(baseClass, 'h-10 w-10 rounded-lg')} />
        </div>
        <div className={cn(baseClass, 'h-8 w-32 mb-2')} />
        <div className={cn(baseClass, 'h-4 w-24')} />
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className={cn('bg-white rounded-xl shadow-sm border border-gray-100', className)}>
        {/* Header */}
        <div className="grid grid-cols-4 gap-4 p-4 border-b border-gray-100">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={cn(baseClass, 'h-4')} />
          ))}
        </div>
        {/* Rows */}
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} className="grid grid-cols-4 gap-4 p-4 border-b border-gray-100">
            {Array.from({ length: 4 }).map((_, colIndex) => (
              <div
                key={colIndex}
                className={cn(baseClass, 'h-4')}
                style={{ width: colIndex === 0 ? '60%' : '80%' }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'chart') {
    return (
      <div className={cn('bg-white rounded-xl shadow-sm border border-gray-100 p-6', className)}>
        <div className={cn(baseClass, 'h-6 w-1/3 mb-6')} />
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-end gap-2">
              <div
                className={cn(baseClass)}
                style={{
                  height: `${Math.random() * 80 + 40}px`,
                  width: '100%',
                }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={cn(baseClass, 'h-3 w-8')} />
          ))}
        </div>
      </div>
    );
  }

  return <div className={cn(baseClass, className)} />;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <LoadingSkeleton className="h-8 w-48" />
        <LoadingSkeleton className="h-4 w-64" />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <LoadingSkeleton key={i} variant="stat" />
        ))}
      </div>

      {/* Chart */}
      <LoadingSkeleton variant="chart" className="h-96" />

      {/* Tips Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <LoadingSkeleton key={i} variant="card" />
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return <LoadingSkeleton variant="table" rows={rows} />;
}

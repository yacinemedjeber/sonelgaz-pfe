import React from 'react';
import { cn } from '../../lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'secondary' | 'error' | 'info';
  className?: string;
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  const variants = {
    default: 'bg-gray-100 text-gray-700',
    primary: 'bg-blue-100 text-[#008AC9]',
    success: 'bg-green-100 text-[#00A651]',
    warning: 'bg-yellow-100 text-[#F9A825]',
    danger: 'bg-red-100 text-[#D32F2F]',
    error: 'bg-red-100 text-[#D32F2F]',
    secondary: 'bg-gray-100 text-[#4B5563]',
    info: 'bg-blue-100 text-[#008AC9]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
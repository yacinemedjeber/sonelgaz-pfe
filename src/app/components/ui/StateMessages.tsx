import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StateMessageProps {
  type: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  isRTL?: boolean;
}

export function StateMessage({
  type,
  title,
  message,
  action,
  className = '',
  isRTL = false,
}: StateMessageProps) {
  const config = {
    success: {
      icon: CheckCircle,
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      iconColor: 'text-[#00A651]',
      textColor: 'text-green-900',
    },
    error: {
      icon: XCircle,
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      iconColor: 'text-[#D32F2F]',
      textColor: 'text-red-900',
    },
    warning: {
      icon: AlertTriangle,
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      iconColor: 'text-[#F9A825]',
      textColor: 'text-yellow-900',
    },
    info: {
      icon: Info,
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      iconColor: 'text-[#008AC9]',
      textColor: 'text-blue-900',
    },
  };

  const { icon: Icon, bgColor, borderColor, iconColor, textColor } = config[type];

  return (
    <div
      className={cn(
        bgColor,
        borderColor,
        'border rounded-xl p-4',
        isRTL && 'text-right',
        className
      )}
    >
      <div className={cn('flex gap-3', isRTL && 'flex-row-reverse')}>
        <Icon className={cn('w-6 h-6 flex-shrink-0', iconColor)} />
        <div className="flex-1">
          {title && (
            <h4 className={cn('font-semibold mb-1', textColor)}>
              {title}
            </h4>
          )}
          <p className={cn('text-sm', textColor)}>{message}</p>
          {action && (
            <button
              onClick={action.onClick}
              className={cn(
                'mt-3 px-4 py-2 rounded-lg font-medium text-sm transition-colors',
                type === 'success' && 'bg-[#00A651] text-white hover:bg-[#008A41]',
                type === 'error' && 'bg-[#D32F2F] text-white hover:bg-[#B71C1C]',
                type === 'warning' && 'bg-[#F9A825] text-white hover:bg-[#F57F17]',
                type === 'info' && 'bg-[#008AC9] text-white hover:bg-[#006FA1]'
              )}
            >
              {action.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SuccessMessage({
  title,
  message,
  action,
  className,
  isRTL,
}: Omit<StateMessageProps, 'type'>) {
  return (
    <StateMessage
      type="success"
      title={title}
      message={message}
      action={action}
      className={className}
      isRTL={isRTL}
    />
  );
}

export function ErrorMessage({
  title,
  message,
  action,
  className,
  isRTL,
}: Omit<StateMessageProps, 'type'>) {
  return (
    <StateMessage
      type="error"
      title={title}
      message={message}
      action={action}
      className={className}
      isRTL={isRTL}
    />
  );
}

export function WarningMessage({
  title,
  message,
  action,
  className,
  isRTL,
}: Omit<StateMessageProps, 'type'>) {
  return (
    <StateMessage
      type="warning"
      title={title}
      message={message}
      action={action}
      className={className}
      isRTL={isRTL}
    />
  );
}

export function InfoMessage({
  title,
  message,
  action,
  className,
  isRTL,
}: Omit<StateMessageProps, 'type'>) {
  return (
    <StateMessage
      type="info"
      title={title}
      message={message}
      action={action}
      className={className}
      isRTL={isRTL}
    />
  );
}

import React, { useEffect } from 'react';
import { CheckCircle, AlertCircle, XCircle, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  onClose: () => void;
}

export function Toast({ message, type = 'info', duration = 3000, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-[#2E7D32]" />,
    error: <XCircle className="w-5 h-5 text-[#D32F2F]" />,
    warning: <AlertCircle className="w-5 h-5 text-[#F9A825]" />,
    info: <AlertCircle className="w-5 h-5 text-[#1E88E5]" />,
  };

  const styles = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200',
  };

  return (
    <div
      className={cn(
        'fixed bottom-4 end-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg max-w-md animate-in slide-in-from-bottom-5',
        styles[type]
      )}
    >
      {icons[type]}
      <p className="flex-1 text-sm font-medium text-[#1F2937]">{message}</p>
      <button
        onClick={onClose}
        className="p-1 hover:bg-white/50 rounded transition-colors"
      >
        <X className="w-4 h-4 text-[#6B7280]" />
      </button>
    </div>
  );
}

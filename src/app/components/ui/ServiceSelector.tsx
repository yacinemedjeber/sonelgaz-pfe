import React, { useEffect, useState, useRef } from 'react';
import { Zap, Flame, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useService, ServiceType } from '../../contexts/ServiceContext';
import { useMeters } from '../../contexts/MeterContext';
import { cn } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';

export function ServiceSelector() {
  const { t, isRTL } = useLanguage();
  const { serviceType, setServiceType } = useService();
  const { meters, activeMeter, setActiveMeter } = useMeters();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Keep service type in sync with active meter if user has meters
  useEffect(() => {
    if (activeMeter && activeMeter.serviceType !== serviceType) {
      setServiceType(activeMeter.serviceType);
    }
  }, [activeMeter, serviceType, setServiceType]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // For Admin or logged out, or users with no meters yet
  if (!user || user.role === 'admin' || meters.length === 0) {
    const services: { type: ServiceType; icon: typeof Zap; label: string; color: string }[] = [
      {
        type: 'electricity',
        icon: Zap,
        label: t('electricity'),
        color: 'text-[#1E88E5] bg-blue-50 hover:bg-blue-100',
      },
      {
        type: 'gas',
        icon: Flame,
        label: t('gas'),
        color: 'text-[#F57C00] bg-orange-50 hover:bg-orange-100',
      },
    ];

    return (
      <div className="inline-flex items-center gap-2 bg-gray-100 rounded-lg p-[1px] overflow-x-auto max-w-full">
        {services.map((service) => {
          const Icon = service.icon;
          const isActive = serviceType === service.type;
          
          return (
            <button
              key={service.type}
              onClick={() => setServiceType(service.type)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all',
                isActive
                  ? cn('bg-white shadow-sm', service.color.split('hover:')[0])
                  : 'text-gray-600 hover:bg-gray-200',
                isRTL && "flex-row-reverse"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{service.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  // For regular users with meters: Dropdown Design
  const isElec = activeMeter?.serviceType === 'electricity';
  const ActiveIcon = isElec ? Zap : Flame;
  const activeColor = isElec 
      ? 'text-[#1E88E5] bg-blue-50' 
      : 'text-[#F57C00] bg-orange-50';
  const activeLabel = isElec ? (isRTL ? 'كهرباء' : 'Élec') : (isRTL ? 'غاز' : 'Gaz');

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => meters.length > 1 && setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg transition-all whitespace-nowrap bg-white shadow-sm border border-gray-100 hover:border-gray-300',
          activeColor,
          isRTL && "flex-row-reverse"
        )}
        title={activeMeter?.meterNumber}
      >
        <ActiveIcon className="w-4 h-4 flex-shrink-0" />
        <span className={cn("text-xs font-bold", isElec ? "text-blue-700" : "text-orange-700")}>
          {activeLabel}
        </span>
        <span className="font-mono text-sm tracking-wider font-semibold text-gray-800">{activeMeter?.meterNumber}</span>
        {meters.length > 1 && (
          <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", isOpen && "rotate-180", isRTL ? "mr-1" : "ml-1")} />
        )}
      </button>

      {isOpen && meters.length > 1 && (
        <div className={cn(
          "absolute top-full mt-2 min-w-[220px] bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-50 overflow-hidden",
          isRTL ? "right-0" : "left-0"
        )}>
          <div className={cn("px-4 py-2 border-b border-gray-50", isRTL && "text-right")}>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{isRTL ? 'اختر عداداً' : 'Sélectionnez un compteur'}</span>
          </div>
          <div className="max-h-60 overflow-y-auto">
            {meters.map((meter) => {
              const isMeterElec = meter.serviceType === 'electricity';
              const Icon = isMeterElec ? Zap : Flame;
              const isActive = activeMeter?.id === meter.id;
              const label = isMeterElec ? (isRTL ? 'كهرباء' : 'Élec') : (isRTL ? 'غاز' : 'Gaz');

              return (
                <button
                  key={meter.id}
                  onClick={() => {
                    setActiveMeter(meter);
                    setServiceType(meter.serviceType);
                    setIsOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-2.5 transition-all text-sm',
                    isActive ? 'bg-gray-50' : 'hover:bg-gray-50',
                    isRTL && "flex-row-reverse text-right"
                  )}
                >
                  <div className={cn("p-1.5 rounded-md", isMeterElec ? 'bg-blue-50 text-[#1E88E5]' : 'bg-orange-50 text-[#F57C00]')}>
                    <Icon className="w-4 h-4 flex-shrink-0" />
                  </div>
                  <div>
                    <div className={cn("font-mono tracking-wider font-medium", isActive ? "text-gray-900" : "text-gray-700")}>{meter.meterNumber}</div>
                    <div className={cn("text-xs mt-0.5", isMeterElec ? "text-blue-600" : "text-orange-600")}>{label}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

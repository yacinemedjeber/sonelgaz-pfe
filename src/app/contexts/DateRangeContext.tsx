import React, { createContext, useContext, useState, ReactNode } from 'react';

export type DateRangePreset = 
  | 'last7days'
  | 'last30days'
  | 'last90days'
  | 'thisMonth'
  | 'lastMonth'
  | 'last6months'
  | 'thisYear';

interface DateRangeContextType {
  dateRange: DateRangePreset;
  setDateRange: (range: DateRangePreset) => void;
  getDateRangeLabel: (isRTL: boolean) => string;
  getDateRangeDates: () => { startDate: Date; endDate: Date };
}

const DateRangeContext = createContext<DateRangeContextType | undefined>(undefined);

export function DateRangeProvider({ children }: { children: ReactNode }) {
  const [dateRange, setDateRange] = useState<DateRangePreset>('last30days');

  const getDateRangeLabel = (isRTL: boolean): string => {
    const labels: Record<DateRangePreset, { ar: string; fr: string }> = {
      last7days: { ar: 'آخر 7 أيام', fr: 'Derniers 7 jours' },
      last30days: { ar: 'آخر 30 يومًا', fr: 'Derniers 30 jours' },
      last90days: { ar: 'آخر 90 يومًا', fr: 'Derniers 90 jours' },
      thisMonth: { ar: 'هذا الشهر', fr: 'Ce mois' },
      lastMonth: { ar: 'الشهر الماضي', fr: 'Mois dernier' },
      last6months: { ar: 'آخر 6 أشهر', fr: 'Derniers 6 mois' },
      thisYear: { ar: 'هذا العام', fr: 'Cette année' },
    };
    return isRTL ? labels[dateRange].ar : labels[dateRange].fr;
  };

  const getDateRangeDates = (): { startDate: Date; endDate: Date } => {
    const endDate = new Date();
    const startDate = new Date();

    switch (dateRange) {
      case 'last7days':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case 'last30days':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case 'last90days':
        startDate.setDate(endDate.getDate() - 90);
        break;
      case 'thisMonth':
        startDate.setDate(1);
        break;
      case 'lastMonth':
        startDate.setMonth(endDate.getMonth() - 1);
        startDate.setDate(1);
        endDate.setDate(0); // Last day of previous month
        break;
      case 'last6months':
        startDate.setMonth(endDate.getMonth() - 6);
        break;
      case 'thisYear':
        startDate.setMonth(0);
        startDate.setDate(1);
        break;
    }

    return { startDate, endDate };
  };

  return (
    <DateRangeContext.Provider
      value={{
        dateRange,
        setDateRange,
        getDateRangeLabel,
        getDateRangeDates,
      }}
    >
      {children}
    </DateRangeContext.Provider>
  );
}

export function useDateRange() {
  const context = useContext(DateRangeContext);
  if (context === undefined) {
    throw new Error('useDateRange must be used within a DateRangeProvider');
  }
  return context;
}

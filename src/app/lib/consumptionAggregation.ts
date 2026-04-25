import { format, parseISO, subDays, startOfMonth, endOfMonth, startOfYear, endOfYear, isWithinInterval, eachDayOfInterval, isSameDay } from 'date-fns';
import { ar, fr } from 'date-fns/locale';

export interface ConsumptionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  value: number;
  serviceType: 'electricity' | 'gas';
}

export function aggregateConsumptions(
  records: ConsumptionRecord[], 
  serviceType: 'electricity' | 'gas', 
  isRTL: boolean,
  limitStartDate?: Date,
  limitEndDate?: Date
) {
  const locale = isRTL ? ar : fr;
  const filtered = records.filter(r => r.serviceType === serviceType).sort((a, b) => a.date.localeCompare(b.date));

  if (filtered.length === 0) {
    return {
      daily: [],
      monthly: [],
      yearly: [],
      today: 0,
      currentMonthTotal: 0,
      periodTotal: 0,
      currentYearTotal: 0,
      lastReadingDate: null,
      insights: {
          peakDay: { date: null, value: 0 },
          weeklyChange: 0,
          hasEnoughData: false
      }
    };
  }

  const now = new Date();
  const currentMonthStart = startOfMonth(now);
  const currentMonthEnd = endOfMonth(now);
  const currentYearStart = startOfYear(now);
  const currentYearEnd = endOfYear(now);

  let currentMonthTotal = 0;
  let currentYearTotal = 0;
  let periodTotal = 0;

  // Monthly breakdown for bar chart
  const monthlyMap: Record<string, number> = {};
  // Yearly breakdown
  const yearlyMap: Record<string, number> = {};

  filtered.forEach(r => {
    const d = parseISO(r.date);
    const val = Number(r.value);

    // Current Month Total
    if (isWithinInterval(d, { start: currentMonthStart, end: currentMonthEnd })) {
      currentMonthTotal += val;
    }

    // Period Total (Custom Filter)
    if (limitStartDate && limitEndDate) {
      if (isWithinInterval(d, { start: limitStartDate, end: limitEndDate })) {
        periodTotal += val;
      }
    } else {
      periodTotal = currentMonthTotal;
    }

    // Current Year Total
    if (isWithinInterval(d, { start: currentYearStart, end: currentYearEnd })) {
      currentYearTotal += val;
    }

    // Month grouping (Key: 2024-01)
    const mKey = format(d, 'yyyy-MM');
    monthlyMap[mKey] = (monthlyMap[mKey] || 0) + val;

    // Year grouping
    const yKey = format(d, 'yyyy');
    yearlyMap[yKey] = (yearlyMap[yKey] || 0) + val;
  });

  // Determine the relevant date range for daily display
  const dailyStartDate = limitStartDate || subDays(now, 30);
  const dailyEndDate = limitEndDate || now;

  // Create a map for quick lookup
  const recordMap: Record<string, number> = {};
  filtered.forEach(r => {
    recordMap[r.date] = Number(r.value);
  });

  // Generate every day in the interval to fill gaps with 0
  const allDays = eachDayOfInterval({
    start: dailyStartDate,
    end: dailyEndDate
  });

  const daily = allDays.map((d, i, arr) => {
    const dateStr = format(d, 'yyyy-MM-dd');
    const value = recordMap[dateStr] || 0;
    
    // Trend calculation
    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (i > 0) {
      const prevDateStr = format(arr[i-1], 'yyyy-MM-dd');
      const prevValue = recordMap[prevDateStr] || 0;
      if (value > prevValue) {
        trend = 'up';
      } else if (value < prevValue) {
        trend = 'down';
      } else {
        trend = 'stable';
      }
    }

    return {
      id: dateStr,
      date: format(d, 'dd MMM', { locale }),
      fullDate: dateStr,
      value: Number(value.toFixed(2)),
      trend
    };
  });

  // Today's value (Actual today's reading, or 0 if missing)
  const todayDateStr = format(now, 'yyyy-MM-dd');
  const today = recordMap[todayDateStr] || 0;
  const lastReadingDate = filtered.length > 0 ? filtered[filtered.length - 1].date : todayDateStr;

  // Format monthly for bar chart (Last 12 months)
  const monthly = Object.entries(monthlyMap).sort().slice(-12).map(([key, val]) => ({
    id: key,
    month: format(parseISO(`${key}-01`), 'MMM', { locale }),
    value: Number(val.toFixed(2)),
    fullMonth: key
  }));

  // NEW: Calculate Insights
  // 1. Peak Day in the filtered service data
  let peakDay = { date: '', value: 0 };
  filtered.forEach(r => {
    if (Number(r.value) > peakDay.value) {
        peakDay = { date: r.date, value: Number(r.value) };
    }
  });

  // 2. Weekly Change (Last 7 days vs prior 7 days)
  const week1End = now;
  const week1Start = subDays(now, 7);
  const week0End = subDays(now, 8);
  const week0Start = subDays(now, 15);

  let week1Total = 0;
  let week0Total = 0;

  filtered.forEach(r => {
    const d = parseISO(r.date);
    if (isWithinInterval(d, { start: week1Start, end: week1End })) week1Total += Number(r.value);
    if (isWithinInterval(d, { start: week0Start, end: week0End })) week0Total += Number(r.value);
  });

  const weeklyChange = week0Total > 0 ? ((week1Total - week0Total) / week0Total) * 100 : 0;

  return {
    daily,
    monthly,
    today,
    currentMonthTotal: Number(currentMonthTotal.toFixed(2)),
    periodTotal: Number(periodTotal.toFixed(2)),
    currentYearTotal: Number(currentYearTotal.toFixed(2)),
    lastReadingDate,
    insights: {
        peakDay: {
            date: peakDay.date ? format(parseISO(peakDay.date), 'dd MMMM', { locale }) : null,
            value: Number(peakDay.value.toFixed(1))
        },
        weeklyChange: Number(weeklyChange.toFixed(1)),
        hasEnoughData: week0Total > 0
    }
  };
}

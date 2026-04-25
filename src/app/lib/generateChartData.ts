import { DateRangePreset } from '../contexts/DateRangeContext';

interface ChartDataPoint {
  date: string;
  value: number;
  id: string; // Add unique identifier
}

export function generateConsumptionData(
  dateRange: DateRangePreset,
  serviceType: 'electricity' | 'gas'
): ChartDataPoint[] {
  const now = new Date();
  const data: ChartDataPoint[] = [];

  // Base consumption values
  const electricityBase = 16;
  const gasBase = 4.5;
  const baseValue = serviceType === 'electricity' ? electricityBase : gasBase;

  // Helper to format date
  const formatDate = (date: Date, format: 'short' | 'medium' | 'long') => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jui', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();

    if (format === 'short') {
      return `${day.toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
    } else if (format === 'medium') {
      return `${day} ${month}`;
    } else {
      return `${month} ${year}`;
    }
  };

  // Helper to create stable unique key from date
  const getUniqueKey = (date: Date, context: string) => {
    const timestamp = date.getTime();
    return `${serviceType}-${dateRange}-${context}-${timestamp}`;
  };

  // Generate random variation
  const getRandomVariation = (base: number, variance: number) => {
    return base + (Math.random() - 0.5) * variance * 2;
  };

  switch (dateRange) {
    case 'last7days': {
      // Daily data for last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const index = 6 - i;
        data.push({
          date: formatDate(date, 'medium'),
          value: parseFloat(getRandomVariation(baseValue, baseValue * 0.3).toFixed(1)),
          id: `${serviceType}-${dateRange}-day-${index}`,
        });
      }
      break;
    }

    case 'last30days': {
      // Daily data for last 30 days (every 2 days to keep chart readable)
      for (let i = 29; i >= 0; i -= 1) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const index = 29 - i;
        data.push({
          date: formatDate(date, 'medium'),
          value: parseFloat(getRandomVariation(baseValue, baseValue * 0.35).toFixed(1)),
          id: `${serviceType}-${dateRange}-day-${index}`,
        });
      }
      break;
    }

    case 'last90days': {
      // Weekly data for last 90 days
      for (let i = 12; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i * 7);
        const index = 12 - i;
        data.push({
          date: formatDate(date, 'short'),
          value: parseFloat(getRandomVariation(baseValue * 7, baseValue * 7 * 0.25).toFixed(1)),
          id: `${serviceType}-${dateRange}-week-${index}`,
        });
      }
      break;
    }

    case 'thisMonth': {
      // Daily data for current month
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const currentDay = now.getDate();
      
      for (let i = 0; i < currentDay; i++) {
        const date = new Date(firstDay);
        date.setDate(date.getDate() + i);
        data.push({
          date: formatDate(date, 'medium'),
          value: parseFloat(getRandomVariation(baseValue, baseValue * 0.35).toFixed(1)),
          id: `${serviceType}-${dateRange}-day-${i}`,
        });
      }
      break;
    }

    case 'lastMonth': {
      // Daily data for last month (every 2 days)
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      const daysInLastMonth = lastMonthEnd.getDate();
      
      for (let i = 0; i < daysInLastMonth; i += 2) {
        const date = new Date(lastMonthStart);
        date.setDate(date.getDate() + i);
        const index = Math.floor(i / 2);
        data.push({
          date: formatDate(date, 'medium'),
          value: parseFloat(getRandomVariation(baseValue, baseValue * 0.35).toFixed(1)),
          id: `${serviceType}-${dateRange}-day-${index}`,
        });
      }
      break;
    }

    case 'last6months': {
      // Weekly data for last 6 months
      for (let i = 25; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i * 7);
        const index = 25 - i;
        data.push({
          date: formatDate(date, 'short'),
          value: parseFloat(getRandomVariation(baseValue * 7, baseValue * 7 * 0.3).toFixed(1)),
          id: `${serviceType}-${dateRange}-week-${index}`,
        });
      }
      break;
    }

    case 'thisYear': {
      // Monthly data for current year
      const currentMonth = now.getMonth();
      const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jui', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
      
      for (let i = 0; i <= currentMonth; i++) {
        const daysInMonth = new Date(now.getFullYear(), i + 1, 0).getDate();
        const date = new Date(now.getFullYear(), i, 1);
        data.push({
          date: months[i],
          value: parseFloat(getRandomVariation(baseValue * daysInMonth, baseValue * daysInMonth * 0.2).toFixed(1)),
          id: `${serviceType}-${dateRange}-month-${i}`,
        });
      }
      break;
    }
  }

  return data;
}

// Calculate aggregate stats based on date range
export function calculateStats(
  dateRange: DateRangePreset,
  serviceType: 'electricity' | 'gas'
) {
  const electricityBase = 16;
  const gasBase = 4.5;
  const baseValue = serviceType === 'electricity' ? electricityBase : gasBase;

  let todayValue: number;
  let periodValue: number;
  let avgDaily: number;

  switch (dateRange) {
    case 'last7days':
      todayValue = parseFloat((baseValue + Math.random() * 4).toFixed(1));
      periodValue = parseFloat((baseValue * 7 + Math.random() * 20).toFixed(1));
      avgDaily = parseFloat((periodValue / 7).toFixed(1));
      break;

    case 'last30days':
      todayValue = parseFloat((baseValue + Math.random() * 4).toFixed(1));
      periodValue = parseFloat((baseValue * 30 + Math.random() * 50).toFixed(1));
      avgDaily = parseFloat((periodValue / 30).toFixed(1));
      break;

    case 'last90days':
      todayValue = parseFloat((baseValue + Math.random() * 4).toFixed(1));
      periodValue = parseFloat((baseValue * 90 + Math.random() * 100).toFixed(1));
      avgDaily = parseFloat((periodValue / 90).toFixed(1));
      break;

    case 'thisMonth':
      todayValue = parseFloat((baseValue + Math.random() * 4).toFixed(1));
      periodValue = parseFloat((baseValue * 24 + Math.random() * 40).toFixed(1)); // 24 days so far
      avgDaily = parseFloat((periodValue / 24).toFixed(1));
      break;

    case 'lastMonth':
      todayValue = parseFloat((baseValue + Math.random() * 4).toFixed(1));
      periodValue = parseFloat((baseValue * 31 + Math.random() * 50).toFixed(1)); // Assuming 31 days
      avgDaily = parseFloat((periodValue / 31).toFixed(1));
      break;

    case 'last6months':
      todayValue = parseFloat((baseValue + Math.random() * 4).toFixed(1));
      periodValue = parseFloat((baseValue * 180 + Math.random() * 200).toFixed(1));
      avgDaily = parseFloat((periodValue / 180).toFixed(1));
      break;

    case 'thisYear':
      todayValue = parseFloat((baseValue + Math.random() * 4).toFixed(1));
      periodValue = parseFloat((baseValue * 55 + Math.random() * 100).toFixed(1)); // ~55 days in Jan+Feb
      avgDaily = parseFloat((periodValue / 55).toFixed(1));
      break;

    default:
      todayValue = baseValue;
      periodValue = baseValue * 30;
      avgDaily = baseValue;
  }

  // Calculate estimated bill based on period value
  let estimatedBill: number;
  if (serviceType === 'electricity') {
    // Electricity tariff calculation (simplified)
    estimatedBill = calculateElectricityBill(periodValue);
  } else {
    // Gas tariff calculation (simplified)
    estimatedBill = calculateGasBill(periodValue);
  }

  return {
    todayValue,
    periodValue,
    avgDaily,
    estimatedBill,
  };
}

function calculateElectricityBill(kWh: number): number {
  let total = 0;
  let remaining = kWh;

  // Tranche 1: 0-125 kWh @ 1.779 DA/kWh
  if (remaining > 0) {
    const consumed = Math.min(remaining, 125);
    total += consumed * 1.779;
    remaining -= consumed;
  }

  // Tranche 2: 126-250 kWh @ 4.179 DA/kWh
  if (remaining > 0) {
    const consumed = Math.min(remaining, 125);
    total += consumed * 4.179;
    remaining -= consumed;
  }

  // Tranche 3: 251-1000 kWh @ 5.493 DA/kWh
  if (remaining > 0) {
    const consumed = Math.min(remaining, 750);
    total += consumed * 5.493;
    remaining -= consumed;
  }

  // Tranche 4: 1000+ kWh @ 6.385 DA/kWh
  if (remaining > 0) {
    total += remaining * 6.385;
  }

  return parseFloat(total.toFixed(2));
}

function calculateGasBill(m3: number): number {
  let total = 0;
  let remaining = m3;

  // Simplified gas tariff structure
  // Tranche 1: 0-100 m³ @ 2.25 DA/m³
  if (remaining > 0) {
    const consumed = Math.min(remaining, 100);
    total += consumed * 2.25;
    remaining -= consumed;
  }

  // Tranche 2: 101-300 m³ @ 3.15 DA/m³
  if (remaining > 0) {
    const consumed = Math.min(remaining, 200);
    total += consumed * 3.15;
    remaining -= consumed;
  }

  // Tranche 3: 300+ m³ @ 4.75 DA/m³
  if (remaining > 0) {
    total += remaining * 4.75;
  }

  return parseFloat(total.toFixed(2));
}
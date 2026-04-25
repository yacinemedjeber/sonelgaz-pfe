import { ServiceType } from '../contexts/ServiceContext';

export interface TierData {
  id: number;
  range: string;
  value: number;
  pricePerUnit: number;
  subtotal: number;
  color: string;
}

export interface TariffConfig {
  tiers: TierData[];
  fixedFee?: number;
  taxRate?: number;
  unit?: string;
}

// Helper to parse '0 - 100 kWh' or '100 - 0' or '200+' into a numeric limit
function parseLimit(rangeStr: string): number {
  const clean = rangeStr.replace(/[^\d+.-]/g, ''); // keep numbers, dots, plus
  if (clean.includes('+')) return Infinity;
  
  const matches = rangeStr.match(/(\d+)\s*-\s*(\d+)|(\d+)\+/);
  if (!matches) return Infinity;
  
  if (matches[2]) return parseInt(matches[2], 10); // upper bound of "0 - 100"
  if (matches[3]) return Infinity; // "301+"
  return Infinity;
}

const TIER_COLORS = ['#2E7D32', '#F9A825', '#FF6B35', '#D32F2F', '#7B1FA2', '#C2185B'];

/**
 * Core calculation logic for Algerian-style tiered billing
 */
export function calculateBillBreakdown(
  totalValue: number,
  rawTiers: any[],
  fixedFee: number = 0,
  taxRate: number = 0
): TariffConfig {
  let remaining = totalValue;
  let lowerBound = 0;
  
  const processedTiers: TierData[] = rawTiers.map((tier, index) => {
    const limit = parseLimit(tier.range || tier.rangeHeader || '');
    const tierCapacity = limit - lowerBound;
    
    let consumptionInTier = 0;
    if (remaining > 0) {
      consumptionInTier = tierCapacity === Infinity ? remaining : Math.min(remaining, tierCapacity);
      remaining -= consumptionInTier;
    }
    
    const price = Number(tier.price || tier.pricePerUnit || 0);
    const subtotal = consumptionInTier * price;
    
    const result = {
      id: index,
      range: tier.range || tier.rangeHeader || '',
      value: Number(consumptionInTier.toFixed(2)),
      pricePerUnit: price,
      subtotal: Number(subtotal.toFixed(2)),
      color: TIER_COLORS[index % TIER_COLORS.length],
    };
    
    lowerBound = limit;
    return result;
  });

  return {
    tiers: processedTiers,
    fixedFee,
    taxRate
  };
}

// Default hardcoded tiers for fallback if DB fails (Official Sonelgaz Rates)
const defaultElectraTiers = [
  { range: '0 - 125 kWh', price: 1.7787 },
  { range: '126 - 250 kWh', price: 4.1789 },
  { range: '251 - 1000 kWh', price: 4.8149 },
  { range: '1001+ kWh', price: 5.4796 },
];

const defaultGasTiers = [
  { range: '0 - 1125 Th', price: 0.1682 },
  { range: '1126 - 2500 Th', price: 0.3245 },
  { range: '2501 - 7500 Th', price: 0.4025 },
  { range: '7501+ Th', price: 0.4599 },
];

export function getTariffData(
  serviceType: ServiceType,
  unit: string,
  dbTiers?: any[],
  totalValue: number = 487.2 // Default for display if not specified
): TariffConfig {
  const tiersToUse = dbTiers || (serviceType === 'electricity' ? defaultElectraTiers : defaultGasTiers);
  const fixedFee = serviceType === 'electricity' ? 135 : 90;
  const taxRate = 0.19;

  const breakdown = calculateBillBreakdown(totalValue, tiersToUse, fixedFee, taxRate);
  
  return {
    ...breakdown,
    unit
  };
}

export function calculateTotal(tiers: TierData[]): number {
  return tiers.reduce((sum, tier) => sum + tier.subtotal, 0);
}

export function calculateTotalConsumption(tiers: TierData[]): number {
  return tiers.reduce((sum, tier) => sum + tier.value, 0);
}

export function getAdminTariffList(serviceType: ServiceType, unit: string, isRTL: boolean) {
  const config = getTariffData(serviceType, unit);
  return config.tiers.map(t => ({
    id: t.id.toString(),
    name: isRTL ? `الشريحة ${t.id + 1}` : `Tranche ${t.id + 1}`,
    range: t.range,
    price: t.pricePerUnit
  }));
}
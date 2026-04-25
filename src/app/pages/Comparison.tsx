import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ArrowRight, TrendingUp, TrendingDown, Lightbulb, Zap, Flame } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useService } from '../contexts/ServiceContext';
import { useAuth } from '../contexts/AuthContext';
import { fetchConsumptions } from '../lib/api';
import { getTariffData, calculateTotal } from '../lib/tariffs';
import { format, parseISO } from 'date-fns';
import { ar, fr } from 'date-fns/locale';
import { useMeters } from '../contexts/MeterContext';

export function Comparison() {
  const { t, isRTL } = useLanguage();
  const { serviceType, getUnit, getUnitAr } = useService();
  const { user } = useAuth();
  const { meters, activeMeter } = useMeters();
  const isVerified = activeMeter?.isVerified || (user?.identity_status === 'verified' && activeMeter);
  
  const [realConsumptions, setRealConsumptions] = useState<any[]>([]);
  const [dbTariffs, setDbTariffs] = useState<any[]>([]);
  const [monthA, setMonthA] = useState('');
  const [monthB, setMonthB] = useState('');
  const [hasCompared, setHasCompared] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const unit = getUnit();
  const unitAr = getUnitAr();
  const displayUnit = isRTL ? unitAr : unit;
  const cn = (...classes: any[]) => classes.filter(Boolean).join(' ');

  // 1. Fetch Data
  useEffect(() => {
    const loadData = async () => {
        setIsLoading(true);
        try {
            if (activeMeter?.meterNumber) {
                const res = await fetchConsumptions(activeMeter.meterNumber);
                if (res.success) setRealConsumptions(res.consumptions);
            } else {
                setRealConsumptions([]);
            }
            const tRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`);
            const tData = await tRes.json();
            if (tData.success) setDbTariffs(tData.tariffs);
        } catch (e) {
            console.error("Failed to load comparison data", e);
        } finally {
            setIsLoading(false);
        }
    };
    loadData();
  }, [activeMeter]);

  // 2. Aggregate by Month
  const months = useMemo(() => {
    if (!isVerified) return [];
    const filtered = realConsumptions.filter(r => r.serviceType === serviceType);
    if (filtered.length === 0) return [];

    const monthlyMap: Record<string, number> = {};
    filtered.forEach(r => {
        const key = r.date.substring(0, 7); // YYYY-MM
        monthlyMap[key] = (monthlyMap[key] || 0) + Number(r.value);
    });

    const tariffRow = dbTariffs.find(t => t.service_type === serviceType);
    const tiers = tariffRow?.tiers_json ? JSON.parse(tariffRow.tiers_json) : null;
    const locale = isRTL ? ar : fr;

    const data = Object.entries(monthlyMap)
        .sort((a, b) => b[0].localeCompare(a[0])) // Descending order
        .map(([key, consumption]) => {
            // Calculate Bill
            const config = getTariffData(serviceType, unit, tiers, consumption);
            const subtotal = calculateTotal(config.tiers) + (config.fixedFee || 0);
            const totalWithTax = subtotal + (subtotal * (config.taxRate || 0));

            return {
                value: key,
                label: format(parseISO(`${key}-01`), 'MMMM yyyy', { locale }),
                consumption: Number(consumption.toFixed(1)),
                bill: Number(totalWithTax.toFixed(1))
            };
        });

    // Set default selections if not set
    if (data.length >= 2 && !monthA && !monthB) {
        setMonthA(data[1].value);
        setMonthB(data[0].value);
    } else if (data.length === 1 && !monthA) {
        setMonthA(data[0].value);
        setMonthB(data[0].value);
    }

    return data;
  }, [realConsumptions, dbTariffs, serviceType, isRTL, unit, isVerified]);

  const handleCompare = () => {
    setHasCompared(true);
  };

  const selectedMonthA = months.find((m) => m.value === monthA);
  const selectedMonthB = months.find((m) => m.value === monthB);

  const deltaConsumption = selectedMonthB && selectedMonthA ? selectedMonthB.consumption - selectedMonthA.consumption : 0;
  const deltaPercent = selectedMonthA && selectedMonthA.consumption > 0 ? ((deltaConsumption / selectedMonthA.consumption) * 100) : 0;
  const deltaBill = selectedMonthB && selectedMonthA ? selectedMonthB.bill - selectedMonthA.bill : 0;

  const chartData = [
    {
      id: 'month-a',
      name: selectedMonthA?.label || '',
      value: selectedMonthA?.consumption || 0,
    },
    {
      id: 'month-b',
      name: selectedMonthB?.label || '',
      value: selectedMonthB?.consumption || 0,
    },
  ];

  const insights = useMemo(() => {
    if (!selectedMonthA || !selectedMonthB) return [];
    
    const results: Array<{id: number, title: string, description: string}> = [];
    const delta = selectedMonthB.consumption - selectedMonthA.consumption;
    const isIncrease = delta > 0;
    const absDeltaPercent = Math.abs(deltaPercent);
    
    const monthIndexB = parseInt(monthB.split('-')[1]);
    const monthIndexA = parseInt(monthA.split('-')[1]);
    
    // Seasonal Analysis
    const isSummerB = [6, 7, 8, 9].includes(monthIndexB);
    const isWinterB = [12, 1, 2, 3].includes(monthIndexB);
    const isSummerA = [6, 7, 8, 9].includes(monthIndexA);
    const isWinterA = [12, 1, 2, 3].includes(monthIndexA);

    if (isIncrease) {
        if (isSummerB && !isSummerA) {
            results.push({
                id: 1,
                title: isRTL ? 'بداية فصل الصيف' : 'Début de l\'été',
                description: isRTL 
                    ? 'الارتفاع الملحوظ قد يعود إلى بداية استخدام أجهزة التبريد والمكيفات.'
                    : 'La hausse peut être due au démarrage des climatiseurs.'
            });
        } else if (isWinterB && !isWinterA) {
            results.push({
                id: 2,
                title: isRTL ? 'فصل الشتاء والتدفئة' : 'Saison d\'hiver et chauffage',
                description: isRTL 
                    ? 'زيادة الاستهلاك غالباً ما ترتبط باستخدام أجهزة التدفئة الكهربائية.'
                    : 'L\'augmentation est liée à l\'utilisation du chauffage électrique.'
            });
        } else if (absDeltaPercent > 20) {
            results.push({
                id: 3,
                title: isRTL ? 'تغير كبير في نمط الاستهلاك' : 'Changement majeur de consommation',
                description: isRTL 
                    ? 'هناك زيادة كبيرة، قد تكون بسبب إضافة أجهزة جديدة أو تغير في عدد أفراد المنزل.'
                    : 'Hausse importante, possiblement due à de nouveaux appareils.'
            });
        } else {
            results.push({
                id: 4,
                title: isRTL ? 'زيادة طفيفة' : 'Légère augmentation',
                description: isRTL 
                    ? 'تقلبات عادية في الاستهلاك اليومي أو ساعات العمل من المنزل.'
                    : 'Variations normales de la consommation quotidienne.'
            });
        }
    } else if (delta < 0) {
        results.push({
            id: 5,
            title: isRTL ? 'تحسن في الاستهلاك' : 'Amélioration de la consommation',
            description: isRTL 
                ? 'أحسنتم! استهلاككم انخفض مقارنة بالشهر المختار، استمروا في ترشيد الاستهلاك.'
                : 'Bravo ! Votre consommation a baissé par rapport au mois choisi.'
        });
        if (isSummerA && !isSummerB) {
            results.push({
                id: 6,
                title: isRTL ? 'نهاية ذروة الصيف' : 'Fin de la période estivale',
                description: isRTL 
                    ? 'الانخفاض يعود غالباً للتوقف عن استخدام المكيفات.'
                    : 'La baisse est probablement due à l\'arrêt de la climatisation.'
            });
        }
    } else {
        results.push({
            id: 7,
            title: isRTL ? 'استهلاك مستقر' : 'Consommation stable',
            description: isRTL 
                ? 'استهلاككم متطابق تماماً بين الفترتين المختارتين.'
                : 'Votre consommation est identique entre les deux périodes.'
        });
    }

    return results;
  }, [monthA, monthB, selectedMonthA, selectedMonthB, deltaPercent, isRTL]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">
          {t('comparison')}
        </h1>
        <p className="text-sm text-[#6B7280]">
          {isRTL
            ? 'قارن استهلاك الكهرباء بين شهرين'
            : 'Comparez votre consommation entre deux mois'}
        </p>
      </div>

      {/* Selection Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        {isLoading ? (
            <div className="flex items-center justify-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E88E5]"></div>
            </div>
        ) : months.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
                {isRTL ? 'لا توجد بيانات كافية للمقارنة' : 'Pas assez de données pour comparer'}
            </div>
        ) : (
            <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                {/* Month A */}
                <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-2">
                    {t('selectMonthA')}
                    </label>
                    <div className="relative">
                        <select
                        value={monthA}
                        onChange={(e) => setMonthA(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1E88E5] appearance-none"
                        >
                        {months.map((month) => (
                            <option key={month.value} value={month.value}>
                            {month.label}
                            </option>
                        ))}
                        </select>
                    </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center">
                    <ArrowRight className={cn("w-6 h-6 text-[#6B7280]", isRTL && "rotate-180")} />
                </div>

                {/* Month B */}
                <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-2">
                    {t('selectMonthB')}
                    </label>
                    <div className="relative">
                        <select
                        value={monthB}
                        onChange={(e) => setMonthB(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1E88E5] appearance-none"
                        >
                        {months.map((month) => (
                            <option key={month.value} value={month.value}>
                            {month.label}
                            </option>
                        ))}
                        </select>
                    </div>
                </div>
                </div>

                <button
                    onClick={handleCompare}
                    disabled={!monthA || !monthB}
                    className="w-full mt-6 bg-[#1E88E5] text-white py-3 rounded-lg font-semibold hover:bg-[#1565C0] transition-colors disabled:opacity-50"
                >
                    {t('compare')}
                </button>
            </>
        )}
      </div>

      {hasCompared && (
        <>
          {/* Result Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Delta kWh */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-[#6B7280]">
                  {isRTL ? 'الفرق في الاستهلاك' : 'Différence consommation'}
                </h3>
                {deltaConsumption > 0 ? (
                  <TrendingUp className="w-5 h-5 text-[#D32F2F]" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-[#2E7D32]" />
                )}
              </div>
              <p className="text-2xl font-bold text-[#1F2937] mb-1">
                {Math.abs(deltaConsumption).toFixed(1)} {t('kWh')}
              </p>
              <p className={`text-sm ${deltaConsumption > 0 ? 'text-[#D32F2F]' : 'text-[#2E7D32]'}`}>
                {deltaConsumption > 0 ? '+' : ''}{deltaConsumption.toFixed(1)} {t('kWh')}
              </p>
            </div>

            {/* Delta Percentage */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-[#6B7280]">
                  {isRTL ? 'النسبة المئوية' : 'Pourcentage'}
                </h3>
                {deltaPercent > 0 ? (
                  <TrendingUp className="w-5 h-5 text-[#D32F2F]" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-[#2E7D32]" />
                )}
              </div>
              <p className="text-2xl font-bold text-[#1F2937] mb-1">
                {Math.abs(deltaPercent).toFixed(1)}%
              </p>
              <p className={`text-sm ${deltaPercent > 0 ? 'text-[#D32F2F]' : 'text-[#2E7D32]'}`}>
                {deltaPercent > 0 ? '+' : ''}{deltaPercent.toFixed(1)}%
              </p>
            </div>

            {/* Delta Bill */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-[#6B7280]">
                  {isRTL ? 'الفرق في الفاتورة' : 'Différence facture'}
                </h3>
                {deltaBill > 0 ? (
                  <TrendingUp className="w-5 h-5 text-[#D32F2F]" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-[#2E7D32]" />
                )}
              </div>
              <p className="text-2xl font-bold text-[#1F2937] mb-1">
                {Math.abs(deltaBill).toLocaleString()} {t('DA')}
              </p>
              <p className={`text-sm ${deltaBill > 0 ? 'text-[#D32F2F]' : 'text-[#2E7D32]'}`}>
                {deltaBill > 0 ? '+' : ''}{deltaBill.toLocaleString()} {t('DA')}
              </p>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-[#1F2937] mb-6">
              {isRTL ? 'مقارنة الاستهلاك' : 'Comparaison de consommation'}
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} key={`comparison-chart-${serviceType}-${monthA}-${monthB}`}>
                <CartesianGrid key={`comparison-grid-${serviceType}`} strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis
                  key={`comparison-xaxis-${serviceType}`}
                  dataKey="id"
                  tick={{ fill: '#4B5563', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickFormatter={(value, index) => chartData[index]?.name || value}
                />
                <YAxis
                  key={`comparison-yaxis-${serviceType}`}
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                />
                <Tooltip
                  key={`comparison-tooltip-${serviceType}`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '8px',
                  }}
                  labelFormatter={(value, payload) => {
                    if (payload && payload[0]) {
                      return payload[0].payload.name;
                    }
                    return value;
                  }}
                />
                <Bar 
                  key={`bar-${serviceType}-comparison`}
                  dataKey="value" 
                  name={unit} 
                  fill="#1E88E5" 
                  radius={[8, 8, 0, 0]} 
                  isAnimationActive={false} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Insights */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-[#1F2937] mb-4">
              {t('possibleCauses')}
            </h2>
            <div className="space-y-3">
              {insights.map((insight) => (
                <div
                  key={insight.id}
                  className="flex gap-3 p-4 bg-blue-50 rounded-lg border border-blue-100"
                >
                  <Lightbulb className="w-5 h-5 text-[#1E88E5] flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-[#1F2937] mb-1">
                      {insight.title}
                    </h4>
                    <p className="text-sm text-[#6B7280]">{insight.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
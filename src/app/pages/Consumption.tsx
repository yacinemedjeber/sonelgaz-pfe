import React, { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Calendar, Download, TrendingUp, TrendingDown, FileText, Zap, Flame, Minus } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useService } from '../contexts/ServiceContext';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useDateRange, DateRangePreset } from '../contexts/DateRangeContext';
import { fetchConsumptions } from '../lib/api';
import { aggregateConsumptions } from '../lib/consumptionAggregation';
import { ChevronDown, Check } from 'lucide-react';
import { useMeters } from '../contexts/MeterContext';

export function Consumption() {
  const { t, isRTL } = useLanguage();
  const { serviceType, getUnit, getUnitAr } = useService();
  const { user } = useAuth();
  const { meters, activeMeter } = useMeters();
  const isVerified = activeMeter?.isVerified || (user?.identity_status === 'verified' && activeMeter);
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly'>('daily');
  const [realConsumptions, setRealConsumptions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { dateRange, setDateRange, getDateRangeLabel, getDateRangeDates } = useDateRange();
  const [showDateDropdown, setShowDateDropdown] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDateDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      if (!activeMeter?.meterNumber) {
        setIsLoading(false);
        setRealConsumptions([]);
        return;
      }
      setIsLoading(true);
      try {
        const res = await fetchConsumptions(activeMeter.meterNumber);
        if (res.success) {
          setRealConsumptions(res.consumptions);
        }
      } catch (e) { console.error(e); }
      finally { setIsLoading(false); }
    };
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, [activeMeter]);

  const stats = useMemo(() => {
    if (!isVerified) return { today: 0, periodTotal: 0, currentYearTotal: 0, daily: [], monthly: [], insights: null };
    const { startDate, endDate } = getDateRangeDates();
    return aggregateConsumptions(realConsumptions, serviceType, isRTL, startDate, endDate);
  }, [realConsumptions, serviceType, isRTL, dateRange, isVerified]);

  const dateRangeOptions: { value: DateRangePreset; labelAr: string; labelFr: string }[] = [
    { value: 'last7days', labelAr: 'آخر 7 أيام', labelFr: 'Derniers 7 jours' },
    { value: 'last30days', labelAr: 'آخر 30 يومًا', labelFr: 'Derniers 30 jours' },
    { value: 'last90days', labelAr: 'آخر 90 يومًا', labelFr: 'Derniers 90 jours' },
    { value: 'thisMonth', labelAr: 'هذا الشهر', labelFr: 'Ce mois' },
    { value: 'lastMonth', labelAr: 'الشهر الماضي', labelFr: 'Mois dernier' },
    { value: 'last6months', labelAr: 'آخر 6 أشهر', labelFr: 'Derniers 6 mois' },
    { value: 'thisYear', labelAr: 'هذا العام', labelFr: 'Cette année' },
  ];

  const dailyData = stats.daily;
  const monthlyData = stats.monthly.map(m => ({ ...m, bill: m.value * 5 })); 
  const hasData = isVerified; // Always show UI if verified, even if 0 data

  const unit = getUnit();
  const unitAr = getUnitAr();
  const ServiceIcon = serviceType === 'electricity' ? Zap : Flame;
  const serviceName = serviceType === 'electricity' ? t('electricity') : t('gas');

  const historyData = useMemo(() => {
    if (!isVerified) return [];
    const filtered = realConsumptions
      .filter(c => c.serviceType === serviceType)
      .sort((a, b) => b.date.localeCompare(a.date));
    
    return filtered.map(c => ({
      id: c.id,
      date: c.date,
      value: c.value,
      trend: '+0.0%', 
      status: 'valid' as const
    }));
  }, [realConsumptions, serviceType, isVerified]);

  const handleExport = () => {
    if (realConsumptions.length === 0) return;
    
    const headers = isRTL ? ['التاريخ', 'القيمة', 'الوحدة'] : ['Date', 'Value', 'Unit'];
    const rows = realConsumptions
      .filter(c => c.serviceType === serviceType)
      .map(c => [c.date, c.value, isRTL ? unitAr : unit]);
    
    const csvContent = [
      "\ufeff" + headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `sonelgaz_${serviceType}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  if (!hasData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">
            {t('consumption')}
          </h1>
          <p className="text-sm text-[#4B5563]">
            {isRTL
              ? 'تفاصيل استهلاك الكهرباء'
              : 'Détails de votre consommation'}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <EmptyState
            icon={FileText}
            title={t('noDataAvailable')}
            description={
              isRTL
                ? 'لا توجد بيانات استهلاك متاحة حاليًا.'
                : 'Aucune donnée de consommation disponible.'
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={cn(
        "flex items-center justify-between",
        isRTL && "flex-row-reverse"
      )}>
        <div className={isRTL ? "text-right" : ""}>
          <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">
            {t('consumption')}
          </h1>
          <p className="text-sm text-[#4B5563]">
            {isRTL
              ? 'تفاصيل استهلاك الكهرباء'
              : 'Détails de votre consommation'}
          </p>
        </div>
        <button 
          onClick={handleExport}
          className={cn(
            "flex items-center gap-2 px-4 py-2 bg-[#1E88E5] text-white rounded-lg hover:bg-[#1565C0] transition-all duration-200 active:scale-[0.98]",
            isRTL && "flex-row-reverse"
          )}
        >
          <Download className="w-4 h-4" />
          <span>{t('export')}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-200">
        <div className={cn(
          "flex gap-2 mb-6 border-b border-gray-100",
          isRTL && "flex-row-reverse"
        )}>
          <button
            onClick={() => setActiveTab('daily')}
            className={cn(
              "px-4 py-2 font-medium transition-all duration-200 relative",
              activeTab === 'daily'
                ? 'text-[#1E88E5]'
                : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            {t('daily')}
            {activeTab === 'daily' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#1E88E5]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
            className={cn(
              "px-4 py-2 font-medium transition-all duration-200 relative",
              activeTab === 'monthly'
                ? 'text-[#1E88E5]'
                : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            {t('monthly')}
            {activeTab === 'monthly' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#1E88E5]"></div>
            )}
          </button>
        </div>

        {/* Daily Tab */}
        {activeTab === 'daily' && (
          <div className="space-y-6">
            {/* Date Filter */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setShowDateDropdown(!showDateDropdown)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-all duration-200",
                  isRTL && "flex-row-reverse"
                )}
              >
                <Calendar className="w-4 h-4 text-[#4B5563]" />
                <span className="text-sm font-medium text-[#1F2937]">
                  {getDateRangeLabel(isRTL)}
                </span>
                <ChevronDown className={cn("w-4 h-4 text-[#4B5563] transition-transform", showDateDropdown && "rotate-180")} />
              </button>

              {showDateDropdown && (
                <div className={cn(
                  "absolute top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50",
                  isRTL ? "right-0" : "left-0"
                )}>
                  {dateRangeOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setDateRange(option.value);
                        setShowDateDropdown(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors duration-150",
                        isRTL ? "flex-row-reverse text-right" : "text-left",
                        dateRange === option.value && "bg-blue-50"
                      )}
                    >
                      <div className="w-4 h-4 flex items-center justify-center">
                        {dateRange === option.value && (
                          <Check className="w-4 h-4 text-[#1E88E5]" />
                        )}
                      </div>
                      <span className={cn(
                        "text-sm flex-1",
                        dateRange === option.value ? "text-[#1E88E5] font-medium" : "text-[#1F2937]"
                      )}>
                        {isRTL ? option.labelAr : option.labelFr}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Chart */}
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyData} key={`daily-chart-${serviceType}`}>
                <CartesianGrid key={`daily-grid-${serviceType}`} strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  key={`daily-xaxis-${serviceType}`}
                  dataKey="id"
                  tick={{ fill: '#4B5563', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickFormatter={(value, index) => dailyData[index]?.date || value}
                />
                <YAxis
                  key={`daily-yaxis-${serviceType}`}
                  tick={{ fill: '#4B5563', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                />
                <Tooltip
                  key={`daily-tooltip-${serviceType}`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
                    padding: '12px',
                  }}
                  labelStyle={{ color: '#1F2937', fontWeight: 600 }}
                  itemStyle={{ color: '#4B5563', fontSize: '14px', fontWeight: 500 }}
                  cursor={{ stroke: '#1E88E5', strokeWidth: 1, strokeDasharray: '5 5' }}
                  labelFormatter={(value, payload) => {
                    if (payload && payload[0]) {
                      return payload[0].payload.date;
                    }
                    return value;
                  }}
                />
                <Line
                  key={`line-${serviceType}-daily`}
                  type="monotone"
                  dataKey="value"
                  name={unit}
                  stroke="#1E88E5"
                  strokeWidth={3}
                  dot={{ fill: '#1E88E5', r: 4, strokeWidth: 2, stroke: '#FFFFFF' }}
                  activeDot={{ r: 6, strokeWidth: 2, stroke: '#FFFFFF' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>

            {/* Table */}
            <div className="overflow-hidden border border-gray-200 rounded-lg">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className={cn(
                      "px-4 py-3 text-xs font-bold text-[#1F2937] uppercase tracking-wider",
                      isRTL ? "text-right" : "text-left"
                    )}>
                      {t('date')}
                    </th>
                    <th className={cn(
                      "px-4 py-3 text-xs font-bold text-[#1F2937] uppercase tracking-wider",
                      isRTL ? "text-right" : "text-left"
                    )}>
                      {unit}
                    </th>
                    <th className={cn(
                      "px-4 py-3 text-xs font-bold text-[#1F2937] uppercase tracking-wider",
                      isRTL ? "text-right" : "text-left"
                    )}>
                      {t('trend')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {dailyData.map((day, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className={cn(
                        "px-4 py-3 text-sm text-[#1F2937]",
                        isRTL && "text-right"
                      )}>
                        {day.date}
                      </td>
                      <td className={cn(
                        "px-4 py-3 text-sm font-medium text-[#1F2937] tabular-nums",
                        isRTL && "text-right"
                      )}>
                        {day.value} {unit}
                      </td>
                      <td className={cn(
                        "px-4 py-3",
                        isRTL && "text-right"
                      )}>
                        <Badge
                          variant={day.trend === 'up' ? 'danger' : day.trend === 'down' ? 'success' : 'secondary'}
                        >
                          {day.trend === 'up' ? (
                            <div className={cn(
                              "flex items-center gap-1",
                              isRTL && "flex-row-reverse"
                            )}>
                              <TrendingUp className="w-3 h-3" />
                              {isRTL ? 'ارتفاع' : 'Hausse'}
                            </div>
                          ) : day.trend === 'down' ? (
                            <div className={cn(
                              "flex items-center gap-1",
                              isRTL && "flex-row-reverse"
                            )}>
                              <TrendingDown className="w-3 h-3" />
                              {isRTL ? 'انخفاض' : 'Baisse'}
                            </div>
                          ) : (
                            <div className={cn(
                              "flex items-center gap-1",
                              isRTL && "flex-row-reverse"
                            )}>
                              <Minus className="w-3 h-3" />
                              {isRTL ? 'مستقر' : 'Stable'}
                            </div>
                          )}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Monthly Tab */}
        {activeTab === 'monthly' && (
          <div className="space-y-6">
            {/* Year Selector */}
            <div className="flex items-center gap-3">
              <select className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1E88E5] focus:border-[#1E88E5] transition-all duration-200">
                <option>2026</option>
                <option>2025</option>
                <option>2024</option>
              </select>
            </div>

            {/* Chart */}
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData} key={`monthly-chart-${serviceType}`}>
                <CartesianGrid key={`monthly-grid-${serviceType}`} strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  key={`monthly-xaxis-${serviceType}`}
                  dataKey="id"
                  tick={{ fill: '#4B5563', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickFormatter={(value, index) => monthlyData[index]?.month || value}
                />
                <YAxis
                  key={`monthly-yaxis-${serviceType}`}
                  tick={{ fill: '#4B5563', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                />
                <Tooltip
                  key={`monthly-tooltip-${serviceType}`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
                    padding: '12px',
                  }}
                  labelStyle={{ color: '#1F2937', fontWeight: 600 }}
                  itemStyle={{ color: '#4B5563', fontSize: '14px', fontWeight: 500 }}
                  cursor={{ fill: 'rgba(30, 136, 229, 0.1)' }}
                  labelFormatter={(value, payload) => {
                    if (payload && payload[0]) {
                      return payload[0].payload.month;
                    }
                    return value;
                  }}
                />
                <Bar 
                  key={`bar-${serviceType}-monthly`}
                  dataKey="value" 
                  name={unit} 
                  fill="#1E88E5" 
                  radius={[8, 8, 0, 0]} 
                  isAnimationActive={false} 
                />
              </BarChart>
            </ResponsiveContainer>

            {/* Table */}
            <div className="overflow-hidden border border-gray-200 rounded-lg">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className={cn(
                      "px-4 py-3 text-xs font-bold text-[#1F2937] uppercase tracking-wider",
                      isRTL ? "text-right" : "text-left"
                    )}>
                      {t('month')}
                    </th>
                    <th className={cn(
                      "px-4 py-3 text-xs font-bold text-[#1F2937] uppercase tracking-wider",
                      isRTL ? "text-right" : "text-left"
                    )}>
                      {unit}
                    </th>
                    <th className={cn(
                      "px-4 py-3 text-xs font-bold text-[#1F2937] uppercase tracking-wider",
                      isRTL ? "text-right" : "text-left"
                    )}>
                      {t('estimatedBill')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {monthlyData.map((month, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className={cn(
                        "px-4 py-3 text-sm text-[#1F2937]",
                        isRTL && "text-right"
                      )}>
                        {month.month}
                      </td>
                      <td className={cn(
                        "px-4 py-3 text-sm font-medium text-[#1F2937] tabular-nums",
                        isRTL && "text-right"
                      )}>
                        {month.value} {unit}
                      </td>
                      <td className={cn(
                        "px-4 py-3 text-sm text-[#1F2937] tabular-nums",
                        isRTL && "text-right"
                      )}>
                        {month.bill.toLocaleString()} {t('DA')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
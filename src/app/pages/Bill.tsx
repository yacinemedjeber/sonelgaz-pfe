import React, { useState, useEffect, useMemo } from 'react';
import { FileText, Download, Save, ChevronDown, ChevronUp, Zap, Flame } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useService } from '../contexts/ServiceContext';
import { cn } from '../lib/utils';
import { getTariffData, calculateTotal, calculateTotalConsumption } from '../lib/tariffs';
import { useAuth } from '../contexts/AuthContext';
import { fetchConsumptions } from '../lib/api';
import { format, parseISO, addMonths, startOfMonth, addDays } from 'date-fns';
import { ar, fr } from 'date-fns/locale';
import { useMeters } from '../contexts/MeterContext';

export function Bill() {
  const { t, isRTL } = useLanguage();
  const { serviceType, getUnit, getUnitAr } = useService();
  const { user } = useAuth();
  const { meters, activeMeter } = useMeters();
  const isVerified = activeMeter?.isVerified || (user?.identity_status === 'verified' && activeMeter);
  const [realConsumptions, setRealConsumptions] = useState<any[]>([]);
  const [dbTariffs, setDbTariffs] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [expandedTier, setExpandedTier] = useState<number | null>(0);

  useEffect(() => {
    const loadData = async () => {
      if (!activeMeter?.meterNumber) {
        setRealConsumptions([]);
        return;
      }
      try {
        const res = await fetchConsumptions(activeMeter.meterNumber);
        if (res.success) setRealConsumptions(res.consumptions);

        const tariffsRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`);
        const tariffsData = await tariffsRes.json();
        if (tariffsData.success) setDbTariffs(tariffsData.tariffs);
      } catch (e) { console.error(e); }
    };
    loadData();
  }, [activeMeter]);

  const months = useMemo(() => {
    const filtered = realConsumptions.filter(c => c.serviceType === serviceType);
    const uniqueMonths = new Set(filtered.map(c => c.date.substring(0, 7)));
    
    // Always include current month for verified users
    if (isVerified) {
        uniqueMonths.add(format(new Date(), 'yyyy-MM'));
    }

    const sorted = Array.from(uniqueMonths).sort((a, b) => b.localeCompare(a));
    
    if (sorted.length > 0 && !selectedMonth) {
        setSelectedMonth(sorted[0]);
    }

    return sorted.map(m => ({
      value: m,
      label: format(parseISO(`${m}-01`), 'MMMM yyyy', { locale: isRTL ? ar : fr })
    }));
  }, [realConsumptions, serviceType, isRTL, selectedMonth, isVerified]);

  const unit = getUnit();
  const unitAr = getUnitAr();

  const isCurrentMonth = useMemo(() => {
    const now = new Date();
    const currentMonthStr = format(now, 'yyyy-MM');
    return selectedMonth === currentMonthStr;
  }, [selectedMonth]);

  const consumptionInfo = useMemo(() => {
    if (!selectedMonth || !isVerified) return { consumedSoFar: 0, projectedTotal: 0, scaleFactor: 1 };
    
    const filtered = realConsumptions.filter(c => c.serviceType === serviceType && c.date.startsWith(selectedMonth));
    const consumedSoFar = filtered.reduce((acc, curr) => acc + Number(curr.value || 0), 0);
    
    if (isCurrentMonth) {
        const now = new Date();
        const daysElapsed = now.getDate();
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        const scaleFactor = lastDay / Math.max(1, daysElapsed);
        return {
            consumedSoFar,
            projectedTotal: consumedSoFar * scaleFactor,
            scaleFactor
        };
    }
    
    return { consumedSoFar, projectedTotal: consumedSoFar, scaleFactor: 1 };
  }, [realConsumptions, serviceType, selectedMonth, isCurrentMonth, isVerified]);

  const tariffConfig = useMemo(() => {
    if (!isVerified) return { tiers: [], fixedFee: 0, taxRate: 0 };
    const tariffRow = dbTariffs.find(t => t.service_type === serviceType);
    const tiers = tariffRow?.tiers_json ? JSON.parse(tariffRow.tiers_json) : null;
    return getTariffData(serviceType, unit, tiers, consumptionInfo.projectedTotal);
  }, [dbTariffs, serviceType, unit, consumptionInfo.projectedTotal, isVerified]);

  const { tiers, fixedFee, taxRate } = tariffConfig;

  const totalValue = calculateTotalConsumption(tiers);
  const subtotal = calculateTotal(tiers);
  const fixedFeeAmount = fixedFee || 0;
  const taxAmount = (subtotal + fixedFeeAmount) * (taxRate || 0);
  const totalBill = subtotal + fixedFeeAmount + taxAmount;

  const handleDownloadPDF = () => {
    window.print();
  };

  const handleSaveEstimate = () => {
    alert(isRTL ? 'تم حفظ التقدير بنجاح!' : 'Estimation sauvegardée avec succès!');
  };

  // Generate realistic invoice number based on selected month and user ID
  const invoiceNumber = useMemo(() => {
    if (!selectedMonth || !user || !user.id) return '---';
    const monthCode = selectedMonth.replace('-', ''); // 2026-04 -> 202604
    // Convert id to string in case it's a number from the backend
    const userSuffix = String(user.id).slice(-4).padStart(4, '0');
    return `${monthCode}-${userSuffix}`;
  }, [selectedMonth, user]);

  const billingDates = useMemo(() => {
    if (!selectedMonth) return { issue: '---', due: '---' };
    try {
        const date = parseISO(`${selectedMonth}-01`);
        // Bill for month X is usually issued at the beginning of month X+1
        const issueDate = addMonths(date, 1);
        const dueDate = addDays(issueDate, 14); // 15 days to pay
        
        return {
          issue: format(issueDate, 'dd/MM/yyyy'),
          due: format(dueDate, 'dd/MM/yyyy')
        };
    } catch (e) {
        return { issue: '---', due: '---' };
    }
  }, [selectedMonth]);

  const serviceBadgeColor = serviceType === 'electricity' ? 'bg-blue-100 text-[#1E88E5]' : 'bg-orange-100 text-[#F57C00]';
  const ServiceIcon = serviceType === 'electricity' ? Zap : Flame;
  const serviceName = serviceType === 'electricity' ? t('electricity') : t('gas');

  return (
    <div className="space-y-6">
      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #bill-content, #bill-content * {
            visibility: visible;
          }
          #bill-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-only {
            display: block !important;
          }
          .bg-white {
            background-color: white !important;
            border: 1px solid #eee !important;
          }
          .shadow-sm {
            box-shadow: none !important;
          }
        }
        .print-only {
          display: none;
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between no-print">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold text-[#1F2937]">
              {t('billEstimation')}
            </h1>
            <span className={cn('flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium', serviceBadgeColor)}>
              <ServiceIcon className="w-4 h-4" />
              {serviceName}
            </span>
          </div>
          <p className="text-sm text-[#6B7280]">
            {isRTL
              ? 'تفاصيل وتقدير الفاتورة الشهرية'
              : 'Détails et estimation de votre facture'}
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleSaveEstimate}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-[#1F2937] rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{t('saveEstimate')}</span>
          </button>
          <button 
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-4 py-2 bg-[#1E88E5] text-white rounded-lg hover:bg-[#1565C0] transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{t('downloadPDF')}</span>
          </button>
        </div>
      </div>

      <div id="bill-content" className="space-y-6">
        {/* Official Print Header */}
        <div className="print-only mb-8 pb-6 border-b-2 border-gray-200">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-[#1F2937]">سونلغاز (Sonelgaz)</h1>
              <p className="text-sm text-[#6B7280]">مديرية التوزيع - ولاية المدية</p>
              <p className="text-sm text-[#6B7280] mt-1">{isRTL ? 'فاتورة تقديرية للاستهلاك' : 'Facture d\'estimation de consommation'}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-lg">{serviceName}</p>
              <p className="text-sm text-[#6B7280]">{format(new Date(), 'dd/MM/yyyy')}</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-8">
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{isRTL ? 'معلومات الزبون' : 'CLIENT'}</p>
              <p className="font-semibold mt-1">{user?.name || '---'}</p>
              <p className="text-sm text-gray-600">{isRTL ? 'رقم العداد:' : 'N° Compteur:'} {activeMeter?.meterNumber || '---'}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{isRTL ? 'رقم الفاتورة' : 'N° FACTURE'}</p>
              <p className="font-semibold mt-1">{invoiceNumber}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Month Selector */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 no-print">
              <label className="block text-sm font-medium text-[#1F2937] mb-3">
                {t('monthSelector')}
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1E88E5]"
              >
                {months.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Tier Breakdown */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className={cn(
                "flex items-center justify-between mb-4",
                isRTL && "flex-row-reverse"
              )}>
                <h2 className="text-lg font-semibold text-[#1F2937]">
                  {t('tierBreakdown')}
                </h2>
                <div className={cn(
                  "flex items-center gap-2 text-sm",
                  isRTL && "flex-row-reverse"
                )}>
                  <span className="text-[#6B7280]">{t('tariff')}:</span>
                  <span className="font-semibold text-[#008AC9]">{t('tariff54M')}</span>
                  <div className="group relative">
                    <div className="w-4 h-4 rounded-full bg-[#008AC9] text-white flex items-center justify-center text-xs cursor-help">
                      ?
                    </div>
                    <div className={cn(
                      "absolute bottom-full mb-2 hidden group-hover:block bg-gray-900 text-white text-xs rounded-lg px-3 py-2 w-64 z-10",
                      isRTL ? "right-0" : "left-0"
                    )}>
                      {t('tariff54MTooltip')}
                      <div className={cn(
                        "absolute top-full w-0 h-0 border-4 border-transparent border-t-gray-900",
                        isRTL ? "right-2" : "left-2"
                      )}></div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="border border-gray-200 rounded-lg overflow-hidden"
                  >
                    <button
                      onClick={() =>
                        setExpandedTier(expandedTier === tier.id ? null : tier.id)
                      }
                      className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-1 h-12 rounded-full"
                          style={{ backgroundColor: tier.color }}
                        ></div>
                        <div className="text-start">
                          <h3 className="font-semibold text-[#1F2937]">
                            {isRTL ? `الشريحة ${tier.id + 1}` : `Tranche ${tier.id + 1}`}
                          </h3>
                          <p className="text-sm text-[#6B7280]">{tier.range}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-end">
                          <p className="text-lg font-bold text-[#1F2937]">
                            {tier.subtotal.toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {t('DA')}
                          </p>
                          <p className="text-sm text-[#6B7280]">
                            {tier.value} {isRTL ? unitAr : unit}
                          </p>
                        </div>
                        {expandedTier === tier.id ? (
                          <ChevronUp className="w-5 h-5 text-[#6B7280]" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-[#6B7280]" />
                        )}
                      </div>
                    </button>

                    {expandedTier === tier.id && (
                      <div className="px-4 pb-4 pt-2 bg-gray-50 border-t border-gray-200">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-[#6B7280] mb-1">
                              {t('tierRange')}
                            </p>
                            <p className="text-sm font-medium text-[#1F2937]">
                              {tier.range}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-[#6B7280] mb-1">
                              {isRTL ? 'الاستهلاك' : 'Consommation'}
                            </p>
                            <p className="text-sm font-medium text-[#1F2937]">
                              {tier.value} {isRTL ? unitAr : unit}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-[#6B7280] mb-1">
                              {t('pricePerUnit')}
                            </p>
                            <p className="text-sm font-medium text-[#1F2937]">
                              {tier.pricePerUnit.toLocaleString('fr-DZ', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} {t('DA')}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-[#6B7280] mb-1">
                              {t('subtotal')}
                            </p>
                            <p className="text-sm font-medium text-[#1F2937]">
                              {tier.subtotal.toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {t('DA')}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Additional Charges */}
              {(fixedFee || taxRate) && (
                <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
                  {fixedFee && (
                    <div className="flex justify-between text-sm">
                      <span className="text-[#6B7280]">{t('fixedFee')}</span>
                      <span className="font-medium text-[#1F2937]">
                        {fixedFeeAmount.toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {t('DA')}
                      </span>
                    </div>
                  )}
                  {taxRate && (
                    <div className="flex justify-between text-sm">
                      <span className="text-[#6B7280]">
                        {t('tax')} ({(taxRate * 100).toFixed(0)}%)
                      </span>
                      <span className="font-medium text-[#1F2937]">
                        {taxAmount.toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {t('DA')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Disclaimer */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 no-print">
              <p className="text-sm text-amber-800 text-center">
                ⚠️ {t('estimateDisclaimer')}
              </p>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="space-y-6">
            {/* Total Summary */}
            <div className="bg-gradient-to-br from-[#1E88E5] to-[#1565C0] rounded-xl shadow-sm p-6 text-white">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-white/20 rounded-lg">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold">
                    {isRTL ? 'ملخص الفاتورة' : 'Résumé'}
                  </h3>
                  <p className="text-sm text-blue-100">
                    {months.find((m) => m.value === selectedMonth)?.label}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="pb-4 border-b border-white/20">
                  <p className="text-sm text-blue-100 mb-1">
                    {isCurrentMonth ? (isRTL ? 'الاستهلاك الحالي' : 'Consommé à ce jour') : t('totalConsumption')}
                  </p>
                  <p className="text-2xl font-bold">
                    {consumptionInfo.consumedSoFar.toFixed(1)} {isRTL ? unitAr : unit}
                  </p>
                  {isCurrentMonth && (
                    <div className="mt-2 text-xs text-blue-100 opacity-80">
                      {isRTL ? 'متوقع لنهاية الشهر:' : 'Proj. fin de mois:'} {consumptionInfo.projectedTotal.toFixed(1)} {isRTL ? unitAr : unit}
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-sm text-blue-100 mb-1">
                    {isCurrentMonth ? (isRTL ? 'الإجمالي المتوقع (نهاية الشهر)' : 'Total prévu (fin du mois)') : t('estimatedTotal')}
                  </p>
                  <p className="text-3xl font-bold">
                    {totalBill.toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {t('DA')}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Info */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h3 className="font-semibold text-[#1F2937] mb-4">
                {isRTL ? 'معلومات الدفع' : 'Informations de paiement'}
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">
                    {t('invoiceNumber')}
                  </span>
                  <span className="font-medium text-[#1F2937]">{invoiceNumber}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">
                    {t('consumptionLocation')}
                  </span>
                  <span className="font-medium text-[#1F2937]">
                    {user?.address || (isRTL ? 'المدية، الجزائر' : 'Médéa, Algérie')}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">
                    {isRTL ? 'تاريخ الإصدار' : 'Date d\'émission'}
                  </span>
                  <span className="font-medium text-[#1F2937]">{billingDates.issue}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B7280]">
                    {isRTL ? 'تاريخ الاستحقاق' : 'Date d\'échéance'}
                  </span>
                  <span className="font-medium text-[#1F2937]">{billingDates.due}</span>
                </div>
                <div className="pt-3 border-t border-gray-200">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#1F2937]">
                      {isRTL ? 'الحالة' : 'Statut'}
                    </span>
                    <span className={cn(
                      "px-2.5 py-1 text-xs font-medium rounded-md",
                      isCurrentMonth ? "bg-yellow-100 text-[#F9A825]" : "bg-green-100 text-green-700"
                    )}>
                      {isCurrentMonth 
                        ? (isRTL ? 'قيد الانتظار' : 'En attente') 
                        : (isRTL ? 'تم الدفع' : 'Payée')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
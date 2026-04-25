import React, { useState, useEffect } from 'react';
import { Calculator, TrendingUp, FileText, Download, Save, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useService } from '../contexts/ServiceContext';
import { cn } from '../lib/utils';
import { getTariffData, calculateTotal } from '../lib/tariffs';

interface CalculationResult {
  consumption: number;
  tranches: Array<{
    tier: number;
    consumption: number;
    rate: number;
    amount: number;
  }>;
  subtotal: number;
  fixedFee: number;
  tax: number;
  total: number;
}

export function BillCalculator() {
  const { t, isRTL } = useLanguage();
  const { serviceType, getUnit, getUnitAr } = useService();
  const [previousReading, setPreviousReading] = useState('');
  const [currentReading, setCurrentReading] = useState('');
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState('');
  const [isCalculating, setIsCalculating] = useState(false);
  const [dbTariffs, setDbTariffs] = useState<any[]>([]);

  const isElectricity = serviceType === 'electricity';
  const unit = getUnit();
  const unitAr = getUnitAr();

  // Load tariffs from database
  useEffect(() => {
    const fetchTariffs = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`);
        const data = await response.json();
        if (data.success) {
          setDbTariffs(data.tariffs);
        }
      } catch (err) {
        console.error('Failed to fetch tariffs:', err);
      }
    };
    fetchTariffs();
  }, []);

  const calculateBill = () => {
    setError('');
    
    // Validation
    if (!previousReading || !currentReading) {
      setError(isRTL ? 'الرجاء إدخال جميع القراءات' : 'Veuillez entrer toutes les lectures');
      return;
    }

    const prev = parseFloat(previousReading);
    const curr = parseFloat(currentReading);

    if (isNaN(prev) || isNaN(curr)) {
      setError(isRTL ? 'الرجاء إدخال أرقام صحيحة' : 'Veuillez entrer des nombres valides');
      return;
    }

    if (curr <= prev) {
      setError(isRTL ? 'البيان الجديد يجب أن يكون أكبر من البيان السابق' : 'Le nouveau relevé doit être supérieur à l\'ancien relevé');
      return;
    }

    setIsCalculating(true);

    // Use official calculation logic
    setTimeout(() => {
      const consumption = curr - prev;
      
      const tariffRow = dbTariffs.find(t => t.service_type === serviceType);
      const tiers = tariffRow?.tiers_json ? JSON.parse(tariffRow.tiers_json) : null;
      
      const config = getTariffData(serviceType, unit, tiers, consumption);
      const subtotal = calculateTotal(config.tiers);
      const fixedFee = config.fixedFee || 0;
      const taxRate = config.taxRate || 0.19;
      const totalWithoutTax = subtotal + fixedFee;
      const tax = totalWithoutTax * taxRate;
      const total = totalWithoutTax + tax;

      setResult({
        consumption,
        tranches: config.tiers.map(t => ({
            tier: t.id + 1,
            consumption: t.value,
            rate: t.pricePerUnit,
            amount: t.subtotal
        })),
        subtotal,
        fixedFee,
        tax,
        total,
      });

      setIsCalculating(false);
    }, 800);
  };

  const handleReset = () => {
    setPreviousReading('');
    setCurrentReading('');
    setResult(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className={cn("flex items-center justify-between", isRTL && "flex-row-reverse")}>
        <div className={isRTL ? "text-right" : ""}>
          <h1 className="text-2xl font-semibold text-[#1F2937]">
            {isRTL ? 'حساب الفاتورة بالبيان' : 'Calcul de facture par relevé'}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            {isRTL 
              ? `احسب فاتورة ${isElectricity ? 'الكهرباء' : 'الغاز'} باستخدام قراءات العداد`
              : `Calculez votre facture ${isElectricity ? 'd\'électricité' : 'de gaz'} avec les relevés du compteur`
            }
          </p>
        </div>
        <Calculator className="w-10 h-10 text-[#008AC9]" />
      </div>

      {/* Info Note - 90 Days Billing Cycle */}
      <div className={cn(
        "bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3",
        isRTL && "flex-row-reverse"
      )}>
        <Info className="w-5 h-5 text-[#008AC9] flex-shrink-0 mt-0.5" />
        <div className={isRTL ? "text-right" : ""}>
          <p className="text-sm text-[#1F2937] font-medium">
            {isRTL 
              ? 'الفاتورة تصدر كل 90 يوم حسب نظام الفوترة المعتمد في الجزائر'
              : 'Les factures sont émises tous les 90 jours selon le système de facturation adopté en Algérie'
            }
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className={cn("flex items-center gap-3 mb-6", isRTL && "flex-row-reverse")}>
            <FileText className="w-6 h-6 text-[#008AC9]" />
            <h2 className="text-lg font-semibold text-[#1F2937]">
              {isRTL ? 'إدخال بيانات العداد' : 'Saisie des relevés'}
            </h2>
          </div>

          <div className="space-y-5">
            {/* Previous Reading */}
            <div>
              <label className={cn(
                "block text-sm font-medium text-[#1F2937] mb-2",
                isRTL && "text-right"
              )}>
                {isRTL ? 'البيان السابق' : 'Ancien relevé'} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={previousReading}
                  onChange={(e) => setPreviousReading(e.target.value)}
                  className={cn(
                    "w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all",
                    isRTL && "text-right"
                  )}
                  placeholder={isRTL ? `مثال: 15000 ${unit}` : `Ex: 15000 ${unit}`}
                  dir={isRTL ? "rtl" : "ltr"}
                />
                <span className={cn(
                  "absolute top-1/2 -translate-y-1/2 text-sm text-[#6B7280]",
                  isRTL ? "left-4" : "right-4"
                )}>
                  {unit}
                </span>
              </div>
            </div>

            {/* Current Reading */}
            <div>
              <label className={cn(
                "block text-sm font-medium text-[#1F2937] mb-2",
                isRTL && "text-right"
              )}>
                {isRTL ? 'البيان الجديد' : 'Nouveau relevé'} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={currentReading}
                  onChange={(e) => setCurrentReading(e.target.value)}
                  className={cn(
                    "w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all",
                    isRTL && "text-right"
                  )}
                  placeholder={isRTL ? `مثال: 15500 ${unit}` : `Ex: 15500 ${unit}`}
                  dir={isRTL ? "rtl" : "ltr"}
                />
                <span className={cn(
                  "absolute top-1/2 -translate-y-1/2 text-sm text-[#6B7280]",
                  isRTL ? "left-4" : "right-4"
                )}>
                  {unit}
                </span>
              </div>
            </div>

            {/* Billing Period (Non-editable) */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className={cn(
                "flex items-center justify-between",
                isRTL && "flex-row-reverse"
              )}>
                <span className="text-sm font-medium text-[#6B7280]">
                  {isRTL ? 'دورة الفوترة' : 'Période de facturation'}
                </span>
                <span className="text-sm font-semibold text-[#008AC9]">
                  {isRTL ? '90 يوم' : '90 jours'}
                </span>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className={cn(
                "flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg",
                isRTL && "flex-row-reverse"
              )}>
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Calculate Button */}
            <button
              onClick={calculateBill}
              disabled={isCalculating}
              className={cn(
                "w-full py-3 px-4 bg-[#008AC9] text-white rounded-lg font-medium hover:bg-[#007AB8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2",
                isRTL && "flex-row-reverse"
              )}
            >
              {isCalculating ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{isRTL ? 'جاري الحساب...' : 'Calcul en cours...'}</span>
                </>
              ) : (
                <>
                  <Calculator className="w-5 h-5" />
                  <span>{isRTL ? 'احسب الفاتورة' : 'Calculer'}</span>
                </>
              )}
            </button>

            {/* Reset Button */}
            {result && (
              <button
                onClick={handleReset}
                className="w-full py-3 px-4 border border-gray-300 text-[#1F2937] rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                {isRTL ? 'إعادة تعيين' : 'Réinitialiser'}
              </button>
            )}
          </div>
        </div>

        {/* Results Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className={cn("flex items-center gap-3 mb-6", isRTL && "flex-row-reverse")}>
            <TrendingUp className="w-6 h-6 text-[#00A651]" />
            <h2 className="text-lg font-semibold text-[#1F2937]">
              {isRTL ? 'نتيجة الحساب' : 'Résultat du calcul'}
            </h2>
          </div>

          {!result ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Calculator className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-sm text-[#6B7280]">
                {isRTL 
                  ? 'أدخل قراءات العداد للحصول على تقدير الفاتورة'
                  : 'Entrez les relevés du compteur pour obtenir l\'estimation de la facture'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in duration-500">
              {/* Success Message */}
              <div className={cn(
                "flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg",
                isRTL && "flex-row-reverse"
              )}>
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                <p className="text-sm text-green-700 font-medium">
                  {isRTL ? 'تم حساب الفاتورة بنجاح' : 'Facture calculée avec succès'}
                </p>
              </div>

              {/* Total Consumption */}
              <div className="bg-gradient-to-br from-[#008AC9] to-[#00A651] rounded-lg p-6 text-white">
                <p className="text-sm opacity-90 mb-2">
                  {isRTL ? 'إجمالي الاستهلاك' : 'Consommation totale'}
                </p>
                <p className="text-4xl font-bold">
                  {result.consumption.toFixed(2)} {unit}
                </p>
                <div className={cn("flex items-center gap-2 mt-3", isRTL && "flex-row-reverse")}>
                  <span className="text-xs opacity-75">{t('tariff')}:</span>
                  <span className="text-sm font-semibold">{t('tariff54M')}</span>
                </div>
              </div>

              {/* Tier Breakdown */}
              <div>
                <h3 className={cn(
                  "text-sm font-semibold text-[#1F2937] mb-3",
                  isRTL && "text-right"
                )}>
                  {isRTL ? 'تفاصيل الشرائح' : 'Détails par tranche'}
                </h3>
                <div className="space-y-3">
                  {result.tranches.map((tranche) => (
                    <div
                      key={tranche.tier}
                      className="bg-gray-50 rounded-lg p-4"
                    >
                      <div className={cn(
                        "flex items-center justify-between mb-2",
                        isRTL && "flex-row-reverse"
                      )}>
                        <span className="text-sm font-medium text-[#1F2937]">
                          {isRTL ? `الشريحة ${tranche.tier}` : `Tranche ${tranche.tier}`}
                        </span>
                        <span className="text-sm text-[#6B7280]">
                          {tranche.consumption.toFixed(2)} {unit}
                        </span>
                      </div>
                      <div className={cn(
                        "flex items-center justify-between",
                        isRTL && "flex-row-reverse"
                      )}>
                        <span className="text-xs text-[#6B7280]">
                          {tranche.rate.toFixed(3)} {t('DA')} / {unit}
                        </span>
                        <span className="text-sm font-semibold text-[#008AC9]">
                          {tranche.amount.toFixed(2)} {t('DA')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Calculation */}
              <div className="border-t border-gray-200 pt-4 space-y-2">
                <div className={cn(
                  "flex items-center justify-between text-sm",
                  isRTL && "flex-row-reverse"
                )}>
                  <span className="text-[#6B7280]">{isRTL ? 'المجموع الفرعي' : 'Sous-total'}</span>
                  <span className="font-medium text-[#1F2937]">{result.subtotal.toFixed(2)} {t('DA')}</span>
                </div>
                <div className={cn(
                  "flex items-center justify-between text-sm",
                  isRTL && "flex-row-reverse"
                )}>
                  <span className="text-[#6B7280]">{t('fixedFee')}</span>
                  <span className="font-medium text-[#1F2937]">{result.fixedFee.toFixed(2)} {t('DA')}</span>
                </div>
                <div className={cn(
                  "flex items-center justify-between text-sm",
                  isRTL && "flex-row-reverse"
                )}>
                  <span className="text-[#6B7280]">{t('tax')} (19%)</span>
                  <span className="font-medium text-[#1F2937]">{result.tax.toFixed(2)} {t('DA')}</span>
                </div>
                <div className={cn(
                  "flex items-center justify-between text-lg pt-3 border-t border-gray-200",
                  isRTL && "flex-row-reverse"
                )}>
                  <span className="font-semibold text-[#1F2937]">{t('total')}</span>
                  <span className="font-bold text-[#008AC9]">{result.total.toFixed(2)} {t('DA')}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => alert(isRTL ? 'تم حفظ الحساب بنجاح!' : 'Calcul sauvegardé avec succès!')}
                  className={cn(
                    "py-2 px-4 border border-[#008AC9] text-[#008AC9] rounded-lg font-medium hover:bg-blue-50 transition-colors flex items-center justify-center gap-2",
                    isRTL && "flex-row-reverse"
                  )}
                >
                  <Save className="w-4 h-4" />
                  <span className="text-sm">{isRTL ? 'حفظ' : 'Sauvegarder'}</span>
                </button>
                <button 
                  onClick={() => window.print()}
                  className={cn(
                    "py-2 px-4 border border-[#00A651] text-[#00A651] rounded-lg font-medium hover:bg-green-50 transition-colors flex items-center justify-center gap-2",
                    isRTL && "flex-row-reverse"
                   )}
                >
                  <Download className="w-4 h-4" />
                  <span className="text-sm">{isRTL ? 'تحميل PDF' : 'Télécharger PDF'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

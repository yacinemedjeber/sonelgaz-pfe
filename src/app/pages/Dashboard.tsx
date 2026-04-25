import React, { useMemo, useState, useEffect } from 'react';
import { format } from 'date-fns';
import { ar, fr } from 'date-fns/locale';
import { Zap, TrendingUp, Wallet, AlertCircle, Lightbulb, ChevronRight, Flame } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useLanguage } from '../contexts/LanguageContext';
import { useService } from '../contexts/ServiceContext';
import { useDateRange } from '../contexts/DateRangeContext';
import { useAuth } from '../contexts/AuthContext';
import { fetchConsumptions } from '../lib/api';
import { StatCard } from '../components/ui/StatCard';
import { formatCurrency } from '../lib/utils';
import { generateConsumptionData, calculateStats } from '../lib/generateChartData';
import { Link } from 'react-router';
import { cn } from '../lib/utils';
import { ShieldAlert, ShieldCheck, Clock, Activity } from 'lucide-react';
import { aggregateConsumptions } from '../lib/consumptionAggregation';
import { getTariffData, calculateTotal } from '../lib/tariffs';
import { useMeters } from '../contexts/MeterContext';

export function Dashboard() {
  const { t, isRTL } = useLanguage();
  const { serviceType, getUnit, getUnitAr } = useService();
  const { dateRange, getDateRangeLabel, getDateRangeDates } = useDateRange();
  const { meters, activeMeter, setActiveMeter } = useMeters();

  const [realConsumptions, setRealConsumptions] = useState<any[]>([]);
  const [dbTariffs, setDbTariffs] = useState<any[]>([]);
  const { user } = useAuth();
  const isVerified = activeMeter?.isVerified || (user?.identity_status === 'verified' && activeMeter);

  useEffect(() => {
    if (!user?.id) return;
    
    // 1. Sync User Status
    const syncStatus = async () => {
        try {
            const res = await fetch(`${import.meta.env.BASE_URL}api/auth.php?action=getUserStatus`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: user.id })
            });
            const data = await res.json();
            if (data.success && data.user.identity_status !== user.identity_status) {
                const updatedUser = { ...user, ...data.user };
                localStorage.setItem('sonelgaz_user', JSON.stringify(updatedUser));
                window.location.reload();
            }
        } catch (e) { console.error("Status sync failed", e); }
    };
    syncStatus();

    // 2. Load Consumptions & Tariffs
    const loadData = async () => {
      try {
        if (activeMeter?.meterNumber) {
          const response = await fetchConsumptions(activeMeter.meterNumber!);
          if (response.success) {
            setRealConsumptions(response.consumptions);
          }
        } else {
            setRealConsumptions([]);
        }

        const tariffsRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`);
        const tariffsData = await tariffsRes.json();
        if (tariffsData.success) {
          setDbTariffs(tariffsData.tariffs);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      }
    };
    
    loadData();
    const interval = setInterval(() => { loadData(); syncStatus(); }, 15000);
    return () => clearInterval(interval);
  }, [user, activeMeter]);

  // Updated aggregation uses dateRange context
  const stats = useMemo(() => {
    const { startDate, endDate } = getDateRangeDates();
    return aggregateConsumptions(realConsumptions, serviceType, isRTL, startDate, endDate);
  }, [realConsumptions, serviceType, isRTL, dateRange]);

  // Calculate real bill estimation based on DB tariffs
  const billingInfo = useMemo(() => {
    if (!isVerified) return { total: 0, tiers: [] };

    const tariffRow = dbTariffs.find(t => t.service_type === serviceType);
    const tiers = tariffRow?.tiers_json ? JSON.parse(tariffRow.tiers_json) : null;
    
    // Calculate for the selected period total
    const config = getTariffData(serviceType, getUnit(), tiers, stats.periodTotal);
    const subtotal = calculateTotal(config.tiers) + (config.fixedFee || 0);
    const totalWithTax = subtotal + (subtotal * (config.taxRate || 0));
    
    return {
      total: totalWithTax,
      tiers: config.tiers
    };
  }, [dbTariffs, serviceType, stats.periodTotal, getUnit, isVerified]);


  const displayStats = useMemo(() => {
    // If not verified, basically return 0
    if (!isVerified) return { todayValue: 0, todayPrice: 0, periodValue: 0, currentYearTotal: 0, estimatedBill: 0, avgDaily: 0 };
    
    const { startDate, endDate } = getDateRangeDates();
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const daysInPeriod = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    
    // If "This Month", use current day count for more accuracy
    let divisor = daysInPeriod;
    if (dateRange === 'thisMonth') divisor = new Date().getDate();

    // Default stats to 0 if data is missing
    const todayVal = stats?.today || 0;
    const periodVal = stats?.periodTotal || 0;

    // Calculate today's price (without fixed fee)
    const tariffRow = dbTariffs.find(t => t.service_type === serviceType);
    const tiers = tariffRow?.tiers_json ? JSON.parse(tariffRow.tiers_json) : null;
    const todayConfig = getTariffData(serviceType, getUnit(), tiers, todayVal);
    const todaySubtotal = calculateTotal(todayConfig.tiers);
    const todayTax = todaySubtotal * (todayConfig.taxRate || 0);

    return {
      todayValue: todayVal,
      todayPrice: todaySubtotal + todayTax,
      periodValue: periodVal,
      currentYearTotal: stats?.currentYearTotal || 0,
      estimatedBill: billingInfo.total || 0,
      avgDaily: divisor > 0 ? periodVal / divisor : 0
    };
  }, [isVerified, stats, billingInfo, dateRange, dbTariffs, serviceType, getUnit]);

  const consumptionData = useMemo(() => {
    if (!isVerified || stats.daily.length === 0) {
      return generateConsumptionData(dateRange, serviceType).map(d => ({ ...d, value: 0 }));
    }
    return stats.daily;
  }, [isVerified, stats.daily, dateRange, serviceType]);

  const unit = getUnit();
  const unitAr = getUnitAr();

  const tips = serviceType === 'electricity' ? [
    {
      id: 1,
      title: isRTL
        ? 'استخدم المصابيح الموفرة للطاقة'
        : 'Utilisez des ampoules LED',
      description: isRTL
        ? 'توفر حتى 80% من استهلاك الكهرباء'
        : 'Économisez jusqu\'à 80% d\'électricité',
      icon: Lightbulb,
    },
    {
      id: 2,
      title: isRTL
        ? 'افصل الأجهزة غير المستخدمة'
        : 'Débranchez les appareils inutilisés',
      description: isRTL
        ? 'وضع الاستعداد يستهلك طاقة أيضًا'
        : 'Le mode veille consomme aussi',
      icon: Zap,
    },
    {
      id: 3,
      title: isRTL ? 'تحسي درجة حرارة المكيف' : 'Optimisez la climatisation',
      description: isRTL
        ? '24-26°C هي درجة الحرارة المثالية'
        : '24-26°C est la température idéale',
      icon: TrendingUp,
    },
  ] : [
    // Gas tips
    {
      id: 1,
      title: isRTL
        ? 'تحقق من التسربات بانتظام'
        : 'Vérifiez les fuites régulièrement',
      description: isRTL
        ? 'تسرب صغير يمكن أن يضيع 30% من الغاز'
        : 'Une petite fuite peut gaspiller 30% du gaz',
      icon: AlertCircle,
    },
    {
      id: 2,
      title: isRTL
        ? 'استخدم أغطية الأواني عند الطبخ'
        : 'Utilisez des couvercles en cuisinant',
      description: isRTL
        ? 'يقلل وقت الطهي ويوفر الغاز'
        : 'Réduit le temps de cuisson et économise le gaz',
      icon: Flame,
    },
    {
      id: 3,
      title: isRTL ? 'صيانة سخان الماء' : 'Entretenez votre chauffe-eau',
      description: isRTL
        ? 'صيانة دورية توفر حتى 20% من الاستهلاك'
        : 'Un entretien régulier économise jusqu\'à 20%',
      icon: TrendingUp,
    },
  ];

  const alerts = useMemo(() => {
    if (!isVerified || !stats.insights) return [];
    
    const { peakDay, weeklyChange, hasEnoughData } = stats.insights;
    const dynamicAlerts = [];

    // 1. Weekly Change Alert
    if (hasEnoughData) {
        dynamicAlerts.push({
            id: 1,
            text: isRTL 
                ? (weeklyChange >= 0 ? `هذا الأسبوع +${weeklyChange}%` : `هذا الأسبوع ${weeklyChange}%`)
                : (weeklyChange >= 0 ? `Cette semaine +${weeklyChange}%` : `Cette semaine ${weeklyChange}%`),
            severity: weeklyChange > 5 ? 'warning' : 'info',
        });
    }

    // 2. Peak Day Alert
    if (peakDay.date) {
        dynamicAlerts.push({
            id: 2,
            text: isRTL
                ? `استهلاك قياسي يوم ${peakDay.date}: ${peakDay.value} ${unitAr}`
                : `Pic de consommation le ${peakDay.date}: ${peakDay.value} ${unit}`,
            severity: 'info',
        });
    }

    // fallback if no real insights yet
    if (dynamicAlerts.length === 0) {
        dynamicAlerts.push({
            id: 0,
            text: isRTL 
              ? (isVerified ? 'لا يوجد استهلاك مسجل لهذه الفترة' : 'بيانات الاستهلاك قيد التحليل...') 
              : (isVerified ? 'Aucune consommation enregistrée' : 'Analyse des données en cours...'),
            severity: 'info'
        });
    }

    return dynamicAlerts;
  }, [isVerified, stats.insights, isRTL, unit, unitAr]);

  const ServiceIcon = serviceType === 'electricity' ? Zap : Flame;
  const serviceName = serviceType === 'electricity' ? t('electricity') : t('gas');

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className={cn("flex flex-col md:flex-row justify-between items-start md:items-center gap-4", isRTL && "flex-row-reverse")}>
        <div className={isRTL ? "text-right" : ""}>
            <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">
            {t('dashboard')}
            </h1>
            <div className="flex items-center gap-2">
            <p className="text-sm text-[#4B5563]">
                {isRTL
                ? 'نظرة عامة على استهلاكك'
                : 'Vue d\'ensemble de votre consommation'}
            </p>
            <ServiceIcon className="w-4 h-4 text-[#008AC9]" />
            </div>
        </div>

      </div>

      {/* Identity Status Banner */}
      {user?.identity_status !== 'verified' && !activeMeter?.isVerified && (
        <div className={cn(
          "bg-white border-l-4 rounded-xl shadow-sm p-5 flex items-start gap-4 transition-all duration-300",
          user?.identity_status === 'rejected' ? "border-red-500" :
          user?.identity_status === 'pending' ? "border-yellow-500" : "border-[#008AC9]",
          isRTL && "border-l-0 border-r-4 text-right flex-row-reverse"
        )}>
          <div className={cn(
            "p-2 rounded-lg flex-shrink-0",
            user?.identity_status === 'rejected' ? "bg-red-100" :
            user?.identity_status === 'pending' ? "bg-yellow-100" : "bg-blue-100"
          )}>
            {user?.identity_status === 'rejected' ? (
              <AlertCircle className="w-6 h-6 text-red-600" />
            ) : user?.identity_status === 'pending' ? (
              <Clock className="w-6 h-6 text-yellow-700" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-[#008AC9]" />
            )}
          </div>
          <div className="flex-1">
            <h3 className={cn("font-semibold mb-1", user?.identity_status === 'rejected' ? "text-red-700" : "text-gray-900")}>
              {user?.identity_status === 'rejected' 
                ? (isRTL ? 'تم إيقاف تفعيل حسابك' : 'Activation du compte refusée')
                : user?.identity_status === 'pending' 
                ? (isRTL ? 'حسابك بانتظار التفعيل' : 'Compte en attente d\'activation')
                : (isRTL ? 'تفعيل الهوية مطلوب' : 'Activation de l\'identité requise')}
            </h3>
            <p className={cn("text-sm leading-relaxed", user?.identity_status === 'rejected' ? "text-red-600 font-medium" : "text-gray-600")}>
              {user?.identity_status === 'rejected' 
                ? (isRTL
                  ? 'تم رفض طلب التحقق من هويتك بعد المراجعة بسبب عدم مطابقة البيانات أو الصورة. يرجى إعادة تقديم الطلب وإدخال بيانات صحيحة.'
                  : 'Votre demande de vérification a été rejetée. Veuillez soumettre à nouveau votre demande avec les bonnes informations.')
                : user?.identity_status === 'pending' 
                ? (isRTL 
                  ? 'لقد تم رفع طلب التحقق من هويتك بنجاح. ستظهر بيانات استهلاكك الحقيقية والرسوم البيانية هنا فور قيام المدير بمراجعة صورة هويتك والموافقة عليها.'
                  : 'Votre demande de vérification est en cours. Vos données réelles et graphiques apparaîtront ici dès que l\'administrateur aura validé votre pièce d\'identité.')
                : (isRTL
                  ? 'يرجى إتمام عملية التحقق من الهوية لتتمكن من عرض بيانات استهلاكك الفعلية وتلقي الفواتير الدقيقة.'
                  : 'Veuillez compléter le processus de vérification d\'identité pour afficher vos données de consommation réelles and recevoir des factures précises.')}
            </p>
            
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className={cn(
                "flex items-center gap-2 font-medium text-sm",
                user?.identity_status === 'rejected' ? "text-red-700" :
                user?.identity_status === 'pending' ? "text-yellow-700" : "text-[#008AC9]"
              )}>
                <ShieldAlert className="w-4 h-4" />
                <span>
                  {isRTL ? 'الحالة الحالية: ' : 'Statut actuel : '}
                  {user?.identity_status === 'rejected' 
                    ? (isRTL ? 'مرفوض' : 'Refusé')
                    : user?.identity_status === 'pending' 
                    ? (isRTL ? 'بانتظار المراجعة' : 'En attente') 
                    : (isRTL ? 'لم يتم التقديم بعد' : 'Non soumis')}
                </span>
              </div>
              
              {user?.identity_status !== 'pending' && (
                <Link 
                  to="/verify-identity"
                  className={cn("inline-flex items-center gap-2 px-4 py-1.5 text-white text-sm font-medium rounded-lg transition-colors",
                    user?.identity_status === 'rejected' ? "bg-red-600 hover:bg-red-700" : "bg-[#008AC9] hover:bg-[#007AB8]"
                  )}
                >
                  {user?.identity_status === 'rejected' 
                     ? (isRTL ? 'إعادة الطلب وتصحيح البيانات' : 'Soumettre à nouveau')
                     : (isRTL ? 'ابدأ عملية التحقق' : 'Démarrer la vérification')
                  }
                  <ChevronRight className={cn("w-4 h-4", isRTL && "rotate-180")} />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('todayConsumption')}
          value={Number(displayStats.todayValue).toFixed(1)}
          unit={unit}
          subValue={`≈ ${formatCurrency(displayStats.todayPrice)}`}
          subValueColor="#008AC9"
          icon={ServiceIcon}
          iconColor="#008AC9"
        />
        <StatCard
          title={isRTL ? `استهلاك (${getDateRangeLabel(true)})` : `Consommation (${getDateRangeLabel(false)})`}
          value={Number(displayStats.periodValue).toFixed(1)}
          unit={unit}
          icon={TrendingUp}
          iconColor="#00A651"
          trend={displayStats.periodValue > 0 ? { value: 12.5, label: t('trend'), isPositive: false } : undefined}
        />
        <StatCard
          title={t('estimatedBill')}
          value={formatCurrency(displayStats.estimatedBill)}
          icon={Wallet}
          iconColor="#F9A825"
        />
        <StatCard
          title={isRTL ? 'متوسط اليومي' : 'Moyenne quotidienne'}
          value={Number(displayStats.avgDaily).toFixed(1)}
          unit={unit}
          icon={Activity}
          iconColor="#7B1FA2"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Section - Takes 2 columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Line Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-200">
            <div className={cn(
              "flex items-center justify-between mb-6",
              isRTL && "flex-row-reverse"
            )}>
              <div className={isRTL ? "text-right" : ""}>
                <h2 className="text-lg font-semibold text-[#1F2937]">
                  {t('dailyConsumption')}
                </h2>
                <p className="text-sm text-[#4B5563] mt-0.5">{getDateRangeLabel(isRTL)}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#008AC9]"></div>
                  <span className="text-xs text-[#4B5563] font-medium">{unit}</span>
                </div>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={consumptionData} key={`chart-${serviceType}-${dateRange}`}>
                <CartesianGrid key={`grid-${serviceType}-${dateRange}`} strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  key={`xaxis-${serviceType}-${dateRange}`}
                  dataKey="id"
                  tick={{ fill: '#4B5563', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickFormatter={(value, index) => consumptionData[index]?.date || value}
                />
                <YAxis
                  key={`yaxis-${serviceType}-${dateRange}`}
                  tick={{ fill: '#4B5563', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E5E7EB' }}
                  label={{
                    value: unit,
                    angle: -90,
                    position: 'insideLeft',
                    style: { fill: '#4B5563', fontSize: 12, fontWeight: 500 },
                  }}
                />
                <Tooltip
                  key={`tooltip-${serviceType}-${dateRange}`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
                    padding: '12px',
                  }}
                  labelStyle={{ color: '#1F2937', fontWeight: 600, marginBottom: '4px' }}
                  itemStyle={{ color: '#4B5563', fontSize: '14px', fontWeight: 500 }}
                  cursor={{ stroke: '#008AC9', strokeWidth: 1, strokeDasharray: '5 5' }}
                  labelFormatter={(value, payload) => {
                    if (payload && payload[0]) {
                      return payload[0].payload.date;
                    }
                    return value;
                  }}
                />
                <Line
                  key={`line-${serviceType}-${dateRange}`}
                  type="monotone"
                  dataKey="value"
                  name={serviceName}
                  stroke="#008AC9"
                  strokeWidth={3}
                  dot={{ fill: '#008AC9', r: 4, strokeWidth: 2, stroke: '#FFFFFF' }}
                  activeDot={{ r: 6, strokeWidth: 2, stroke: '#FFFFFF' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Bill Summary Card */}
          <div className="bg-gradient-to-br from-[#008AC9] to-[#006FA1] rounded-xl shadow-sm p-6 text-white hover:shadow-lg transition-all duration-200">
            <div className={cn(
              "flex items-start justify-between mb-4",
              isRTL && "flex-row-reverse"
            )}>
              <div className={isRTL ? "text-right" : ""}>
                <h3 className="text-lg font-semibold mb-1">
                  {t('billSummary')}
                </h3>
                <p className="text-blue-100 text-sm uppercase">
                  {format(new Date(), 'MMMM yyyy', { locale: isRTL ? ar : fr })}
                </p>
              </div>
              <Wallet className="w-8 h-8 opacity-80" />
            </div>

            <div className="space-y-3 mb-4">
              {billingInfo.tiers.map((tier, index) => (
                <div key={tier.id} className={cn(
                  "flex items-center justify-between py-2 border-b border-white/20 last:border-0",
                  isRTL && "flex-row-reverse"
                )}>
                  <span className="text-sm text-blue-100">
                    {isRTL ? `الشريحة ${index + 1} (${tier.range})` : `Tranche ${index + 1} (${tier.range})`}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {Number(tier.subtotal).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} {t('DA')}
                  </span>
                </div>
              ))}
            </div>
            
            <div className={cn(
              "flex items-center justify-between pt-3 border-t border-white/30",
              isRTL && "flex-row-reverse"
            )}>
              <span className="font-semibold">{t('estimatedTotal')}</span>
              <span className="text-2xl font-bold tabular-nums">
                {Number(billingInfo.total).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} {t('DA')}
              </span>
            </div>

            <Link
              to="/bill"
              className={cn(
                "mt-4 w-full bg-white text-[#008AC9] px-4 py-2.5 rounded-lg font-medium hover:bg-blue-50 transition-all duration-200 flex items-center justify-center gap-2 group",
                isRTL && "flex-row-reverse"
              )}
            >
              {t('viewDetails')}
              <ChevronRight className={cn(
                "w-4 h-4 transition-transform duration-200",
                isRTL ? "rotate-180 group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5"
              )} />
            </Link>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Smart Tips */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
            <h3 className={cn(
              "text-lg font-semibold text-[#1F2937] mb-4",
              isRTL && "text-right"
            )}>
              {t('smartTips')}
            </h3>
            <div className="space-y-3">
              {tips.map((tip) => {
                const Icon = tip.icon;
                return (
                  <div
                    key={tip.id}
                    className="p-3 bg-gradient-to-br from-green-50 to-blue-50 rounded-lg border border-green-100/50 hover:border-green-200 transition-all duration-200 cursor-default"
                  >
                    <div className={cn(
                      "flex items-start gap-3",
                      isRTL && "flex-row-reverse text-right"
                    )}>
                      <div className="p-2 bg-white rounded-lg shadow-sm">
                        <Icon className="w-4 h-4 text-[#00A651]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-[#1F2937] mb-1">
                          {tip.title}
                        </h4>
                        <p className="text-xs text-[#4B5563]">{tip.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Link
              to="/tips"
              className={cn(
                "mt-4 text-sm text-[#008AC9] font-medium hover:text-[#006FA1] flex items-center gap-1 group transition-colors duration-200",
                isRTL && "flex-row-reverse"
              )}
            >
              {isRTL ? 'عرض جميع النصائح' : 'Voir tous les conseils'}
              <ChevronRight className={cn(
                "w-4 h-4 transition-transform duration-200",
                isRTL ? "rotate-180 group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5"
              )} />
            </Link>
          </div>

          {/* Alerts */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
            <h3 className={cn(
              "text-lg font-semibold text-[#1F2937] mb-4",
              isRTL && "text-right"
            )}>
              {t('alerts')}
            </h3>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border transition-all duration-200 ${
                    alert.severity === 'warning'
                      ? 'bg-orange-50 border-orange-200 hover:border-orange-300'
                      : 'bg-blue-50 border-blue-200 hover:border-blue-300'
                  }`}
                >
                  <div className={cn(
                    "flex items-start gap-3",
                    isRTL && "flex-row-reverse text-right"
                  )}>
                    <AlertCircle
                      className={`w-5 h-5 flex-shrink-0 ${
                        alert.severity === 'warning'
                          ? 'text-[#F9A825]'
                          : 'text-[#008AC9]'
                      }`}
                    />
                    <p className="text-sm text-[#1F2937] font-medium">{alert.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useState, useMemo, useEffect } from 'react';
import { Lightbulb, Wind, Refrigerator, Power, Zap, CheckCircle2, Circle, Flame, Droplets, AlertTriangle, UtensilsCrossed } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useService } from '../contexts/ServiceContext';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import { fetchTips, toggleTipCompletion, fetchCompletedTips } from '../lib/api';

interface Tip {
  id: number;
  category: string;
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  done: boolean;
}

export function Tips() {
  const { t, language, isRTL } = useLanguage();
  const { serviceType } = useService();
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [completedTips, setCompletedTips] = useState<Set<number>>(new Set());
  const [dbTips, setDbTips] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const tipsRes = await fetchTips(serviceType, String(user?.id || ''));
        if (tipsRes.success) {
          console.log(`Loaded ${tipsRes.tips.length} tips from DB`);
          setDbTips(tipsRes.tips);
          
          const newCompleted = new Set<number>();
          tipsRes.tips.forEach((tip: any) => {
             if (tip.done === true || tip.done === "1" || tip.done === 1) {
                newCompleted.add(parseInt(tip.id));
             }
          });
          setCompletedTips(newCompleted);
        }
      } catch (err) {
        console.error("Failed to load tips", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [serviceType, user?.id]);

  const tips = useMemo(() => {
    return dbTips.map(tip => ({
      id: parseInt(tip.id),
      category: tip.category,
      title: isRTL ? tip.title_ar : tip.title_fr,
      description: isRTL ? tip.description_ar : tip.description_fr,
      impact: tip.impact,
      done: tip.done === true || tip.done === "1" || tip.done === 1 // التحقق من جميع تنسيقات البيانات
    }));
  }, [dbTips, isRTL]);

  const categories = serviceType === 'electricity' ? [
    { id: 'all', label: isRTL ? 'الكل' : 'Tous', icon: Lightbulb },
    { id: 'lighting', label: t('lighting'), icon: Lightbulb },
    { id: 'acHeating', label: t('acHeating'), icon: Wind },
    { id: 'kitchen', label: t('kitchen'), icon: Refrigerator },
    { id: 'standby', label: t('standby'), icon: Power },
  ] : [
    { id: 'all', label: isRTL ? 'الكل' : 'Tous', icon: Flame },
    { id: 'leaks', label: isRTL ? 'التسربات' : 'Fuites', icon: AlertTriangle },
    { id: 'cooking', label: isRTL ? 'الطبخ' : 'Cuisine', icon: UtensilsCrossed },
    { id: 'heating', label: isRTL ? 'التدفئة' : 'Chauffage', icon: Flame },
    { id: 'waterHeater', label: isRTL ? 'سخان الماء' : 'Chauffe-eau', icon: Droplets },
    { id: 'safety', label: isRTL ? 'السلامة' : 'Sécurité', icon: AlertTriangle },
  ];

  const filteredTips = useMemo(() => {
    return selectedCategory === 'all'
      ? tips
      : tips.filter((tip) => tip.category === selectedCategory);
  }, [selectedCategory, tips]);

  const completedCount = useMemo(() => {
    return tips.filter(tip => completedTips.has(tip.id)).length;
  }, [completedTips, tips]);

  const toggleTip = async (id: number) => {
    if (!user?.id) {
      console.error("Cannot toggle tip: No user ID found. Please log out and log back in.");
      return;
    }
    const isCurrentlyDone = completedTips.has(id);
    const newDone = !isCurrentlyDone;

    console.log(`Toggling tip ${id} for user ${user.id} to ${newDone}`);

    const newSet = new Set(completedTips);
    if (newDone) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setCompletedTips(newSet);

    try {
      const res = await toggleTipCompletion(String(user.id), id, newDone);
      console.log("Toggle response:", res);
      if (!res.success) throw new Error(res.message);
    } catch (err) {
      console.error("Failed to toggle tip", err);
      // Revert optimism
      setCompletedTips(new Set(completedTips)); 
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={isRTL ? "text-right" : ""}>
        <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">
          {t('tips')}
        </h1>
        <p className="text-sm text-[#4B5563]">
          {isRTL
            ? 'نصائح لتوفير الطاقة وتقليل الفواتير'
            : 'Conseils pour économiser l\'énergie et réduire vos factures'}
        </p>
      </div>

      {/* Progress Card */}
      <div className="bg-gradient-to-br from-[#008AC9] to-[#006FA1] rounded-xl shadow-sm p-6 text-white">
        <div className={cn(
          "flex items-center justify-between mb-4",
          isRTL && "flex-row-reverse"
        )}>
          <h2 className="text-lg font-semibold">
            {isRTL ? 'تقدمك' : 'Votre progression'}
          </h2>
          <div className="text-2xl font-bold">
            {completedCount}/{tips.length}
          </div>
        </div>
        <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden">
          <div
            className="bg-white h-full rounded-full transition-all duration-500"
            style={{ width: `${(completedCount / tips.length) * 100}%` }}
          ></div>
        </div>
        <p className="text-sm text-blue-100 mt-2">
          {isRTL
            ? `${completedCount} من ${tips.length} نصيحة مكتملة`
            : `${completedCount} sur ${tips.length} conseils complétés`}
        </p>
      </div>

      {/* Category Filters */}
      <div className={cn(
        "flex flex-wrap gap-2",
        isRTL && "flex-row-reverse"
      )}>
        {categories.map((category) => {
          const Icon = category.icon;
          return (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200",
                isRTL && "flex-row-reverse",
                selectedCategory === category.id
                  ? 'bg-[#1E88E5] text-white shadow-md'
                  : 'bg-white text-[#4B5563] hover:bg-gray-50 border border-gray-200'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{category.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tips Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTips.map((tip) => {
          const isDone = completedTips.has(tip.id);
          return (
            <div
              key={tip.id}
              className={cn(
                "bg-white rounded-xl shadow-sm border p-5 hover:shadow-md transition-all duration-200",
                isDone ? 'border-green-200 bg-green-50/30' : 'border-gray-100'
              )}
            >
              <div className={cn(
                "flex items-start gap-3",
                isRTL && "flex-row-reverse text-right"
              )}>
                <button
                  onClick={() => toggleTip(tip.id)}
                  className="flex-shrink-0 mt-0.5"
                >
                  {isDone ? (
                    <CheckCircle2 className="w-6 h-6 text-[#2E7D32]" />
                  ) : (
                    <Circle className="w-6 h-6 text-[#9CA3AF] hover:text-[#1E88E5] transition-colors" />
                  )}
                </button>
                <div className="flex-1">
                  <div className={cn(
                    "flex items-start justify-between gap-3 mb-2",
                    isRTL && "flex-row-reverse"
                  )}>
                    <h3 className={cn(
                      "font-semibold text-[#1F2937]",
                      isDone && "line-through text-[#6B7280]"
                    )}>
                      {tip.title}
                    </h3>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap",
                        tip.impact === 'high'
                          ? 'bg-red-100 text-red-700'
                          : tip.impact === 'medium'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-blue-100 text-blue-700'
                      )}
                    >
                      {tip.impact === 'high'
                        ? isRTL ? 'تأثير عالي' : 'Impact élevé'
                        : tip.impact === 'medium'
                        ? isRTL ? 'تأثير متوسط' : 'Impact moyen'
                        : isRTL ? 'تأثير منخفض' : 'Impact faible'}
                    </span>
                  </div>
                  <p className={cn(
                    "text-sm text-[#6B7280]",
                    isDone && "line-through"
                  )}>
                    {tip.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

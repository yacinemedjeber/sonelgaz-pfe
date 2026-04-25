import React, { useState, useEffect, useMemo } from 'react';
import { User, Lock, Globe, Moon, Sun, Save, FileText, CreditCard, CheckCircle, AlertCircle, Loader2, Eye, EyeOff, Bell, ShieldCheck, ChevronRight, LayoutDashboard } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useMeters } from '../contexts/MeterContext';
import { useService } from '../contexts/ServiceContext';
import { fetchConsumptions } from '../lib/api';
import { getTariffData, calculateTotal } from '../lib/tariffs';
import { format, parseISO } from 'date-fns';
import { ar, fr } from 'date-fns/locale';
import { cn } from '../lib/utils';

const getApiBase = () => {
    const base = import.meta.env.BASE_URL || '/';
    return base.endsWith('/') ? base + 'api' : base + '/api';
};

const API_BASE = getApiBase();

type Tab = 'profile' | 'account' | 'security' | 'preferences';

export function Settings() {
  const { t, language, setLanguage, isRTL } = useLanguage();
  const { isDarkMode, setDarkMode } = useTheme();
  const { user, updateProfile } = useAuth();
  const { activeMeter } = useMeters();
  const { serviceType, getUnit } = useService();
  
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [saveMsg, setSaveMsg] = useState('');

  // Password change state
  const [pwLoading, setPwLoading] = useState(false);
  const [pwStatus, setPwStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [pwMsg, setPwMsg] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });

  const [realConsumptions, setRealConsumptions] = useState<any[]>([]);
  const [dbTariffs, setDbTariffs] = useState<any[]>([]);
  const [isLoadingBills, setIsLoadingBills] = useState(false);

  useEffect(() => {
    const loadBillsData = async () => {
      if (!activeMeter?.meterNumber) return;
      setIsLoadingBills(true);
      try {
        const res = await fetchConsumptions(activeMeter.meterNumber);
        if (res.success) setRealConsumptions(res.consumptions);

        const tRes = await fetch(`${API_BASE}/admin.php?action=tariffs`);
        const tData = await tRes.json();
        if (tData.success) setDbTariffs(tData.tariffs);
      } catch (e) {
        console.error("Failed to load bills data", e);
      } finally {
        setIsLoadingBills(false);
      }
    };
    loadBillsData();
  }, [user, activeMeter]);

  const profileCompleteness = useMemo(() => {
    let score = 0;
    if (profile.name) score += 25;
    if (profile.email) score += 25;
    if (profile.phone) score += 25;
    if (profile.address) score += 25;
    return score;
  }, [profile]);

  const showFeedback = (setter: React.Dispatch<React.SetStateAction<'idle'|'success'|'error'>>, msgSetter: React.Dispatch<React.SetStateAction<string>>, status: 'success'|'error', msg: string) => {
    setter(status);
    msgSetter(msg);
    setTimeout(() => { setter('idle'); msgSetter(''); }, 4000);
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    const result = await updateProfile({ ...profile, id: user.id } as any);
    setIsSaving(false);
    if (result.success) {
      showFeedback(setSaveStatus, setSaveMsg, 'success', isRTL ? 'تم حفظ التغييرات بنجاح!' : 'Changes saved successfully!');
    } else {
      showFeedback(setSaveStatus, setSaveMsg, 'error', result.error || (isRTL ? 'فشل الحفظ' : 'Save failed'));
    }
  };

  const handleChangePassword = async () => {
    if (!user?.email || !user?.id) return;
    if (!passwords.current) {
      showFeedback(setPwStatus, setPwMsg, 'error', isRTL ? 'أدخل كلمة المرور الحالية' : 'Enter current password');
      return;
    }
    if (passwords.new.length < 6) {
      showFeedback(setPwStatus, setPwMsg, 'error', isRTL ? 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' : 'New password must be at least 6 characters');
      return;
    }
    if (passwords.new !== passwords.confirm) {
      showFeedback(setPwStatus, setPwMsg, 'error', isRTL ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
      return;
    }
    setPwLoading(true);
    try {
      const loginRes = await fetch(`${API_BASE}/auth.php?action=login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: passwords.current }),
      });
      const loginData = await loginRes.json();
      if (!loginData.success) {
        setPwLoading(false);
        showFeedback(setPwStatus, setPwMsg, 'error', isRTL ? 'كلمة المرور الحالية غير صحيحة' : 'Current password is incorrect');
        return;
      }

      const res = await fetch(`${API_BASE}/auth.php?action=updatePassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id, password: passwords.new }),
      });
      const data = await res.json();
      setPwLoading(false);
      if (data.success) {
        setPasswords({ current: '', new: '', confirm: '' });
        showFeedback(setPwStatus, setPwMsg, 'success', isRTL ? 'تم تغيير كلمة المرور بنجاح!' : 'Password changed successfully!');
      } else {
        showFeedback(setPwStatus, setPwMsg, 'error', data.message || (isRTL ? 'فشل تغيير كلمة المرور' : 'Password change failed'));
      }
    } catch {
      setPwLoading(false);
      showFeedback(setPwStatus, setPwMsg, 'error', isRTL ? 'خطأ في الاتصال بالخادم' : 'Network error');
    }
  };

  const sidebarItems = [
    { id: 'profile', icon: User, label: t('profile'), color: 'text-blue-500', bg: 'bg-blue-50' },
    { id: 'account', icon: CreditCard, label: t('accountInformation'), color: 'text-green-500', bg: 'bg-green-50' },
    { id: 'security', icon: Lock, label: isRTL ? 'الأمان' : 'Sécurité', color: 'text-red-500', bg: 'bg-red-50' },
    { id: 'preferences', icon: Globe, label: isRTL ? 'التفضيلات' : 'Préférences', color: 'text-purple-500', bg: 'bg-purple-50' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header with Glassmorphism */}
      <div className={cn(
        "glass rounded-3xl p-8 border-white/40 flex flex-col md:flex-row md:items-center justify-between gap-6",
        isRTL && "md:flex-row-reverse"
      )}>
        <div className={isRTL ? "text-right" : ""}>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t('settings')}
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            {isRTL ? 'قم بتخصيص تجربتك وإدارة بياناتك' : 'Personnalisez votre expérience et gérez vos données'}
          </p>
        </div>
        
        <div className="flex flex-col items-center md:items-end gap-2">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                {isRTL ? 'اكتمال الملف الشخصي' : 'Complétude du profil'}
            </div>
            <div className="flex items-center gap-3">
                <div className="w-48 h-2.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-1000 ease-out"
                        style={{ width: `${profileCompleteness}%` }}
                    />
                </div>
                <span className="text-sm font-bold text-blue-600">{profileCompleteness}%</span>
            </div>
        </div>
      </div>

      <div className={cn(
        "grid grid-cols-1 lg:grid-cols-4 gap-8",
        isRTL && "lg:flex-row-reverse"
      )}>
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1 space-y-2">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as Tab)}
              className={cn(
                "w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 group",
                activeTab === item.id 
                  ? "glass border-primary/20 shadow-lg text-primary translate-x-2" 
                  : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800",
                isRTL && (activeTab === item.id ? "-translate-x-2 translate-x-0" : "flex-row-reverse text-right")
              )}
            >
              <div className={cn(
                "p-2 rounded-xl transition-colors",
                activeTab === item.id ? item.bg : "bg-gray-100 dark:bg-gray-800"
              )}>
                <item.icon className={cn("w-5 h-5", activeTab === item.id ? item.color : "text-gray-400")} />
              </div>
              <span className="font-semibold">{item.label}</span>
              {activeTab === item.id && (
                <ChevronRight className={cn("w-4 h-4 ml-auto", isRTL && "mr-auto ml-0 rotate-180")} />
              )}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3">
          <div className="glass rounded-3xl p-8 border-white/40 shadow-xl min-h-[500px]">
            {activeTab === 'profile' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className={cn("flex items-center gap-3 border-b border-gray-100 dark:border-gray-800 pb-6 mb-6", isRTL && "flex-row-reverse")}>
                  <User className="w-6 h-6 text-blue-500" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('profile')}</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-semibold text-gray-600 dark:text-gray-400 block", isRTL && "text-right")}>{t('name')}</label>
                    <input 
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile({...profile, name: e.target.value})}
                      className={cn("w-full px-5 py-3 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all", isRTL && "text-right")}
                      dir={isRTL ? "rtl" : "ltr"}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-semibold text-gray-600 dark:text-gray-400 block", isRTL && "text-right")}>{t('email')}</label>
                    <input 
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({...profile, email: e.target.value})}
                      className={cn("w-full px-5 py-3 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all", isRTL && "text-right")}
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-semibold text-gray-600 dark:text-gray-400 block", isRTL && "text-right")}>{t('phone')}</label>
                    <input 
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({...profile, phone: e.target.value})}
                      className={cn("w-full px-5 py-3 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all", isRTL && "text-right")}
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-semibold text-gray-600 dark:text-gray-400 block", isRTL && "text-right")}>{t('address')}</label>
                    <input 
                      type="text"
                      value={profile.address}
                      onChange={(e) => setProfile({...profile, address: e.target.value})}
                      className={cn("w-full px-5 py-3 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all", isRTL && "text-right")}
                      dir={isRTL ? "rtl" : "ltr"}
                    />
                  </div>
                </div>

                {saveStatus !== 'idle' && (
                    <div className={cn(
                        "p-4 rounded-2xl flex items-center gap-3 animate-in zoom-in-95",
                        saveStatus === 'success' ? "bg-green-50 text-green-700 border border-green-100" : "bg-red-50 text-red-700 border border-red-100",
                        isRTL && "flex-row-reverse"
                    )}>
                        {saveStatus === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                        <span className="font-semibold text-sm">{saveMsg}</span>
                    </div>
                )}

                <div className={cn("pt-6 flex", isRTL && "justify-end")}>
                  <button 
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                    className="flex items-center gap-3 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    {isSaving ? (isRTL ? 'جاري الحفظ...' : 'Enregistrement...') : t('save')}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'account' && (
              <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                <div className={cn("flex items-center gap-3 border-b border-gray-100 dark:border-gray-800 pb-6 mb-6", isRTL && "flex-row-reverse")}>
                  <CreditCard className="w-6 h-6 text-green-500" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('accountInformation')}</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="glass bg-white/30 p-6 rounded-3xl border-white/20">
                    <h3 className={cn("text-xs font-bold text-gray-400 uppercase tracking-widest mb-4", isRTL && "text-right")}>{t('meterNumber')}</h3>
                    <div className={cn("text-2xl font-mono font-bold text-gray-900 dark:text-white", isRTL && "text-right")}>
                      {activeMeter?.meterNumber || '---- ---- ----'}
                    </div>
                  </div>
                  <div className="glass bg-white/30 p-6 rounded-3xl border-white/20">
                    <h3 className={cn("text-xs font-bold text-gray-400 uppercase tracking-widest mb-4", isRTL && "text-right")}>{t('customerNumber')}</h3>
                    <div className={cn("text-2xl font-mono font-bold text-gray-900 dark:text-white", isRTL && "text-right")}>
                      {activeMeter?.customerNumber || '---- ---- ----'}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                    <h3 className={cn("text-lg font-bold text-gray-900 dark:text-white", isRTL && "text-right")}>
                        {isRTL ? 'الميزات المفعلة' : 'Fonctionnalités activées'}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className={cn("flex items-center gap-3 p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-900/20 border border-blue-100/50", isRTL && "flex-row-reverse text-right")}>
                            <ShieldCheck className="w-5 h-5 text-blue-600" />
                            <span className="text-sm font-semibold">{isRTL ? 'حماية البيانات المتقدمة' : 'Protection avancée'}</span>
                        </div>
                        <div className={cn("flex items-center gap-3 p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-900/20 border border-purple-100/50", isRTL && "flex-row-reverse text-right")}>
                            <Bell className="w-5 h-5 text-purple-600" />
                            <span className="text-sm font-semibold">{isRTL ? 'تنبيهات الاستهلاك الذكية' : 'Alertes intelligentes'}</span>
                        </div>
                    </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className={cn("flex items-center gap-3 border-b border-gray-100 dark:border-gray-800 pb-6 mb-6", isRTL && "flex-row-reverse")}>
                  <Lock className="w-6 h-6 text-red-500" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('changePassword')}</h2>
                </div>

                <div className="space-y-6 max-w-md">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-semibold text-gray-600 dark:text-gray-400 block", isRTL && "text-right")}>{t('currentPassword')}</label>
                    <div className="relative">
                        <input 
                          type={showCurrent ? "text" : "password"}
                          value={passwords.current}
                          onChange={(e) => setPasswords({...passwords, current: e.target.value})}
                          className={cn("w-full px-5 py-3 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-red-500 outline-none transition-all", isRTL && "text-right")}
                          placeholder="••••••••"
                        />
                        <button onClick={() => setShowCurrent(!showCurrent)} className={cn("absolute top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600", isRTL ? "left-4" : "right-4")}>
                            {showCurrent ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className={cn("text-sm font-semibold text-gray-600 dark:text-gray-400 block", isRTL && "text-right")}>{t('newPassword')}</label>
                    <div className="relative">
                        <input 
                          type={showNew ? "text" : "password"}
                          value={passwords.new}
                          onChange={(e) => setPasswords({...passwords, new: e.target.value})}
                          className={cn("w-full px-5 py-3 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-red-500 outline-none transition-all", isRTL && "text-right")}
                          placeholder="••••••••"
                        />
                        <button onClick={() => setShowNew(!showNew)} className={cn("absolute top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600", isRTL ? "left-4" : "right-4")}>
                            {showNew ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className={cn("text-sm font-semibold text-gray-600 dark:text-gray-400 block", isRTL && "text-right")}>{t('confirmPassword')}</label>
                    <div className="relative">
                        <input 
                          type={showConfirm ? "text" : "password"}
                          value={passwords.confirm}
                          onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
                          className={cn("w-full px-5 py-3 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-red-500 outline-none transition-all", isRTL && "text-right")}
                          placeholder="••••••••"
                        />
                        <button onClick={() => setShowConfirm(!showConfirm)} className={cn("absolute top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600", isRTL ? "left-4" : "right-4")}>
                            {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                  </div>

                  {pwStatus !== 'idle' && (
                    <div className={cn(
                        "p-4 rounded-2xl flex items-center gap-3 animate-in slide-in-from-top-2",
                        pwStatus === 'success' ? "bg-green-50 text-green-700 border border-green-100" : "bg-red-50 text-red-700 border border-red-100",
                        isRTL && "flex-row-reverse"
                    )}>
                        {pwStatus === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                        <span className="font-semibold text-sm">{pwMsg}</span>
                    </div>
                  )}

                  <div className={cn("pt-4 flex", isRTL && "justify-end")}>
                    <button 
                      onClick={handleChangePassword}
                      disabled={pwLoading}
                      className="flex items-center gap-3 px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl shadow-lg shadow-red-200 transition-all active:scale-95 disabled:opacity-50"
                    >
                      {pwLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                      {pwLoading ? (isRTL ? 'جاري التغيير...' : 'En cours...') : t('changePassword')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className={cn("flex items-center gap-3 border-b border-gray-100 dark:border-gray-800 pb-6 mb-6", isRTL && "flex-row-reverse")}>
                  <Globe className="w-6 h-6 text-purple-500" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">{isRTL ? 'التفضيلات' : 'Préférences'}</h2>
                </div>

                <div className="space-y-8">
                  {/* Language Section */}
                  <div className="space-y-4">
                    <h3 className={cn("text-sm font-bold text-gray-400 uppercase tracking-widest", isRTL && "text-right")}>{t('language')}</h3>
                    <div className="flex flex-wrap gap-4">
                      <button 
                        onClick={() => { setLanguage('ar'); updateProfile({...user, language: 'ar'} as any); }}
                        className={cn(
                          "px-8 py-4 rounded-2xl font-bold transition-all duration-300",
                          language === 'ar' ? "bg-blue-600 text-white shadow-xl shadow-blue-200 scale-105" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                        )}
                      >
                        العربية
                      </button>
                      <button 
                        onClick={() => { setLanguage('fr'); updateProfile({...user, language: 'fr'} as any); }}
                        className={cn(
                          "px-8 py-4 rounded-2xl font-bold transition-all duration-300",
                          language === 'fr' ? "bg-blue-600 text-white shadow-xl shadow-blue-200 scale-105" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                        )}
                      >
                        Français
                      </button>
                    </div>
                  </div>

                  {/* Theme Section */}
                  <div className="space-y-4">
                    <h3 className={cn("text-sm font-bold text-gray-400 uppercase tracking-widest", isRTL && "text-right")}>{t('theme')}</h3>
                    <div className="flex flex-wrap gap-4">
                      <button 
                        onClick={() => { setDarkMode(false); updateProfile({...user, theme: 'light'} as any); }}
                        className={cn(
                          "flex items-center gap-3 px-8 py-4 rounded-2xl font-bold transition-all duration-300",
                          !isDarkMode ? "bg-yellow-500 text-white shadow-xl shadow-yellow-200 scale-105" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200",
                          isRTL && "flex-row-reverse"
                        )}
                      >
                        <Sun className="w-5 h-5" />
                        {t('lightMode')}
                      </button>
                      <button 
                        onClick={() => { setDarkMode(true); updateProfile({...user, theme: 'dark'} as any); }}
                        className={cn(
                          "flex items-center gap-3 px-8 py-4 rounded-2xl font-bold transition-all duration-300",
                          isDarkMode ? "bg-indigo-600 text-white shadow-xl shadow-indigo-200 scale-105" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200",
                          isRTL && "flex-row-reverse"
                        )}
                      >
                        <Moon className="w-5 h-5" />
                        {t('darkMode')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
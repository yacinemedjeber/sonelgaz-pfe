import React, { useState, useEffect, useRef } from 'react';
import { Bell, Calendar, ChevronDown, User, Languages, LogOut, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useDateRange, DateRangePreset } from '../../contexts/DateRangeContext';
import { ServiceSelector } from '../ui/ServiceSelector';
import { cn } from '../../lib/utils';
import { fetchNotifications, markNotificationAsRead } from '../../lib/api';

export function Topbar() {
  const { t, language, setLanguage, isRTL } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { dateRange, setDateRange, getDateRangeLabel } = useDateRange();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showDateRangeMenu, setShowDateRangeMenu] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const dateRangeRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (dateRangeRef.current && !dateRangeRef.current.contains(event.target as Node)) {
        setShowDateRangeMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const loadNotifications = async () => {
        if (!user?.id || user?.role === 'admin') return;
        try {
            const res = await fetchNotifications(user.id);
            if (res.success) {
                setNotifications(res.notifications);
                setUnreadCount(res.notifications.filter((n: any) => !n.is_read).length);
            }
        } catch (e) { console.error(e); }
    };
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000); // 30s check
    return () => clearInterval(interval);
  }, [user]);

  const handleNotifClick = async (notif: any) => {
    if (!notif.is_read) {
        try {
            await markNotificationAsRead(notif.id);
            setNotifications(notifications.map(n => n.id === notif.id ? { ...n, is_read: 1 } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (e) { console.error(e); }
    }
  };

  const getInitials = (fullName?: string) => {
    if (!fullName) return user?.initials || 'MY';
    const names = fullName.trim().split(' ').filter(Boolean);
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    } else if (names.length === 1) {
      return names[0].substring(0, 2).toUpperCase();
    }
    return user?.initials || 'MY';
  };


  const dateRangeOptions: { value: DateRangePreset; labelAr: string; labelFr: string }[] = [
    { value: 'last7days', labelAr: 'آخر 7 أيام', labelFr: 'Derniers 7 jours' },
    { value: 'last30days', labelAr: 'آخر 30 يومًا', labelFr: 'Derniers 30 jours' },
    { value: 'last90days', labelAr: 'آخر 90 يومًا', labelFr: 'Derniers 90 jours' },
    { value: 'thisMonth', labelAr: 'هذا الشهر', labelFr: 'Ce mois' },
    { value: 'lastMonth', labelAr: 'الشهر الماضي', labelFr: 'Mois dernier' },
    { value: 'last6months', labelAr: 'آخر 6 أشهر', labelFr: 'Derniers 6 mois' },
    { value: 'thisYear', labelAr: 'هذا العام', labelFr: 'Cette année' },
  ];

  return (
    <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="h-full px-3 lg:px-6 flex items-center justify-between gap-2 lg:gap-4">
        {/* Left Section: Service Selector & Date Range - Hidden for admin */}
        {user?.role !== 'admin' && (
          <div className={cn(
            "flex items-center gap-1.5 lg:gap-3 flex-shrink min-w-0",
            isRTL && "flex-row-reverse"
          )}>
            {/* Service Selector */}
            <ServiceSelector />

            {/* Date Range Quick Filter - Icon only on mobile, full on desktop */}
            <div className="relative -ms-1" ref={dateRangeRef}>
              <button 
                onClick={() => setShowDateRangeMenu(!showDateRangeMenu)}
                className={cn(
                  "flex items-center gap-1.5 lg:gap-2 px-2 lg:px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-all duration-200",
                  isRTL && "flex-row-reverse"
                )}
              >
                <Calendar className="w-4 h-4 text-[#4B5563] flex-shrink-0" />
                <span className="hidden sm:inline text-xs lg:text-sm font-medium text-[#1F2937] whitespace-nowrap">
                  {getDateRangeLabel(isRTL)}
                </span>
                <ChevronDown className="hidden sm:inline w-3.5 lg:w-4 h-3.5 lg:h-4 text-[#4B5563] flex-shrink-0" />
              </button>

              {showDateRangeMenu && (
                <div className={cn(
                  "absolute top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50",
                  isRTL ? "start-0" : "end-0"
                )}>
                  {dateRangeOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setDateRange(option.value);
                        setShowDateRangeMenu(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors duration-150",
                        isRTL ? "flex-row-reverse text-right" : "text-left",
                        dateRange === option.value && "bg-blue-50"
                      )}
                    >
                      <div className="w-4 h-4 flex items-center justify-center">
                        {dateRange === option.value && (
                          <Check className="w-4 h-4 text-[#008AC9]" />
                        )}
                      </div>
                      <span className={cn(
                        "text-sm flex-1",
                        dateRange === option.value ? "text-[#008AC9] font-medium" : "text-[#1F2937]"
                      )}>
                        {isRTL ? option.labelAr : option.labelFr}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty div for spacing when admin */}
        {user?.role === 'admin' && <div />}

        {/* Right Section: Language, Notifications, User */}
        <div className={cn(
          "flex items-center gap-1.5 lg:gap-3 flex-shrink-0",
          isRTL && "flex-row-reverse"
        )}>
          {/* Language Toggle - Icon only on mobile */}
          <button
            onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}
            className={cn(
              "flex items-center gap-1.5 lg:gap-2 px-2 lg:px-3 py-2 text-[#4B5563] hover:text-[#1F2937] hover:bg-gray-50 rounded-lg transition-all duration-200",
              isRTL && "flex-row-reverse"
            )}
            title={t('language')}
          >
            <Languages className="w-5 h-5 flex-shrink-0" />
            <span className="hidden sm:inline text-sm font-medium uppercase">{language}</span>
          </button>

          {/* Notifications - Hidden for admin */}
          {user?.role !== 'admin' && (
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-[#4B5563] hover:text-[#1F2937] hover:bg-gray-50 rounded-lg transition-all duration-200"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 end-1.5 w-2 h-2 bg-[#D32F2F] rounded-full animate-pulse"></span>
                )}
              </button>

              {showNotifications && (
                <div className={cn(
                  "absolute top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50",
                  isRTL ? "end-0" : "end-0"
                )}>
                  <div className={cn(
                    "px-4 py-2 border-b border-gray-100",
                    isRTL && "text-right"
                  )}>
                    <h3 className="font-semibold text-sm text-[#1F2937]">
                      {t('alerts')}
                    </h3>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-center text-sm text-gray-500">
                           {isRTL ? 'لا توجد تنبيهات حالياً' : 'Aucune alerte pour le moment'}
                        </div>
                    ) : notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => handleNotifClick(notif)}
                        className={cn(
                          'px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0 transition-colors duration-150',
                          !notif.is_read && 'bg-blue-50/50'
                        )}
                      >
                        <div className={cn(
                          "flex items-start gap-3",
                          isRTL && "flex-row-reverse text-right"
                        )}>
                          <div
                            className={cn(
                              'w-2 h-2 rounded-full mt-2',
                              !notif.is_read ? 'bg-[#1E88E5]' : 'bg-transparent'
                            )}
                          ></div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-[#1F2937] font-medium">
                                {isRTL ? notif.title_ar : notif.title_fr}
                            </p>
                            <p className="text-xs text-[#4B5563] mt-0.5">
                                {isRTL ? notif.message_ar : notif.message_fr}
                            </p>
                            <p className="text-[10px] text-gray-400 mt-1">
                                {new Date(notif.created_at).toLocaleString(isRTL ? 'ar-DZ' : 'fr-DZ')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className={cn(
                "flex items-center gap-2 py-1.5 hover:bg-gray-50 rounded-lg transition-all duration-200",
                isRTL ? "pe-3 ps-2" : "ps-3 pe-2"
              )}
            >
              <div className="w-8 h-8 bg-gradient-to-br from-[#008AC9] to-[#00A651] rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-semibold">{getInitials(user?.name)}</span>
              </div>
              <ChevronDown className="w-4 h-4 text-[#4B5563]" />
            </button>

            {showUserMenu && (
              <div className={cn(
                "absolute top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 py-2",
                isRTL ? "start-0" : "end-0"
              )}>
                <div className={cn(
                  "px-4 py-3 border-b border-gray-100",
                  isRTL && "text-right"
                )}>
                  <p className="font-semibold text-sm text-[#1F2937]">
                    {user?.name || (isRTL ? 'مجبر ياسين' : 'Medjeber Yassine')}
                  </p>
                  <p className="text-xs text-[#4B5563] mt-0.5">
                    {user?.email || 'medjeber.yassine@example.com'}
                  </p>
                </div>
                {user?.role !== 'admin' && (
                  <Link 
                    to="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors duration-150",
                      isRTL ? "flex-row-reverse text-right" : "text-left"
                    )}
                  >
                    <User className="w-4 h-4 text-[#4B5563]" />
                    <span className="text-sm text-[#1F2937]">{t('profile')}</span>
                  </Link>
                )}
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                    navigate('/login');
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors duration-150",
                    isRTL ? "flex-row-reverse text-right" : "text-left"
                  )}
                >
                  <LogOut className="w-4 h-4 text-[#4B5563]" />
                  <span className="text-sm text-[#1F2937]">
                    {isRTL ? 'تسجيل الخروج' : 'Déconnexion'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
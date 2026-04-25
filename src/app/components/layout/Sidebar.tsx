import React from 'react';
import { Link, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Activity,
  FileText,
  Calculator,
  BarChart3,
  Lightbulb,
  Settings,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { cn } from '../../lib/utils';
import { SonelgazLogo } from '../branding/SonelgazLogo';

interface SidebarProps {
  userRole?: 'user' | 'admin';
}

export function Sidebar({ userRole = 'user' }: SidebarProps) {
  const { t, isRTL } = useLanguage();
  const location = useLocation();

  // Admin sees only admin pages
  const adminMenuItems = [
    { path: '/admin', label: t('admin'), icon: ShieldCheck },
    { path: '/admin/system-status', label: t('systemStatus') || 'حالة النظام / État du Système', icon: Activity },
  ];

  // Regular users see all regular pages (no admin page)
  const userMenuItems = [
    { path: '/', label: t('dashboard'), icon: LayoutDashboard },
    { path: '/consumption', label: t('consumption'), icon: Activity },
    { path: '/meters', label: t('meters') || 'العدادات', icon: Activity },
    { path: '/bill', label: t('bill'), icon: FileText },
    { path: '/bill-calculator', label: t('billCalculator'), icon: Calculator },
    { path: '/comparison', label: t('comparison'), icon: BarChart3 },
    { path: '/tips', label: t('tips'), icon: Lightbulb },
    { path: '/complaints', label: t('complaints'), icon: MessageSquare },
    { path: '/settings', label: t('settings'), icon: Settings },
  ];

  const menuItems = userRole === 'admin' ? adminMenuItems : userMenuItems;

  const isActive = (path: string) => {
    if (path === '/' || path === '/admin') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="w-64 bg-white border-e border-gray-200 h-screen sticky top-0 flex flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <div className={cn("flex items-center gap-3 w-full", isRTL && "flex-row-reverse")}>
          <SonelgazLogo variant="icon" className="w-10 h-10 flex-shrink-0" />
          <div className={cn("flex flex-col", isRTL && "items-end")}>
            <span className="font-bold text-base text-[#008AC9] leading-tight">
              {isRTL ? 'سونلغاز' : 'Sonelgaz'}
            </span>
            <span className="text-[9px] text-[#4B5563] leading-tight font-medium">
              {t('wilayaSubtitle')}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                    'group relative',
                    isRTL && 'flex-row-reverse text-right',
                    active
                      ? 'bg-[#008AC9] text-white shadow-sm'
                      : 'text-[#4B5563] hover:bg-gray-50 hover:text-[#1F2937]'
                  )}
                >
                  {/* Active indicator */}
                  {active && (
                    <div className={cn(
                      "absolute w-1 h-8 bg-white/30 rounded-full",
                      isRTL ? "right-0" : "left-0"
                    )} />
                  )}
                  <Icon className={cn(
                    "w-5 h-5 flex-shrink-0 transition-transform duration-200",
                    !active && "group-hover:scale-110"
                  )} />
                  <span className="font-medium text-sm">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className={cn(
        "px-4 py-3 border-t border-gray-200",
        isRTL && "text-right"
      )}>
        <p className="text-[10px] text-[#4B5563] leading-tight">
          {t('copyright')}
        </p>
      </div>
    </aside>
  );
}
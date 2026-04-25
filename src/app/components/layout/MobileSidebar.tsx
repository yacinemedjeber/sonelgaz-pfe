import React from 'react';
import { Link, useLocation } from 'react-router';
import { X, LayoutDashboard, Activity, FileText, Calculator, BarChart3, Lightbulb, Settings, ShieldCheck, MessageSquare } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { cn } from '../../lib/utils';
import { SonelgazLogo } from '../branding/SonelgazLogo';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userRole?: 'user' | 'admin';
}

export function MobileSidebar({ isOpen, onClose, userRole = 'user' }: MobileSidebarProps) {
  const { t, isRTL } = useLanguage();
  const location = useLocation();

  // Admin sees only admin pages
  const adminMenuItems = [
    { path: '/admin', label: t('admin'), icon: ShieldCheck },
    { path: '/admin/system-status', label: t('systemStatus') || 'حالة النظام / État du Système', icon: Activity },
    { path: '/settings', label: t('settings'), icon: Settings },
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

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-[45] lg:hidden" onClick={onClose}></div>

      {/* Sidebar */}
      <aside className={cn(
        'fixed top-0 bottom-0 w-72 bg-white z-[50] lg:hidden transition-transform duration-300',
        isRTL ? 'end-0' : 'start-0',
        isOpen ? 'translate-x-0' : (isRTL ? 'translate-x-full' : '-translate-x-full')
      )}>
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200">
          <div className={cn("flex items-center gap-3", isRTL && "flex-row-reverse")}>
            <SonelgazLogo variant="icon" className="w-8 h-8 flex-shrink-0" />
            <div className={cn("flex flex-col", isRTL && "items-end")}>
              <span className="font-bold text-sm text-[#008AC9] leading-tight">
                {isRTL ? 'سونلغاز' : 'Sonelgaz'}
              </span>
              <span className="text-[8px] text-[#4B5563] leading-tight font-medium">
                {isRTL ? 'ولاية المدية' : 'Médéa'}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-[#4B5563]" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="px-3 py-4 overflow-y-auto h-[calc(100%-4rem)]">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={onClose}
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
      </aside>
    </>
  );
}
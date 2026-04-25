import React, { useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';
import { MobileSidebar } from '../components/layout/MobileSidebar';
import { Menu } from 'lucide-react';
import { SonelgazLogo } from '../components/branding/SonelgazLogo';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';

export function MainLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isRTL } = useLanguage();
  const { user } = useAuth();

  return (
    <div className="flex h-screen bg-[#F6F8FB]">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar userRole={user?.role || 'user'} />
      </div>

      {/* Mobile Sidebar */}
      <MobileSidebar 
        isOpen={mobileMenuOpen} 
        onClose={() => setMobileMenuOpen(false)} 
        userRole={user?.role || 'user'} 
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header with Menu & Logo */}
        <div className="lg:hidden h-14 bg-white border-b border-gray-200 flex items-center px-4">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Menu className="w-6 h-6 text-[#1F2937]" />
          </button>
          <div className={cn("flex items-center gap-2 ms-3", isRTL && "flex-row-reverse")}>
            <SonelgazLogo variant="icon" className="w-8 h-8" />
            <span className="font-bold text-base text-[#008AC9]">
              {isRTL ? 'سونلغاز' : 'Sonelgaz'}
            </span>
          </div>
        </div>

        {/* Topbar - Always visible */}
        <Topbar />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-[1400px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
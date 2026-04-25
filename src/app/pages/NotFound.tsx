import React from 'react';
import { Link } from 'react-router';
import { Home, AlertCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function NotFound() {
  const { isRTL } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F6F8FB] via-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-6">
          <AlertCircle className="w-12 h-12 text-[#D32F2F]" />
        </div>
        <h1 className="text-6xl font-bold text-[#1F2937] mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-[#1F2937] mb-3">
          {isRTL ? 'الصفحة غير موجودة' : 'Page non trouvée'}
        </h2>
        <p className="text-[#6B7280] mb-8 max-w-md">
          {isRTL
            ? 'عذرًا، الصفحة التي تبحث عنها غير موجودة أو تم نقلها.'
            : 'Désolé, la page que vous recherchez n\'existe pas ou a été déplacée.'}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#1E88E5] text-white rounded-lg hover:bg-[#1565C0] transition-colors font-semibold"
        >
          <Home className="w-5 h-5" />
          {isRTL ? 'العودة للرئيسية' : 'Retour à l\'accueil'}
        </Link>
      </div>
    </div>
  );
}

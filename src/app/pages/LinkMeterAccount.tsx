import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Activity, Key, CheckCircle, AlertCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { SonelgazLogo } from '../components/branding/SonelgazLogo';
import { cn } from '../lib/utils';

export function LinkMeterAccount() {
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    meterNumber: '',
    customerNumber: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulate API call
    setTimeout(() => {
      if (formData.meterNumber.length < 8) {
        setError(
          isRTL
            ? 'رقم العداد غير صحيح. يجب أن يكون 8 أرقام على الأقل.'
            : 'Numéro de compteur invalide. Minimum 8 chiffres requis.'
        );
        setIsLoading(false);
      } else {
        // Success - navigate to dashboard
        navigate('/');
      }
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F6F8FB] via-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Logo & Title */}
          <div className={cn('text-center mb-8', isRTL && 'text-right')}>
            <div className="flex justify-center mb-4">
              <SonelgazLogo variant="icon" className="w-16 h-16" />
            </div>
            <h1 className="text-2xl font-bold text-[#1F2937] mb-2">
              {isRTL ? 'ربط حسابك بالعداد' : 'Associez votre compteur'}
            </h1>
            <p className="text-sm text-[#4B5563] font-medium">
              {isRTL
                ? 'أدخل رقم العداد ورقم الزبون لربط حسابك'
                : 'Entrez votre numéro de compteur et client'}
            </p>
          </div>

          {/* Info Banner */}
          <div className={cn(
            'bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6',
            isRTL && 'text-right'
          )}>
            <div className={cn('flex gap-3', isRTL && 'flex-row-reverse')}>
              <Activity className="w-5 h-5 text-[#008AC9] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-[#1F2937] font-medium">
                  {isRTL ? 'أين أجد هذه المعلومات؟' : 'Où trouver ces informations ?'}
                </p>
                <p className="text-xs text-[#4B5563] mt-1">
                  {isRTL
                    ? 'تجد رقم العداد ورقم الزبون على فاتورتك الشهرية'
                    : 'Ces numéros se trouvent sur votre facture mensuelle'}
                </p>
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Meter Number */}
            <div>
              <label
                className={cn(
                  'block text-sm font-medium text-[#1F2937] mb-2',
                  isRTL && 'text-right'
                )}
              >
                {isRTL ? 'رقم العداد' : 'Numéro de compteur'}
                <span className="text-[#D32F2F] ms-1">*</span>
              </label>
              <div className="relative">
                <Activity
                  className={cn(
                    'absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#4B5563]',
                    isRTL ? 'right-3' : 'left-3'
                  )}
                />
                <input
                  type="text"
                  value={formData.meterNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, meterNumber: e.target.value })
                  }
                  className={cn(
                    'w-full py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all',
                    isRTL ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4'
                  )}
                  placeholder={isRTL ? '12345678' : '12345678'}
                  required
                />
              </div>
            </div>

            {/* Customer Number */}
            <div>
              <label
                className={cn(
                  'block text-sm font-medium text-[#1F2937] mb-2',
                  isRTL && 'text-right'
                )}
              >
                {isRTL ? 'رقم الزبون' : 'Numéro client'}
                <span className="text-[#D32F2F] ms-1">*</span>
              </label>
              <div className="relative">
                <Key
                  className={cn(
                    'absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#4B5563]',
                    isRTL ? 'right-3' : 'left-3'
                  )}
                />
                <input
                  type="text"
                  value={formData.customerNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, customerNumber: e.target.value })
                  }
                  className={cn(
                    'w-full py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all',
                    isRTL ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4'
                  )}
                  placeholder={isRTL ? '987654321' : '987654321'}
                  required
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className={cn(
                'bg-red-50 border border-red-200 rounded-xl p-4',
                isRTL && 'text-right'
              )}>
                <div className={cn('flex gap-2', isRTL && 'flex-row-reverse')}>
                  <AlertCircle className="w-5 h-5 text-[#D32F2F] flex-shrink-0" />
                  <p className="text-sm text-[#D32F2F]">{error}</p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={cn(
                'w-full bg-gradient-to-r from-[#008AC9] to-[#006FA1] text-white py-3 rounded-xl font-semibold transition-all',
                isLoading
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:shadow-lg active:scale-[0.98]'
              )}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {isRTL ? 'جاري الربط...' : 'Connexion en cours...'}
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  {isRTL ? 'ربط الحساب' : 'Associer le compte'}
                </span>
              )}
            </button>
          </form>

          {/* Skip Link */}
          <button
            onClick={() => navigate('/')}
            className={cn(
              'w-full text-center text-sm text-[#4B5563] hover:text-[#1F2937] mt-4',
              isRTL && 'text-right'
            )}
          >
            {isRTL ? 'تخطي هذه الخطوة (يمكنك الربط لاحقًا)' : 'Passer cette étape (à faire plus tard)'}
          </button>
        </div>
      </div>
    </div>
  );
}

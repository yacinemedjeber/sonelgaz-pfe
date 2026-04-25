import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import { Loader2, AlertCircle } from 'lucide-react';
import { SonelgazLogo } from '../components/branding/SonelgazLogo';

export function Login() {
  const { t, isRTL, language, setLanguage } = useLanguage();
  const { login, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Validate inputs
    if (!email || !password) {
      setIsLoading(false);
      setError(isRTL ? 'الرجاء إدخال البريد الإلكتروني وكلمة المرور' : 'Veuillez entrer email et mot de passe');
      return;
    }

    // Attempt login
    const result = await login(email, password);
    
    if (!result.success) {
      setIsLoading(false);
      setError(isRTL ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة' : 'Email ou mot de passe incorrect');
    }
    // If successful, onAuthStateChanged in AuthContext will update the state and the local useEffect will redirect based on assigned role.
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F6F8FB] via-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Language Toggle */}
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}
            className="px-4 py-2 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm text-sm font-medium text-[#1F2937] hover:bg-white transition-colors"
          >
            {language === 'ar' ? 'Français' : 'العربية'}
          </button>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Logo & Title */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <SonelgazLogo variant="icon" className="w-16 h-16" />
            </div>
            <h1 className={cn(
              "text-2xl font-bold text-[#1F2937] mb-2",
              isRTL && "font-arabic"
            )}>
              {isRTL ? 'تسجيل الدخول' : 'Connexion'}
            </h1>
            <p className={cn(
              "text-sm text-[#6B7280] font-medium",
              isRTL && "font-arabic"
            )}>
              {t('wilayaSubtitle')}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className={cn(
              "mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3",
              isRTL && "flex-row-reverse"
            )}>
              <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <label className={cn(
                "block text-sm font-medium text-[#1F2937] mb-2",
                isRTL && "text-right font-arabic"
              )}>
                {t('email')} <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cn(
                  "w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#008AC9] focus:border-transparent outline-none transition-all",
                  isRTL && "text-right font-arabic"
                )}
                placeholder={isRTL ? 'example@email.com' : 'votre@email.com'}
                dir={isRTL ? "rtl" : "ltr"}
                required
              />
            </div>

            {/* Password */}
            <div>
              <label className={cn(
                "block text-sm font-medium text-[#1F2937] mb-2",
                isRTL && "text-right font-arabic"
              )}>
                {t('password')} <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={cn(
                  "w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#008AC9] focus:border-transparent outline-none transition-all",
                  isRTL && "text-right font-arabic"
                )}
                placeholder="••••••••"
                dir={isRTL ? "rtl" : "ltr"}
                required
              />
            </div>

            {/* Forgot Password Link */}
            <div className={cn(
              "text-right",
              isRTL && "text-left"
            )}>
              <Link
                to="/forgot-password"
                className={cn(
                  "text-sm text-[#008AC9] hover:text-[#006FA1] font-medium transition-colors",
                  isRTL && "font-arabic"
                )}
              >
                {isRTL ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={cn(
                "w-full bg-[#008AC9] text-white py-3 rounded-lg font-semibold hover:bg-[#006FA1] transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6",
                isRTL && "flex-row-reverse font-arabic"
              )}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{isRTL ? 'جاري التحميل...' : 'Chargement...'}</span>
                </>
              ) : (
                <span>{isRTL ? 'تسجيل الدخول' : 'Se connecter'}</span>
              )}
            </button>
          </form>

          {/* Register Link */}
          <p className={cn(
            "text-center text-sm text-[#6B7280] mt-6",
            isRTL && "font-arabic"
          )}>
            {isRTL ? 'ليس لديك حساب؟ ' : 'Pas de compte ? '}
            <Link
              to="/register"
              className="text-[#008AC9] hover:text-[#006FA1] font-semibold transition-colors"
            >
              {isRTL ? 'سجل الآن' : 'Inscrivez-vous'}
            </Link>
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-[#6B7280] mt-6">
          © 2026 Sonelgaz Distribution – Médéا
        </p>
      </div>
    </div>
  );
}
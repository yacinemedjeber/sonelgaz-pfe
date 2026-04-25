import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Mail, ArrowLeft, CheckCircle, Lock, Eye, EyeOff, AlertCircle, Loader2, KeyRound } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { SonelgazLogo } from '../components/branding/SonelgazLogo';
import { cn } from '../lib/utils';

const API_BASE = import.meta.env.BASE_URL + 'api';

type Step = 'email' | 'code' | 'newPassword' | 'done';

export function ForgotPassword() {
  const { t, isRTL, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ── Step 1: Request Reset ──
  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/reset_password.php?action=requestReset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setLoading(false);

      if (data.success) {
        if (!data.mail_sent) {
          setError(
            isRTL
              ? `فشل إرسال الإيميل: ${data.mail_error || 'خطأ غير معروف'}`
              : `Failed to send email: ${data.mail_error || 'Unknown error'}`
          );
          return;
        }
        setStep('code');
      } else {
        setError(data.message || (isRTL ? 'فشل الإرسال' : 'Request failed'));
      }
    } catch {
      setLoading(false);
      setError(isRTL ? 'خطأ في الاتصال بالخادم' : 'Network error');
    }
  };

  // ── Step 2: Verify Code ──
  const handleCodeChange = (idx: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...code];
    next[idx] = val.slice(0, 1);
    setCode(next);
    if (val && idx < 5) {
      (document.getElementById(`rp-code-${idx + 1}`) as HTMLInputElement)?.focus();
    }
  };

  const handleCodeKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[idx] && idx > 0) {
      (document.getElementById(`rp-code-${idx - 1}`) as HTMLInputElement)?.focus();
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const token = code.join('');
    if (token.length !== 6) {
      setError(isRTL ? 'أدخل الرمز المكون من 6 أرقام' : 'Enter the 6-digit code');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reset_password.php?action=verifyToken`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token }),
      });
      const data = await res.json();
      setLoading(false);
      if (data.success) {
        setStep('newPassword');
      } else {
        setError(
          isRTL ? 'الرمز غير صحيح أو انتهت صلاحيته' : 'Invalid or expired code'
        );
      }
    } catch {
      setLoading(false);
      setError(isRTL ? 'خطأ في الاتصال بالخادم' : 'Network error');
    }
  };

  // ── Step 3: Update Password ──
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError(isRTL ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError(isRTL ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reset_password.php?action=updatePassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token: code.join(''), password }),
      });
      const data = await res.json();
      setLoading(false);
      if (data.success) {
        setStep('done');
        setTimeout(() => navigate('/login'), 3000);
      } else {
        setError(data.message || (isRTL ? 'فشل تحديث كلمة المرور' : 'Update failed'));
      }
    } catch {
      setLoading(false);
      setError(isRTL ? 'خطأ في الاتصال بالخادم' : 'Network error');
    }
  };

  const ErrorBox = ({ msg }: { msg: string }) => (
    <div className={cn('mb-5 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2', isRTL && 'flex-row-reverse')}>
      <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-red-600 whitespace-pre-line">{msg}</p>
    </div>
  );

  const ProgressDots = () => {
    const steps: Step[] = ['email', 'code', 'newPassword', 'done'];
    const current = steps.indexOf(step);
    return (
      <div className="flex justify-center gap-2 mb-6">
        {steps.map((s, i) => (
          <div
            key={s}
            className={cn(
              'h-2 rounded-full transition-all duration-300',
              i <= current ? 'bg-[#008AC9] w-6' : 'bg-gray-200 w-2'
            )}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F6F8FB] via-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Language Toggle */}
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}
            className="px-4 py-2 bg-white rounded-lg shadow-sm text-sm font-medium text-[#6B7280] hover:text-[#1F2937] transition-colors"
          >
            {language === 'ar' ? 'Français' : 'العربية'}
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <ProgressDots />

          {/* ── STEP: email ── */}
          {step === 'email' && (
            <>
              <div className={cn('text-center mb-8', isRTL && 'text-right')}>
                <div className="flex justify-center mb-4">
                  <SonelgazLogo variant="icon" className="w-16 h-16" />
                </div>
                <h1 className="text-2xl font-bold text-[#1F2937] mb-2">{t('resetPassword')}</h1>
                <p className="text-sm text-[#4B5563] font-medium">
                  {isRTL ? 'أدخل بريدك الإلكتروني لإعادة تعيين كلمة المرور' : 'Entrez votre email pour réinitialiser'}
                </p>
              </div>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleRequestReset} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-2">{t('email')}</label>
                  <div className="relative">
                    <Mail className={cn('absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]', isRTL ? 'right-3' : 'left-3')} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={cn('w-full py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all', isRTL ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4')}
                      placeholder={isRTL ? 'example@email.com' : 'votre@email.com'}
                      dir="ltr"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#008AC9] text-white py-3 rounded-xl font-semibold hover:bg-[#006FA1] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 className="w-5 h-5 animate-spin" /><span>{isRTL ? 'جاري الإرسال...' : 'Envoi...'}</span></> : t('sendResetLink')}
                </button>
              </form>

              <div className="text-center mt-6">
                <Link to="/login" className={cn('inline-flex items-center gap-2 text-sm text-[#6B7280] hover:text-[#1F2937] font-medium', isRTL && 'flex-row-reverse')}>
                  <ArrowLeft className="w-4 h-4" />
                  {t('backToLogin')}
                </Link>
              </div>
            </>
          )}

          {/* ── STEP: code ── */}
          {step === 'code' && (
            <>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#008AC9]/10 mb-4">
                  <KeyRound className="w-8 h-8 text-[#008AC9]" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  {isRTL ? 'أدخل رمز التحقق' : 'Entrez le code de vérification'}
                </h2>
                <p className="text-sm text-gray-500">
                  {isRTL ? `تم إرسال رمز إلى ${email}` : `Code envoyé à ${email}`}
                </p>
              </div>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleVerifyCode}>
                <div className="flex gap-2 justify-center mb-6" dir="ltr">
                  {code.map((digit, i) => (
                    <input
                      key={i}
                      id={`rp-code-${i}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleCodeChange(i, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(i, e)}
                      className="w-12 h-12 text-center text-xl font-bold border-2 border-gray-300 rounded-lg focus:border-[#008AC9] focus:ring-2 focus:ring-[#008AC9]/20 outline-none transition-all"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading || code.join('').length !== 6}
                  className="w-full py-3 bg-[#008AC9] text-white rounded-xl font-semibold hover:bg-[#006FA1] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mb-3"
                >
                  {loading ? <><Loader2 className="w-5 h-5 animate-spin" /><span>{isRTL ? 'جاري التحقق...' : 'Vérification...'}</span></> : (isRTL ? 'تأكيد' : 'Confirmer')}
                </button>

                <button type="button" onClick={() => { setStep('email'); setCode(['','','','','','']); setError(''); }}
                  className="w-full py-2 text-sm text-[#6B7280] hover:text-[#1F2937] transition-colors">
                  {isRTL ? '← إعادة إرسال الرمز' : '← Renvoyer le code'}
                </button>
              </form>
            </>
          )}

          {/* ── STEP: newPassword ── */}
          {step === 'newPassword' && (
            <>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                  <Lock className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  {isRTL ? 'كلمة مرور جديدة' : 'Nouveau mot de passe'}
                </h2>
                <p className="text-sm text-gray-500">
                  {isRTL ? 'أدخل كلمة مرور قوية جديدة' : 'Entrez un nouveau mot de passe fort'}
                </p>
              </div>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleUpdatePassword} className="space-y-4">
                {/* New Password */}
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-2">
                    {isRTL ? 'كلمة المرور الجديدة' : 'Nouveau mot de passe'}
                  </label>
                  <div className="relative">
                    <Lock className={cn('absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]', isRTL ? 'right-3' : 'left-3')} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={cn('w-full py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008AC9] transition-all', isRTL ? 'pr-11 pl-12' : 'pl-11 pr-12')}
                      placeholder="••••••••"
                      required
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className={cn('absolute top-1/2 -translate-y-1/2 text-[#6B7280]', isRTL ? 'left-3' : 'right-3')}>
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-2">
                    {isRTL ? 'تأكيد كلمة المرور' : 'Confirmer le mot de passe'}
                  </label>
                  <div className="relative">
                    <Lock className={cn('absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]', isRTL ? 'right-3' : 'left-3')} />
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={cn('w-full py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008AC9] transition-all', isRTL ? 'pr-11 pl-12' : 'pl-11 pr-12')}
                      placeholder="••••••••"
                      required
                    />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                      className={cn('absolute top-1/2 -translate-y-1/2 text-[#6B7280]', isRTL ? 'left-3' : 'right-3')}>
                      {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-[#008AC9] text-white rounded-xl font-semibold hover:bg-[#006FA1] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? <><Loader2 className="w-5 h-5 animate-spin" /><span>{isRTL ? 'جاري التحديث...' : 'Mise à jour...'}</span></> : (isRTL ? 'تحديث كلمة المرور' : 'Mettre à jour')}
                </button>
              </form>
            </>
          )}

          {/* ── STEP: done ── */}
          {step === 'done' && (
            <div className="text-center py-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
                <CheckCircle className="w-12 h-12 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-[#1F2937] mb-3">
                {isRTL ? 'تم تغيير كلمة المرور!' : 'Mot de passe modifié !'}
              </h2>
              <p className="text-sm text-[#6B7280] mb-6">
                {isRTL ? 'سيتم تحويلك إلى صفحة تسجيل الدخول...' : 'Redirection vers la connexion...'}
              </p>
              <div className="flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#008AC9]" />
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-[#6B7280] mt-6">
          {isRTL
            ? '© 2026 منصة تتبع استهلاك الكهرباء. جميع الحقوق محفوظة.'
            : '© 2026 Plateforme Électricité. Tous droits réservés.'}
        </p>
      </div>
    </div>
  );
}
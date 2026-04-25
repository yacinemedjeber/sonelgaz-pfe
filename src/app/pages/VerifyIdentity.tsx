import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Shield, CheckCircle, AlertCircle, Mail, Camera, CreditCard, FileText, X, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

type DocumentType = 'id-card' | 'driver-license' | 'passport';

export function VerifyIdentity() {
  const { t, isRTL } = useLanguage();
  const { user, sendVerificationCode, verifyCode, verifyDocument, saveRejectedInfo } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'code' | 'correction' | 'document' | 'success'>(
    user?.identity_status === 'rejected' ? 'correction' : 'code'
  );
  const [verificationCode, setVerificationCode] = useState(['', '', '', '', '', '']);
  const [selectedDocumentType, setSelectedDocumentType] = useState<DocumentType | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'scanning' | 'done'>('idle');

  // State for correction step
  const [nin, setNin] = useState(user?.nin || '');
  const [correctionMeters, setCorrectionMeters] = useState(
    user?.meters && user.meters.length > 0 
      ? user.meters.map(m => ({
          meterNumber: m.meterNumber,
          customerNumber: m.customerNumber,
          serviceType: m.serviceType
        }))
      : [{ meterNumber: '', customerNumber: '', serviceType: 'electricity' }]
  );

  useEffect(() => {
    // If there is no user or no email, the session is corrupted or unauthorized.
    if (!user || !user.email) {
      navigate('/login');
      return;
    }
    
    if (user?.id && step === 'code' && !codeSent && !loading) {
      triggerSendCode();
    }
    
    // If we're in correction step, make sure we have the latest data pre-filled if it was empty
    if (step === 'correction' && user?.meters && correctionMeters.length === 1 && !correctionMeters[0].meterNumber) {
        setCorrectionMeters(user.meters.map(m => ({
            meterNumber: m.meterNumber,
            customerNumber: m.customerNumber,
            serviceType: m.serviceType
        })));
        if (user.nin) setNin(user.nin);
    }
  }, [user, step, codeSent, loading, navigate]);

  const triggerSendCode = async () => {
    if (!user) return;
    setLoading(true);
    setCodeSent(false);
    setError('');
    
    const result = await sendVerificationCode(user.id);
    setLoading(false);
    
    if (result.success && result.mail_sent !== false) {
      setCodeSent(true);
    } else {
      setError(result.mail_error || result.error || (isRTL ? 'فشل إرسال رمز التحقق' : 'Failed to send verification code'));
    }
    
    if (result._debug_code) {
       console.log("Verification Code (Debug mode):", result._debug_code);
    }
  };

  // Handle verification code input
  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value.slice(0, 1);
    }

    if (!/^\d*$/.test(value)) {
      return;
    }

    const newCode = [...verificationCode];
    newCode[index] = value;
    setVerificationCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`code-${index + 1}`);
      if (nextInput) {
        (nextInput as HTMLInputElement).focus();
      }
    }
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !verificationCode[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`);
      if (prevInput) {
        (prevInput as HTMLInputElement).focus();
      }
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const code = verificationCode.join('');
    if (code.length !== 6) {
      setError(isRTL ? 'يرجى إدخال الرمز المكون من 6 أرقام' : 'Veuillez entrer le code à 6 chiffres');
      return;
    }

    if (!user) {
      navigate('/login');
      return;
    }

    setLoading(true);
    
    const result = await verifyCode(user.id, code);
    setLoading(false);

    if (result.success) {
      // Go to document step (or correction if we chose to, but originally it goes to success)
      // Since it's standard registration, they go to success.
      setStep('success');
      setError(isRTL ? 'تم التحقق من بريدك الإلكتروني بنجاح!' : 'Votre email a été vérifié avec succès !');
      setTimeout(() => navigate('/'), 2000);
    } else {
      setError(result.error || (isRTL ? 'الرمز غير صحيح' : 'Code invalide'));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError(isRTL ? 'حجم الملف كبير جداً. الحد الأقصى 5 ميجابايت' : 'Fichier trop volumineux. Maximum 5 Mo');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        setError('');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setUploadedImage(null);
    setError('');
  };

  const handleVerifyDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedDocumentType) {
      setError(isRTL ? 'يرجى اختيار نوع الوثيقة' : 'Veuillez sélectionner le type de document');
      return;
    }

    if (!uploadedImage) {
      setError(isRTL ? 'يرجى تحميل صورة الوثيقة' : 'Veuillez télécharger une photo du document');
      return;
    }

    if (!user) {
      navigate('/login');
      return;
    }

    setLoading(true);
    setVerifyStatus('scanning');

    const result = await verifyDocument(user.id, uploadedImage, selectedDocumentType);

    setLoading(false);
    setVerifyStatus('done');

    if (result.success) {
      setStep('success');
      // Store the message to display on the success screen
      setError(result.message); 
      setTimeout(() => navigate('/'), 4000);
    } else {
      // Build a detailed, user-friendly error message
      let msg = result.error || (isRTL ? 'فشل التحقق من الهوية' : 'Identity verification failed');

      if (result.nin_found) {
        msg += isRTL
          ? `\nالرقم المقروء من الوثيقة: ${result.nin_found}`
          : `\nNIN read from document: ${result.nin_found}`;
      } else if (result.nin_match === false && !result.nin_found) {
        msg = isRTL
          ? 'لم نتمكن من قراءة رقم التعريف الوطني من الصورة. يرجى التأكد من وضوح الصورة وظهور الرقم بشكل كامل.'
          : 'Could not read the NIN from the image. Please ensure the photo is clear and the NIN is fully visible.';
      }

      setError(msg);
      setVerifyStatus('idle');
    }
  };

  const handleResendCode = async () => {
    setVerificationCode(['', '', '', '', '', '']);
    await triggerSendCode();
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (nin.length < 10) {
      setError(isRTL ? 'رقم التعريف الوطني غير صحيح' : 'Le NIN est incorrect');
      return;
    }

    if (correctionMeters.some(m => !m.meterNumber)) {
      setError(isRTL ? 'يرجى إدخال رقم العداد' : 'Veuillez entrer le numéro du compteur');
      return;
    }

    if (correctionMeters.some(m => !m.customerNumber)) {
      setError(isRTL ? 'يرجى إدخال رقم الزبون' : 'Veuillez entrer le numéro client');
      return;
    }

    setLoading(true);
    try {
      const result = await saveRejectedInfo({
          id: user!.id,
          nin,
          meters: correctionMeters
      });
      
      if (result.success) {
        setStep('document');
      } else {
        setError(result.message || 'Error saving info');
      }
    } catch (err) {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#008AC9]/10 via-[#F6F8FB] to-[#00A651]/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Shield className="w-12 h-12 text-[#008AC9]" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            {t('verifyIdentity')}
          </h1>
          <p className="text-sm text-gray-600">
            {t('appNameBilingual')}
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between" dir={isRTL ? 'rtl' : 'ltr'}>
            {user?.identity_status !== 'rejected' && (
              <>
                <div className={`flex items-center ${step === 'code' || step === 'document' || step === 'success' ? 'text-[#008AC9]' : 'text-gray-400'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step === 'code' || step === 'document' || step === 'success' ? 'border-[#008AC9] bg-[#008AC9] text-white' : 'border-gray-300'}`}>
                    {step === 'document' || step === 'success' ? <CheckCircle className="w-5 h-5" /> : '1'}
                  </div>
                  <span className={cn("text-sm", isRTL ? "mr-2" : "ml-2")}>رمز التحقق</span>
                </div>
                <div className={`flex-1 h-0.5 mx-2 ${step === 'document' || step === 'success' ? 'bg-[#008AC9]' : 'bg-gray-300'}`}></div>
              </>
            )}

            {user?.identity_status === 'rejected' && (
              <>
                <div className={`flex items-center ${step === 'correction' || step === 'document' || step === 'success' ? 'text-[#008AC9]' : 'text-gray-400'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step === 'correction' || step === 'document' || step === 'success' ? 'border-[#008AC9] bg-[#008AC9] text-white' : 'border-gray-300'}`}>
                    {step === 'document' || step === 'success' ? <CheckCircle className="w-5 h-5" /> : '1'}
                  </div>
                  <span className={cn("text-sm", isRTL ? "mr-2" : "ml-2")}>تصحيح البيانات</span>
                </div>
                <div className={`flex-1 h-0.5 mx-2 ${step === 'document' || step === 'success' ? 'bg-[#008AC9]' : 'bg-gray-300'}`}></div>
              </>
            )}

            <div className={`flex items-center ${step === 'document' || step === 'success' ? 'text-[#008AC9]' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step === 'document' || step === 'success' ? 'border-[#008AC9] bg-[#008AC9] text-white' : 'border-gray-300'}`}>
                {step === 'success' ? <CheckCircle className="w-5 h-5" /> : '2'}
              </div>
              <span className={cn("text-sm", isRTL ? "mr-2" : "ml-2")}>بيانات الوثيقة</span>
            </div>
            
            <div className={`flex-1 h-0.5 mx-2 ${step === 'success' ? 'bg-[#008AC9]' : 'bg-gray-300'}`}></div>
            
            <div className={`flex items-center ${step === 'success' ? 'text-[#00A651]' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step === 'success' ? 'border-[#00A651] bg-[#00A651] text-white' : 'border-gray-300'}`}>
                <CheckCircle className="w-5 h-5" />
              </div>
              <span className={cn("text-sm", isRTL ? "mr-2" : "ml-2")}>تم</span>
            </div>
          </div>
        </div>

        {/* Main Card */}
        <div className="glass rounded-2xl shadow-2xl p-8 border-white/50 relative overflow-hidden">
          {/* Decorative background gradients */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#008AC9]/5 blur-3xl -z-10 rounded-full"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#00A651]/5 blur-3xl -z-10 rounded-full"></div>
          {step === 'code' && (
            <form onSubmit={handleVerifyCode}>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#008AC9]/10 mb-4">
                  <Mail className="w-8 h-8 text-[#008AC9]" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  {t('verificationCode')}
                </h2>
                <p className="text-sm text-gray-600">
                  {t('verificationCodeSent')}
                </p>
                <p className="text-sm font-medium text-[#008AC9] mt-1">
                  {user?.email || 'email@example.com'}
                </p>
              </div>

              {codeSent && (
                <div className="mb-6 p-3 bg-[#00A651]/10 border border-[#00A651]/20 rounded-lg flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-[#00A651] flex-shrink-0" />
                  <p className="text-sm text-[#00A651]">{t('codeSentSuccessfully')}</p>
                </div>
              )}

              {error && (
                <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                  {t('enterVerificationCode')}
                </label>
                <div className="flex gap-2 justify-center" dir="ltr">
                  {verificationCode.map((digit, index) => (
                    <input
                      key={index}
                      id={`code-${index}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleCodeChange(index, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(index, e)}
                      className="w-12 h-12 text-center text-xl font-bold border-2 border-gray-300 rounded-lg focus:border-[#008AC9] focus:ring-2 focus:ring-[#008AC9]/20 outline-none transition-all"
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || verificationCode.join('').length !== 6}
                className="w-full py-3 bg-[#008AC9] text-white rounded-lg font-medium hover:bg-[#007AB8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4"
              >
                {loading ? t('loading') : 'التالي'}
              </button>

              <button
                type="button"
                onClick={handleResendCode}
                disabled={loading}
                className="w-full py-3 text-[#008AC9] font-medium hover:bg-[#008AC9]/5 rounded-lg transition-colors disabled:opacity-50"
              >
                {t('resendCode')}
              </button>
            </form>
          )}

          {step === 'correction' && (
            <form onSubmit={handleCorrectionSubmit}>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#008AC9]/10 mb-4">
                  <CreditCard className="w-8 h-8 text-[#008AC9]" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  {isRTL ? 'إعادة إدخال البيانات' : 'Saisir les données'}
                </h2>
                <p className="text-sm text-gray-600">
                  {isRTL 
                    ? 'يرجى مراجعة وتصحيح بيانات هويتك وعداداتك بعناية قبل إعادة رفع الوثيقة.'
                    : 'Veuillez corriger vos informations d\'identité et de compteur avant de soumettre à nouveau.'}
                </p>
              </div>

              {error && (
                <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" dir={isRTL ? 'rtl' : 'ltr'}>
                    {isRTL ? 'رقم التعريف الوطني (18 رقم)' : 'Numéro d\'Identification National (18 chiffres)'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={nin}
                    onChange={(e) => setNin(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#008AC9] focus:ring-1 focus:ring-[#008AC9]"
                    dir="ltr"
                    maxLength={18}
                  />
                </div>

                {correctionMeters.map((meter, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg space-y-4 bg-gray-50 relative">
                    {correctionMeters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const newMeters = [...correctionMeters];
                          newMeters.splice(index, 1);
                          setCorrectionMeters(newMeters);
                        }}
                        className={cn("absolute top-2 p-1 text-red-500 hover:text-red-700", isRTL ? "left-2" : "right-2")}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <h3 className="font-medium text-sm text-gray-700" dir={isRTL ? 'rtl':'ltr'}>
                      {isRTL ? 'بيانات العداد' : 'Détails du compteur'} {index + 1}
                    </h3>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1" dir={isRTL ? 'rtl':'ltr'}>
                        {isRTL ? 'نوع العداد' : 'Type de compteur'}
                      </label>
                      <select
                        value={meter.serviceType}
                        onChange={(e) => {
                          const newMeters = [...correctionMeters];
                          newMeters[index].serviceType = e.target.value;
                          setCorrectionMeters(newMeters);
                        }}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#008AC9]"
                        dir={isRTL ? 'rtl':'ltr'}
                      >
                        <option value="electricity">{isRTL ? 'كهرباء' : 'Électricité'}</option>
                        <option value="gas">{isRTL ? 'غاز' : 'Gaz'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1" dir={isRTL ? 'rtl':'ltr'}>
                        {isRTL ? 'رقم العداد' : 'Numéro du compteur'} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={meter.meterNumber}
                        onChange={(e) => {
                          const newMeters = [...correctionMeters];
                          newMeters[index].meterNumber = e.target.value;
                          setCorrectionMeters(newMeters);
                        }}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#008AC9]"
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1" dir={isRTL ? 'rtl':'ltr'}>
                        {isRTL ? 'رقم الزبون' : 'Numéro client'} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={meter.customerNumber}
                        onChange={(e) => {
                          const newMeters = [...correctionMeters];
                          newMeters[index].customerNumber = e.target.value;
                          setCorrectionMeters(newMeters);
                        }}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[#008AC9]"
                        dir="ltr"
                      />
                    </div>
                  </div>
                ))}
                
                <button
                  type="button"
                  onClick={() => setCorrectionMeters([...correctionMeters, { meterNumber: '', customerNumber: '', serviceType: 'electricity' }])}
                  className="w-full py-2 border-2 border-dashed border-gray-300 rounded-xl text-sm font-medium text-[#6B7280] hover:border-[#008AC9] hover:text-[#008AC9] transition-all flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  {isRTL ? 'إضافة عداد آخر' : 'Ajouter un autre compteur'}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#008AC9] text-white rounded-lg font-medium hover:bg-[#007AB8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4 flex items-center justify-center"
              >
                {loading ? <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg> : t('verifyAndContinue')}
              </button>
            </form>
          )}

          {step === 'document' && (
            <form onSubmit={handleVerifyDocument}>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#008AC9]/10 mb-4">
                  <Shield className="w-8 h-8 text-[#008AC9]" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  ربط الوثيقة والتحقق من الهوية
                </h2>
                <p className="text-sm text-gray-600">
                  {t('verifyIdentityDesc')}
                </p>
              </div>

              {error && (
                <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                    {isRTL ? 'اختر نوع الوثيقة' : 'Sélectionnez le type de document'} <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedDocumentType('id-card')}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        selectedDocumentType === 'id-card'
                          ? 'border-[#008AC9] bg-[#008AC9]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <CreditCard className={`w-8 h-8 ${
                        selectedDocumentType === 'id-card' ? 'text-[#008AC9]' : 'text-gray-400'
                      }`} />
                      <span className={`text-xs font-medium text-center ${
                        selectedDocumentType === 'id-card' ? 'text-[#008AC9]' : 'text-gray-600'
                      }`}>
                        {isRTL ? 'بطاقة الهوية' : 'Carte d\'identité'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDocumentType('driver-license')}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        selectedDocumentType === 'driver-license'
                          ? 'border-[#008AC9] bg-[#008AC9]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <FileText className={`w-8 h-8 ${
                        selectedDocumentType === 'driver-license' ? 'text-[#008AC9]' : 'text-gray-400'
                      }`} />
                      <span className={`text-xs font-medium text-center ${
                        selectedDocumentType === 'driver-license' ? 'text-[#008AC9]' : 'text-gray-600'
                      }`}>
                        {isRTL ? 'رخصة السياقة' : 'Permis de conduire'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDocumentType('passport')}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        selectedDocumentType === 'passport'
                          ? 'border-[#008AC9] bg-[#008AC9]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Shield className={`w-8 h-8 ${
                        selectedDocumentType === 'passport' ? 'text-[#008AC9]' : 'text-gray-400'
                      }`} />
                      <span className={`text-xs font-medium text-center ${
                        selectedDocumentType === 'passport' ? 'text-[#008AC9]' : 'text-gray-600'
                      }`}>
                        {isRTL ? 'جواز السفر' : 'Passeport'}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                    {isRTL ? 'التقط صورة الوثيقة' : 'Prenez une photo du document'} <span className="text-red-500">*</span>
                  </label>
                  
                  {!uploadedImage ? (
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        id="document-upload"
                      />
                      <label
                        htmlFor="document-upload"
                        className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
                      >
                        <Camera className="w-12 h-12 text-gray-400 mb-3" />
                        <p className="text-sm font-medium text-gray-700 mb-1">
                          {isRTL ? 'انقر لالتقاط صورة' : 'Cliquez pour prendre une photo'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {isRTL ? 'أو اختر من المعرض' : 'Ou sélectionnez dans la galerie'}
                        </p>
                      </label>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="border-2 border-[#008AC9] rounded-xl overflow-hidden relative group">
                        <img
                          src={uploadedImage}
                          alt="Document"
                          className="w-full h-48 object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {loading && verifyStatus === 'scanning' && (
                            <div className="scanning-line"></div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                      <div className="mt-2 flex items-center gap-2 p-2 bg-[#00A651]/10 border border-[#00A651]/20 rounded-lg">
                        <CheckCircle className="w-4 h-4 text-[#00A651] flex-shrink-0" />
                        <p className="text-xs text-[#00A651]">
                          {isRTL ? 'تم تحميل الصورة بنجاح' : 'Image téléchargée avec succès'}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    {isRTL
                      ? 'تأكد من أن الوثيقة واضحة وجميع البيانات مقروءة'
                      : 'Assurez-vous que le document est clair et lisible'}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('code')}
                  disabled={loading}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  رجوع
                </button>
                <button
                  type="submit"
                  disabled={loading || !selectedDocumentType || !uploadedImage}
                  className="flex-1 py-3 bg-[#008AC9] text-white rounded-lg font-medium hover:bg-[#007AB8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading && verifyStatus === 'scanning' ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{isRTL ? 'جاري مسح الوثيقة...' : 'Scanning document...'}</span>
                    </>
                  ) : (
                    <>
                      {t('verifyAndContinue')}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 'success' && (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#00A651]/10 mb-6">
                <CheckCircle className="w-12 h-12 text-[#00A651]" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {isRTL ? 'شكراً لك' : 'Merci'}
              </h2>
              <p className="text-gray-600 mb-6 px-4">
                {error}
              </p>
              <div className="flex justify-center flex-col items-center gap-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#008AC9] mb-2"></div>
                <p className="text-xs text-gray-400">{isRTL ? 'جاري العودة للرئيسية...' : 'Retour à l\'accueil...'}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-sm text-gray-600">
            {t('copyright')}
          </p>
        </div>
      </div>
    </div>
  );
}

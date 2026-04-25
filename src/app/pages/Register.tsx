import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { User, Mail, Lock, Eye, EyeOff, CreditCard, Loader2, AlertCircle, CheckCircle2, FileText, Camera, Upload, X, Zap, Flame } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { SonelgazLogo } from '../components/branding/SonelgazLogo';
import { cn } from '../lib/utils';

export function Register() {
  const { t, isRTL, language, setLanguage } = useLanguage();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showNinHelp, setShowNinHelp] = useState(false);
  const [showBillHelp, setShowBillHelp] = useState<string | null>(null); // 'meter-INDEX' | 'customer-INDEX' | null
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    nin: '',
    meters: [{ meterNumber: '', customerNumber: '', serviceType: 'electricity' }],
    idImage: '',
  });
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const addMeter = () => {
    setFormData(prev => ({
      ...prev,
      meters: [...prev.meters, { meterNumber: '', customerNumber: '', serviceType: 'electricity' }]
    }));
  };

  const removeMeter = (index: number) => {
    if (formData.meters.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      meters: prev.meters.filter((_, i) => i !== index)
    }));
  };

  const updateMeter = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      meters: prev.meters.map((m, i) => i === index ? { ...m, [field]: value } : m)
    }));
  };

  const validateNIN = (value: string): boolean => {
    return /^\d{18}$/.test(value);
  };

  const validateMeterNumber = (value: string): boolean => {
    return value.startsWith('43') && value.length >= 11;
  };

  const validateCustomerNumber = (value: string): boolean => {
    return value.length >= 8;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show preview
    const reader = new FileReader();
    reader.onloadend = () => setFilePreview(reader.result as string);
    reader.readAsDataURL(file);

    // Upload to server
    setIsUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/upload.php`, {
        method: 'POST',
        body: formDataUpload,
      });
      const data = await res.json();
      if (data.success) {
        setFormData(prev => ({ ...prev, idImage: data.filename }));
      } else {
        setError(data.message || 'File upload failed');
      }
    } catch (err) {
      setError('Connection error during upload');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Validate all fields
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword || !formData.idImage) {
      setIsLoading(false);
      setError(isRTL ? 'الرجاء ملء جميع الحقول ورفع صورة الهوية' : 'Veuillez remplir tous les champs et charger une photo d\'identité');
      return;
    }

    // Validate password match
    if (formData.password !== formData.confirmPassword) {
      setIsLoading(false);
      setError(isRTL ? 'كلمتا المرور غير متطابقتين' : 'Les mots de passe ne correspondent pas');
      return;
    }

    // Validate NIN
    if (!validateNIN(formData.nin)) {
      setIsLoading(false);
      setError(isRTL ? 'رقم الهوية الوطنية غير صحيح. يجب أن يكون 18 رقمًا' : 'NIN invalide. Doit être 18 chiffres');
      return;
    }

    // Validate meters
    for (const meter of formData.meters) {
        if (!validateMeterNumber(meter.meterNumber)) {
            setIsLoading(false);
            setError(isRTL 
                ? `رقم العداد ${meter.meterNumber || ''} غير صحيح. يجب أن يبدأ بـ 43` 
                : `Numéro de compteur ${meter.meterNumber || ''} invalide. Doit commencer par 43`);
            return;
        }
        if (!validateCustomerNumber(meter.customerNumber)) {
            setIsLoading(false);
            setError(isRTL ? 'رقم الزبون غير صحيح' : 'Numéro de client invalide');
            return;
        }
    }

    // Firebase Registration Call
    const result = await register(
      formData.email, 
      formData.password, 
      formData.name,
      formData.meters,
      formData.nin,
      formData.idImage
    );
    
    setIsLoading(false);
    if (result.success) {
      setSuccess(true);
      // Redirect to verify identity page (for email OTP) after 1.5 seconds
      setTimeout(() => {
        navigate('/verify-identity');
      }, 1500);
    } else {
      setError(result.error || (isRTL ? 'فشل التسجيل' : 'Échec de l\'inscription'));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F6F8FB] via-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Language Toggle */}
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}
            className="px-4 py-2 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm text-sm font-medium text-[#1F2937] hover:bg-white transition-colors"
          >
            {language === 'ar' ? 'Français' : 'العربية'}
          </button>
        </div>

        {/* Register Card */}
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
              {t('createAccount')}
            </h1>
            <p className={cn(
              "text-sm text-[#6B7280] font-medium",
              isRTL && "font-arabic"
            )}>
              {t('wilayaSubtitle')}
            </p>
          </div>

          {/* Success Message */}
          {success && (
            <div className={cn(
              "mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3",
              isRTL && "flex-row-reverse"
            )}>
              <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
              <div className={isRTL ? "text-right" : ""}>
                <h3 className="font-semibold text-green-900">
                  {isRTL ? 'تم التسجيل بنجاح!' : 'Inscription réussie !'}
                </h3>
                <p className="text-sm text-green-700">
                  {isRTL ? 'سيتم تحويلك إلى صفحة التحقق من البريد...' : 'Redirection vers la page de vérification...'}
                </p>
              </div>
            </div>
          )}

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

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Section 1: Personal Information */}
            <div className={cn(
              "border-b border-gray-200 pb-5",
              isRTL && "text-right"
            )}>
              <h3 className={cn(
                "text-sm font-semibold text-[#1F2937] mb-4",
                isRTL && "font-arabic"
              )}>
                {isRTL ? '1. المعلومات الشخصية' : '1. Informations personnelles'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <div className="md:col-span-2">
                  <label className={cn(
                    "block text-sm font-medium text-[#1F2937] mb-2",
                    isRTL && "text-right font-arabic"
                  )}>
                    {t('name')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className={cn(
                      "absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]",
                      isRTL ? "right-3" : "left-3"
                    )} />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className={cn(
                        "w-full py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all",
                        isRTL ? "pr-11 pl-4 text-right" : "pl-11 pr-4"
                      )}
                      placeholder={isRTL ? 'الاسم الكامل' : 'Nom complet'}
                      dir={isRTL ? "rtl" : "ltr"}
                      required
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="md:col-span-2">
                  <label className={cn(
                    "block text-sm font-medium text-[#1F2937] mb-2",
                    isRTL && "text-right font-arabic"
                  )}>
                    {t('email')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className={cn(
                      "absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]",
                      isRTL ? "right-3" : "left-3"
                    )} />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className={cn(
                        "w-full py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all",
                        isRTL ? "pr-11 pl-4 text-right" : "pl-11 pr-4"
                      )}
                      placeholder={isRTL ? 'example@email.com' : 'votre@email.com'}
                      dir={isRTL ? "rtl" : "ltr"}
                      required
                    />
                  </div>
                </div>

                {/* NIN - National Identification Number */}
                <div className="md:col-span-2 relative">
                  <label className={cn(
                    "block text-sm font-medium text-[#1F2937] mb-2 flex items-center justify-between",
                    isRTL && "flex-row-reverse font-arabic"
                  )}>
                    <span>{t('nin')} <span className="text-red-500">*</span></span>
                    <button 
                      type="button"
                      className="text-xs text-[#008AC9] hover:underline"
                      onMouseEnter={() => setShowNinHelp(true)}
                      onMouseLeave={() => setShowNinHelp(false)}
                      onClick={() => setShowNinHelp(!showNinHelp)}
                    >
                        {isRTL ? 'أين أجد هذا الرقم؟' : 'Où trouver ce numéro ?'}
                    </button>
                  </label>
                  <div className="relative">
                    <FileText className={cn(
                      "absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]",
                      isRTL ? "right-3" : "left-3"
                    )} />
                    <input
                      type="text"
                      value={formData.nin}
                      onFocus={() => setShowNinHelp(true)}
                      onBlur={() => setShowNinHelp(false)}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 18);
                        setFormData({ ...formData, nin: value });
                      }}
                      className={cn(
                        "w-full py-3 border rounded-lg focus:outline-none focus:ring-2 transition-all",
                        isRTL ? "pr-11 pl-4 text-right" : "pl-11 pr-4",
                        formData.nin && !validateNIN(formData.nin)
                          ? "border-red-500 focus:ring-red-500"
                          : "border-gray-300 focus:ring-[#008AC9] focus:border-transparent"
                      )}
                      placeholder="18xxxxxxxxxxxxxxxx"
                      dir="ltr"
                      maxLength={18}
                      required
                    />
                  </div>

                  {/* NIN Help Image Popover */}
                  <div className={cn(
                      "absolute z-20 top-full mt-2 p-3 bg-white rounded-xl shadow-2xl border border-gray-100 transition-all duration-300 origin-top",
                      showNinHelp ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 -translate-y-2 pointer-events-none",
                      isRTL ? "right-0" : "left-0",
                      "w-[280px] sm:w-[320px]"
                  )}>
                      <p className={cn("text-xs font-semibold text-gray-700 mb-2", isRTL && "text-right font-arabic")}>
                          {isRTL ? 'رقم التعريف الوطني (18 رقماً) موجود في بطاقة التعريف البيومترية:' : 'Le numéro d\'identification national (18 chiffres) se trouve sur la carte biométrique :'}
                      </p>
                      <img 
                        src={`${import.meta.env.BASE_URL}nin-help.jpg`} 
                        alt="NIN Location Help" 
                        className="w-full h-auto rounded-lg border border-gray-200"
                      />
                  </div>

                  {formData.nin && !validateNIN(formData.nin) && (
                    <p className={cn(
                      "mt-1 text-xs text-red-600",
                      isRTL && "text-right"
                    )}>
                      {isRTL 
                        ? 'يجب أن يتكون رقم التعريف الوطني من 18 رقمًا'
                        : 'Le NIN doit contenir exactement 18 chiffres'
                      }
                    </p>
                  )}
                  {formData.nin && validateNIN(formData.nin) && (
                    <div className={cn(
                      "mt-1 flex items-center gap-1",
                      isRTL && "flex-row-reverse"
                    )}>
                      <CheckCircle2 className="w-3 h-3 text-green-600" />
                      <p className="text-xs text-green-600">
                        {isRTL ? 'رقم صحيح' : 'Numéro valide'}
                      </p>
                    </div>
                  )}
                  <p className={cn(
                    "mt-1 text-xs text-[#6B7280]",
                    isRTL && "text-right"
                  )}>
                    {isRTL 
                      ? 'يجب أن يكون 18 رقمًا' 
                      : 'Doit être 18 chiffres'
                    }
                  </p>
                </div>

                {/* Password */}
                <div>
                  <label className={cn(
                    "block text-sm font-medium text-[#1F2937] mb-2",
                    isRTL && "text-right font-arabic"
                  )}>
                    {t('password')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className={cn(
                      "absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]",
                      isRTL ? "right-3" : "left-3"
                    )} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      className={cn(
                        "w-full py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all",
                        isRTL ? "pr-11 pl-12 text-right" : "pl-11 pr-12"
                      )}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={cn(
                        "absolute top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]",
                        isRTL ? "left-3" : "right-3"
                      )}
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className={cn(
                    "block text-sm font-medium text-[#1F2937] mb-2",
                    isRTL && "text-right font-arabic"
                  )}>
                    {t('confirmPassword')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className={cn(
                      "absolute top-1/2 -translate-y-1/2 w-5 h-5 text-[#6B7280]",
                      isRTL ? "right-3" : "left-3"
                    )} />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={formData.confirmPassword}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          confirmPassword: e.target.value,
                        })
                      }
                      className={cn(
                        "w-full py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] focus:border-transparent transition-all",
                        isRTL ? "pr-11 pl-12 text-right" : "pl-11 pr-12"
                      )}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className={cn(
                        "absolute top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]",
                        isRTL ? "left-3" : "right-3"
                      )}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* ID Card Upload */}
              <div className="mt-6">
                <label className={cn(
                  "block text-sm font-medium text-[#1F2937] mb-2",
                  isRTL && "text-right font-arabic"
                )}>
                  {isRTL ? 'صورة بطاقة التعريف الوطنية' : 'Photo de la carte d\'identité'} <span className="text-red-500">*</span>
                </label>
                {!filePreview ? (
                  <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-[#008AC9] hover:bg-blue-50/30 transition-all group">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <div className="p-3 bg-blue-100 rounded-full mb-3 group-hover:bg-blue-200 transition-colors">
                        <Camera className="w-6 h-6 text-[#008AC9]" />
                      </div>
                      <p className="text-sm text-gray-600 font-medium">
                        {isRTL ? 'أنقر لرفع صورة البطاقة' : 'Cliquez pour charger la photo'}
                      </p>
                      <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider">JPG, PNG (MAX. 5MB)</p>
                    </div>
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                  </label>
                ) : (
                  <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50 h-40">
                    <img src={filePreview} alt="ID Preview" className="w-full h-full object-contain" />
                    {isUploading && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                      </div>
                    )}
                    <button 
                      type="button"
                      onClick={() => { setFilePreview(null); setFormData({...formData, idImage: ''}); }}
                      className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <p className={cn("text-xs text-gray-500 mt-2", isRTL && "text-right")}>
                  {isRTL ? 'تأكد أن الصورة واضحة وأن رقم التعريف يظهر جيداً' : 'Assurez-vous que la photo est claire et le NIN est bien visible'}
                </p>
              </div>
            </div>

            {/* Section 2: Account Information */}
            <div className={cn(
              "pt-2",
              isRTL && "text-right"
            )}>
              <h3 className={cn(
                "text-sm font-semibold text-[#1F2937] mb-4",
                isRTL && "font-arabic"
              )}>
                {isRTL ? '2. معلومات الحساب' : '2. Informations du compte'}
              </h3>

              {/* Info Message about invoice */}
              <div className={cn(
                "mb-5 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3",
                isRTL && "flex-row-reverse"
              )}>
                <FileText className="w-5 h-5 text-[#008AC9] flex-shrink-0 mt-0.5" />
                <p className={cn(
                  "text-sm text-[#1F2937]",
                  isRTL && "text-right font-arabic"
                )}>
                  {isRTL 
                    ? 'يمكنك العثور على رقم العداد ورقم الزبون في فاتورة الكهرباء والغاز الخاصة بك'
                    : 'Vous pouvez trouver le numéro de compteur et le numéro de client sur votre facture d\'électricité et de gaz'
                  }
                </p>
              </div>

              <div className="space-y-6">
                {formData.meters.map((meter, index) => (
                  <div key={index} className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-4 relative">
                    {formData.meters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMeter(index)}
                        className={cn(
                          "absolute top-2 text-red-500 hover:text-red-700 p-1",
                          isRTL ? "left-2" : "right-2"
                        )}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}

                    <div className={cn("flex items-center justify-between mb-2", isRTL && "flex-row-reverse")}>
                       <span className="text-xs font-bold text-[#008AC9] uppercase tracking-wider">
                          {isRTL ? `عداد ${index + 1}` : `Compteur ${index + 1}`}
                       </span>
                       <div className="flex bg-white border border-gray-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => updateMeter(index, 'serviceType', 'electricity')}
                            className={cn(
                              "px-3 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1",
                              meter.serviceType === 'electricity' ? "bg-blue-100 text-blue-700 shadow-sm" : "hover:bg-gray-50 text-gray-500"
                            )}
                          >
                            <Zap className="w-3 h-3" />
                            {isRTL ? 'كهرباء' : 'Elec'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateMeter(index, 'serviceType', 'gas')}
                            className={cn(
                              "px-3 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1",
                              meter.serviceType === 'gas' ? "bg-orange-100 text-orange-700 shadow-sm" : "hover:bg-gray-50 text-gray-500"
                            )}
                          >
                            <Flame className="w-3 h-3" />
                            {isRTL ? 'غاز' : 'Gaz'}
                          </button>
                       </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Meter Number */}
                      <div className="relative">
                        <label className={cn("block text-xs font-medium text-[#4B5563] mb-1.5 flex items-center justify-between", isRTL && "flex-row-reverse")}>
                          <span>{t('meterNumber')}</span>
                          <button
                            type="button"
                            className="text-[10px] text-[#008AC9] hover:underline"
                            onMouseEnter={() => setShowBillHelp(`meter-${index}`)}
                            onMouseLeave={() => setShowBillHelp(null)}
                            onClick={() => setShowBillHelp(showBillHelp === `meter-${index}` ? null : `meter-${index}`)}
                          >
                            {isRTL ? 'أين أجده؟' : 'Où trouver ?'}
                          </button>
                        </label>
                        <div className="relative">
                          <CreditCard className={cn("absolute top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]", isRTL ? "right-3" : "left-3")} />
                          <input
                            type="text"
                            value={meter.meterNumber}
                            onFocus={() => setShowBillHelp(`meter-${index}`)}
                            onBlur={() => setShowBillHelp(null)}
                            onChange={(e) => updateMeter(index, 'meterNumber', e.target.value)}
                            className={cn(
                              "w-full py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#008AC9]",
                              isRTL ? "pr-10 pl-3 text-right" : "pl-10 pr-3"
                            )}
                            placeholder="43xxxxxxxxx"
                            dir={isRTL ? "rtl" : "ltr"}
                            required
                          />
                        </div>
                        {/* Bill Help Popover - Meter */}
                        <div className={cn(
                          "absolute z-30 top-full mt-1 p-2 bg-white rounded-xl shadow-2xl border border-gray-100 transition-all duration-300 origin-top w-[260px] sm:w-[300px]",
                          showBillHelp === `meter-${index}` ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none",
                          isRTL ? "right-0" : "left-0"
                        )}>
                          <p className={cn("text-[10px] font-semibold text-gray-700 mb-1.5", isRTL && "text-right font-arabic")}>
                            {isRTL ? 'رقم العداد (N° Compteur) موجود في فاتورتك:' : 'Le N° Compteur se trouve sur votre facture :'}
                          </p>
                          <img
                            src={`${import.meta.env.BASE_URL}bill-help.jpg`}
                            alt="Meter Number Location"
                            className="w-full h-auto rounded-lg border border-gray-200"
                          />
                        </div>
                      </div>

                      {/* Customer Number */}
                      <div className="relative">
                        <label className={cn("block text-xs font-medium text-[#4B5563] mb-1.5 flex items-center justify-between", isRTL && "flex-row-reverse")}>
                          <span>{t('customerNumber')}</span>
                          <button
                            type="button"
                            className="text-[10px] text-[#008AC9] hover:underline"
                            onMouseEnter={() => setShowBillHelp(`customer-${index}`)}
                            onMouseLeave={() => setShowBillHelp(null)}
                            onClick={() => setShowBillHelp(showBillHelp === `customer-${index}` ? null : `customer-${index}`)}
                          >
                            {isRTL ? 'أين أجده؟' : 'Où trouver ?'}
                          </button>
                        </label>
                        <div className="relative">
                          <CreditCard className={cn("absolute top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]", isRTL ? "right-3" : "left-3")} />
                          <input
                            type="text"
                            value={meter.customerNumber}
                            onFocus={() => setShowBillHelp(`customer-${index}`)}
                            onBlur={() => setShowBillHelp(null)}
                            onChange={(e) => updateMeter(index, 'customerNumber', e.target.value)}
                            className={cn(
                              "w-full py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#008AC9]",
                              isRTL ? "pr-10 pl-3 text-right" : "pl-10 pr-3"
                            )}
                            placeholder={isRTL ? 'رقم الزبون' : 'N° Client'}
                            dir={isRTL ? "rtl" : "ltr"}
                            required
                          />
                        </div>
                        {/* Bill Help Popover - Customer */}
                        <div className={cn(
                          "absolute z-30 top-full mt-1 p-2 bg-white rounded-xl shadow-2xl border border-gray-100 transition-all duration-300 origin-top w-[260px] sm:w-[300px]",
                          showBillHelp === `customer-${index}` ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none",
                          isRTL ? "left-0" : "right-0"
                        )}>
                          <p className={cn("text-[10px] font-semibold text-gray-700 mb-1.5", isRTL && "text-right font-arabic")}>
                            {isRTL ? 'رقم الزبون (Client n°) موجود في فاتورتك:' : 'Le N° Client se trouve sur votre facture :'}
                          </p>
                          <img
                            src={`${import.meta.env.BASE_URL}bill-help.jpg`}
                            alt="Customer Number Location"
                            className="w-full h-auto rounded-lg border border-gray-200"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addMeter}
                  className={cn(
                    "w-full py-2 border-2 border-dashed border-gray-300 rounded-xl text-sm font-medium text-[#6B7280] hover:border-[#008AC9] hover:text-[#008AC9] hover:bg-blue-50/50 transition-all flex items-center justify-center gap-2",
                    isRTL && "flex-row-reverse"
                  )}
                >
                  <CreditCard className="w-4 h-4" />
                  {isRTL ? 'إضافة عداد آخر' : 'Ajouter un autre compteur'}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || success}
              className={cn(
                "w-full bg-[#008AC9] text-white py-3 rounded-lg font-semibold hover:bg-[#006FA1] transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6",
                isRTL && "flex-row-reverse"
              )}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{isRTL ? 'جاري التسجيل...' : 'Inscription en cours...'}</span>
                </>
              ) : success ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{isRTL ? 'تم التسجيل!' : 'Inscrit !'}</span>
                </>
              ) : (
                <span>{t('createAccount')}</span>
              )}
            </button>
          </form>

          {/* Login Link */}
          <p className={cn(
            "text-center text-sm text-[#6B7280] mt-6",
            isRTL && "font-arabic"
          )}>
            {isRTL ? 'لديك حساب بالفعل؟ ' : 'Vous avez déjà un compte ? '}
            <Link
              to="/login"
              className="text-[#008AC9] hover:underline font-semibold"
            >
              {t('login')}
            </Link>
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-[#6B7280] mt-6">
          © 2026 Sonelgaz Distribution – Médéa
        </p>
      </div>
    </div>
  );
}
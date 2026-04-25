import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { cn } from '../lib/utils';
import { MessageSquare, Upload, Send, CheckCircle2, AlertCircle, FileText, Clock, CheckCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { submitComplaint, fetchUserComplaints } from '../lib/api';

interface Complaint {
  id: string;
  subject: string;
  description: string;
  status: 'pending' | 'resolved' | 'in-progress';
  date: string;
}

export function Complaint() {
  const { t, isRTL } = useLanguage();
  const { user } = useAuth();
  
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);
  const [submittedCode, setSubmittedCode] = useState('');
  
  const [complaints, setComplaints] = useState<any[]>([]);

  // Load user's complaints from MySQL
  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      try {
        const res = await fetchUserComplaints(user.id);
        if (res.success) setComplaints(res.complaints);
      } catch (e) {
        console.error('Failed to fetch complaints', e);
      }
    };
    load();
  }, [user]);


  const categories = [
    { value: '', label: isRTL ? 'اختر الموضوع' : 'Sélectionner le sujet', labelFr: 'Sélectionner le sujet' },
    { value: 'billing', label: isRTL ? 'مشكلة في الفوترة' : 'Problème de facturation', labelFr: 'Problème de facturation' },
    { value: 'service-interruption', label: isRTL ? 'انقطاع الخدمة' : 'Interruption de service', labelFr: 'Interruption de service' },
    { value: 'meter-reading', label: isRTL ? 'قراءة العداد' : 'Relevé de compteur', labelFr: 'Relevé de compteur' },
    { value: 'technical-issue', label: isRTL ? 'مشكلة تقنية' : 'Problème technique', labelFr: 'Problème technique' },
    { value: 'other', label: isRTL ? 'أخرى' : 'Autre', labelFr: 'Autre' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!subject || !description) {
      setSubmitStatus('error');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const selectedLabel = categories.find(c => c.value === subject);
      const res = await submitComplaint({
        userId: user?.id,
        subject: selectedLabel?.label || subject,
        subjectFr: selectedLabel?.labelFr || subject,
        description,
        meterNumber: user?.meterNumber || '',
        customerNumber: user?.customerNumber || '',
        userName: user?.name || '',
      });

      if (res.success) {
        setSubmittedCode(res.complaintCode);
        setSubmitStatus('success');
        setSubject('');
        setDescription('');
        setFiles([]);
        // Reload the complaints list
        if (user?.id) {
          const updated = await fetchUserComplaints(user.id);
          if (updated.success) setComplaints(updated.complaints);
        }
        setTimeout(() => setSubmitStatus(null), 5000);
      } else {
        setSubmitStatus('error');
      }
    } catch (e) {
      console.error(e);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { label: string; color: string; icon: any }> = {
      pending: {
        label: isRTL ? 'قيد الانتظار' : 'En attente',
        color: 'bg-yellow-100 text-yellow-700',
        icon: Clock,
      },
      'in-progress': {
        label: isRTL ? 'قيد المعالجة' : 'En cours',
        color: 'bg-blue-100 text-blue-700',
        icon: AlertCircle,
      },
      inProgress: {
        label: isRTL ? 'قيد المعالجة' : 'En cours',
        color: 'bg-blue-100 text-blue-700',
        icon: AlertCircle,
      },
      resolved: {
        label: isRTL ? 'تم الحل' : 'Résolu',
        color: 'bg-green-100 text-green-700',
        icon: CheckCheck,
      },
    };

    const entry = config[status] ?? {
      label: status,
      color: 'bg-gray-100 text-gray-700',
      icon: Clock,
    };
    const { label, color, icon: Icon } = entry;

    return (
      <span className={cn(
        "inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium",
        color,
        isRTL && "flex-row-reverse"
      )}>
        <Icon className="w-3.5 h-3.5" />
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={isRTL ? "text-right" : ""}>
        <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">
          {t('complaints')}
        </h1>
        <p className="text-sm text-[#4B5563]">
          {isRTL
            ? 'قدم شكوى أو تتبع الشكاوى السابقة'
            : 'Soumettez une plainte ou suivez vos plaintes précédentes'}
        </p>
      </div>

      {/* Submit Status Messages */}
      {submitStatus === 'success' && (
        <div className={cn(
          "bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3",
          isRTL && "flex-row-reverse"
        )}>
          <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
          <div className={isRTL ? "text-right" : ""}>
            <h3 className="font-semibold text-green-900">
              {isRTL ? 'تم إرسال الشكوى بنجاح' : 'Plainte soumise avec succès'}
            </h3>
            <p className="text-sm text-green-700">
              {isRTL ? `رمز الشكوى: ${submittedCode}` : `Code de plainte: ${submittedCode}`}
            </p>
          </div>
        </div>
      )}

      {submitStatus === 'error' && (
        <div className={cn(
          "bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3",
          isRTL && "flex-row-reverse"
        )}>
          <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
          <div className={isRTL ? "text-right" : ""}>
            <h3 className="font-semibold text-red-900">
              {isRTL ? 'فشل الإرسال' : 'Échec de la soumission'}
            </h3>
            <p className="text-sm text-red-700">
              {isRTL
                ? 'الرجاء ملء جميع الحقول المطلوبة'
                : 'Veuillez remplir tous les champs requis'}
            </p>
          </div>
        </div>
      )}

      {/* Complaint Form */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-200">
        <div className={cn(
          "flex items-center gap-3 mb-6",
          isRTL && "flex-row-reverse"
        )}>
          <div className="w-10 h-10 bg-[#008AC9]/10 rounded-lg flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-[#008AC9]" />
          </div>
          <h2 className="text-lg font-semibold text-[#1F2937]">
            {isRTL ? 'تقديم شكوى جديدة' : 'Nouvelle plainte'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Subject Dropdown */}
          <div>
            <label className={cn(
              "block text-sm font-medium text-[#1F2937] mb-2",
              isRTL && "text-right"
            )}>
              {t('subject')} <span className="text-red-500">*</span>
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={cn(
                "w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#008AC9] focus:border-transparent outline-none transition-all",
                isRTL && "text-right"
              )}
              dir={isRTL ? "rtl" : "ltr"}
            >
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          {/* Description Textarea */}
          <div>
            <label className={cn(
              "block text-sm font-medium text-[#1F2937] mb-2",
              isRTL && "text-right"
            )}>
              {t('description')} <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className={cn(
                "w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#008AC9] focus:border-transparent outline-none transition-all resize-none",
                isRTL && "text-right"
              )}
              placeholder={isRTL ? 'اشرح مشكلتك بالتفصيل...' : 'Décrivez votre problème en détail...'}
              dir={isRTL ? "rtl" : "ltr"}
            />
          </div>

          {/* File Upload */}
          <div>
            <label className={cn(
              "block text-sm font-medium text-[#1F2937] mb-2",
              isRTL && "text-right"
            )}>
              {t('attachFiles')} ({isRTL ? 'اختياري' : 'Optionnel'})
            </label>
            <div className="relative">
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className={cn(
                  "flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-[#008AC9] hover:bg-blue-50 transition-all",
                  isRTL && "flex-row-reverse"
                )}
              >
                <Upload className="w-5 h-5 text-[#6B7280]" />
                <span className="text-sm text-[#6B7280]">
                  {isRTL ? 'انقر لرفع الملفات' : 'Cliquez pour télécharger des fichiers'}
                </span>
              </label>
            </div>
            {files.length > 0 && (
              <div className="mt-2 space-y-1">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex items-center gap-2 text-sm text-[#4B5563]",
                      isRTL && "flex-row-reverse"
                    )}
                  >
                    <FileText className="w-4 h-4" />
                    <span>{file.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={cn(
              "w-full bg-[#008AC9] text-white py-3 rounded-lg font-semibold hover:bg-[#006FA1] transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2",
              isRTL && "flex-row-reverse"
            )}
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{isRTL ? 'جاري الإرسال...' : 'Envoi en cours...'}</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span>{t('submitComplaint')}</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Complaint History */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className={cn(
          "text-lg font-semibold text-[#1F2937] mb-4",
          isRTL && "text-right"
        )}>
          {t('complaintHistory')}
        </h2>

        <div className="space-y-3">
          {complaints.map((complaint) => (
            <div
              key={complaint.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200"
            >
              <div className={cn(
                "flex items-start justify-between gap-3 mb-2",
                isRTL && "flex-row-reverse"
              )}>
                <h3 className={cn(
                  "font-semibold text-[#1F2937]",
                  isRTL && "text-right"
                )}>
                  {complaint.subject}
                </h3>
                {getStatusBadge(complaint.status)}
              </div>
              <p className={cn(
                "text-sm text-[#6B7280] mb-2",
                isRTL && "text-right"
              )}>
                {complaint.description}
              </p>
              <p className={cn(
                "text-xs text-[#9CA3AF]",
                isRTL && "text-right"
              )}>
                {isRTL ? 'التاريخ: ' : 'Date: '}
                {new Date(complaint.date).toLocaleDateString(isRTL ? 'ar-DZ' : 'fr-FR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useMeters } from '../contexts/MeterContext';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { translations } from '../i18n/translations';
import { Plus, Trash2, CheckCircle2, AlertCircle, Zap, Flame } from 'lucide-react';
import { Card } from '../components/ui/Card';

const API_BASE = import.meta.env.BASE_URL + 'api';

export function Meters() {
  const { meters, activeMeter, setActiveMeter, refreshMeters, isLoading } = useMeters();
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = translations[language];

  const [isAdding, setIsAdding] = useState(false);
  const [newMeter, setNewMeter] = useState({
    meterNumber: '',
    customerNumber: '',
    serviceType: 'electricity' as 'electricity' | 'gas'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleAddMeter = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!user) return;

    try {
      const response = await fetch(`${API_BASE}/meters.php?action=add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          ...newMeter
        })
      });
      const data = await response.json();
      if (data.success) {
        setSuccess(language === 'ar' ? 'تم إضافة العداد بنجاح' : 'Compteur ajouté avec succès');
        setNewMeter({ meterNumber: '', customerNumber: '', serviceType: 'electricity' });
        setIsAdding(false);
        refreshMeters();
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Network error');
    }
  };

  const handleRemoveMeter = async (meterId: string) => {
    if (!user || !window.confirm(language === 'ar' ? 'هل أنت متأكد من حذف هذا العداد؟' : 'Êtes-vous sûr de vouloir supprimer ce compteur ?')) return;

    try {
      const response = await fetch(`${API_BASE}/meters.php?action=remove`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, meterId })
      });
      const data = await response.json();
      if (data.success) {
        refreshMeters();
        if (activeMeter?.id === meterId) {
            setActiveMeter(null);
        }
      }
    } catch (err) {
      console.error('Failed to remove meter', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">
            {language === 'ar' ? 'إدارة العدادات' : 'Gestion des Compteurs'}
          </h1>
          <p className="text-[#4B5563]">
            {language === 'ar' ? 'أضف أو تتبع عدادات الكهرباء والغاز الخاصة بك' : 'Ajoutez ou suivez vos compteurs d\'électricité et de gaz'}
          </p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-2 px-4 py-2 bg-[#008AC9] text-white rounded-xl hover:bg-[#0078B0] transition-colors font-medium"
        >
          <Plus size={20} />
          {language === 'ar' ? 'إضافة عداد جديد' : 'Ajouter un compteur'}
        </button>
      </div>

      {isAdding && (
        <Card className="p-6 border-dashed border-2 border-[#E5E7EB] bg-[#F9FAFB]">
          <form onSubmit={handleAddMeter} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1">
                {language === 'ar' ? 'رقم العداد' : 'N° Compteur'}
              </label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 border border-[#E5E7EB] rounded-xl focus:ring-2 focus:ring-[#008AC9] focus:border-transparent"
                value={newMeter.meterNumber}
                onChange={e => setNewMeter({...newMeter, meterNumber: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1">
                {language === 'ar' ? 'رقم الزبون' : 'N° Client'}
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 border border-[#E5E7EB] rounded-xl focus:ring-2 focus:ring-[#008AC9] focus:border-transparent"
                value={newMeter.customerNumber}
                onChange={e => setNewMeter({...newMeter, customerNumber: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1">
                {language === 'ar' ? 'نوع الخدمة' : 'Type de Service'}
              </label>
              <select
                className="w-full px-4 py-2 border border-[#E5E7EB] rounded-xl focus:ring-2 focus:ring-[#008AC9] focus:border-transparent"
                value={newMeter.serviceType}
                onChange={e => setNewMeter({...newMeter, serviceType: e.target.value as any})}
              >
                <option value="electricity">{language === 'ar' ? 'كهرباء' : 'Électricité'}</option>
                <option value="gas">{language === 'ar' ? 'غاز' : 'Gaz'}</option>
              </select>
            </div>
            <div className="md:col-span-3 flex justify-end gap-3 mt-2">
               <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 text-[#4B5563] hover:bg-[#F3F4F6] rounded-xl transition-colors"
                >
                {language === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                type="submit"
                className="px-6 py-2 bg-[#008AC9] text-white rounded-xl hover:bg-[#0078B0] transition-colors font-medium"
                >
                {language === 'ar' ? 'حفظ' : 'Enregistrer'}
                </button>
            </div>
          </form>
          {error && <p className="mt-4 text-red-500 text-sm flex items-center gap-1"><AlertCircle size={16}/> {error}</p>}
        </Card>
      )}

      {success && (
        <div className="p-4 bg-green-50 text-green-700 rounded-xl flex items-center gap-2 border border-green-200">
           <CheckCircle2 size={20} />
           {success}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {meters.map(meter => (
          <Card 
            key={meter.id}
            className={`p-6 transition-all cursor-pointer relative group ${
                activeMeter?.id === meter.id 
                ? 'border-[#008AC9] ring-2 ring-[#008AC9]/10 shadow-lg' 
                : 'hover:border-[#D1D5DB] border-transparent'
            }`}
            onClick={() => setActiveMeter(meter)}
          >
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div className={`p-3 rounded-2xl ${meter.serviceType === 'electricity' ? 'bg-blue-50 text-[#1E88E5]' : 'bg-orange-50 text-[#F57C00]'}`}>
                  {meter.serviceType === 'electricity' ? <Zap size={24} /> : <Flame size={24} />}
                </div>
                {activeMeter?.id === meter.id && (
                  <span className="bg-[#008AC9] text-white text-[10px] uppercase font-bold px-2 py-1 rounded-full">
                    {language === 'ar' ? 'نشط' : 'ACTIF'}
                  </span>
                )}
              </div>
              
              <div>
                <p className="text-xs text-[#6B7280] font-medium uppercase tracking-wider mb-1">
                  {meter.serviceType === 'electricity' ? (language === 'ar' ? 'عداد الكهرباء' : 'Compteur Élec') : (language === 'ar' ? 'عداد الغاز' : 'Compteur Gaz')}
                </p>
                <h3 className="text-lg font-bold text-[#111827]">{meter.meterNumber}</h3>
                {meter.customerNumber && (
                    <p className="text-sm text-[#4B5563]">Ref: {meter.customerNumber}</p>
                )}
              </div>

              <div className="flex items-center gap-2 mt-2">
                {meter.isVerified ? (
                    <span className="flex items-center gap-1 text-[11px] text-green-600 font-medium bg-green-50 px-2 py-1 rounded-lg">
                        <CheckCircle2 size={12} />
                        {language === 'ar' ? 'موثق' : 'Vérifié'}
                    </span>
                ) : (
                    <span className="flex items-center gap-1 text-[11px] text-[#9333ea] font-medium bg-purple-50 px-2 py-1 rounded-lg">
                        <AlertCircle size={12} />
                        {language === 'ar' ? 'بانتظار التوثيق' : 'En attente'}
                    </span>
                )}
              </div>

              <button
                onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveMeter(meter.id);
                }}
                className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </Card>
        ))}

        {meters.length === 0 && !isLoading && (
            <div className="col-span-full py-12 text-center text-[#6B7280]">
                {language === 'ar' ? 'لا يوجد عدادات مسجلة حالياً' : 'Aucun compteur enregistré actuellement'}
            </div>
        )}
      </div>
    </div>
  );
}

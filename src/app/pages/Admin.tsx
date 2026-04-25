import React, { useState, useEffect } from 'react';
import { Users, DollarSign, Upload, Search, UserPlus, Edit, Trash2, Activity, CheckCircle, XCircle, Server, MessageSquare, Eye, FileText, X, Download, Bell, CreditCard } from 'lucide-react';
import { Link } from 'react-router';
import { useLanguage } from '../contexts/LanguageContext';
import { useService } from '../contexts/ServiceContext';
import { ServiceSelector } from '../components/ui/ServiceSelector';
import { Badge } from '../components/ui/Badge';
import { SuccessMessage, ErrorMessage } from '../components/ui/StateMessages';
import { getAdminTariffList } from '../lib/tariffs';
import { cn } from '../lib/utils';
import { fetchUsers, fetchComplaints, updateComplaintStatus, importConsumptions, fetchAdminLogs, fetchNotifications, sendNotification } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

interface Complaint {
  id: string;
  complaint_code?: string;
  subject: string;
  subjectFr: string;
  description: string;
  descriptionFr: string;
  status: 'pending' | 'inProgress' | 'resolved';
  dateSubmitted: string;
  customerNumber: string;
  meterNumber: string;
  userName: string;
  userNameFr: string;
  attachments?: string[];
  adminComments?: string;
}

export function Admin() {
  const { t, isRTL } = useLanguage();
  const { user: currentAdmin } = useAuth();
  const { serviceType, getUnit, getUnitAr } = useService();
  const [activeTab, setActiveTab] = useState<'users' | 'tariffs' | 'import' | 'activity' | 'complaints' | 'identity' | 'notifications' | 'meters'>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [importMessage, setImportMessage] = useState('');
  const [csvPreviewData, setCsvPreviewData] = useState<{ customerNumber: string; customerName: string; meterNumber: string; serviceType: string; date: string; value: number; status: 'valid' | 'error'; error?: string }[]>([]);
  
  // User edit/add state
  const [editingUser, setEditingUser] = useState<{ id?: number; name: string; nameFr: string; email: string; role: string; status: string; customerNumber?: string; meterNumber?: string; nin?: string; password?: string } | null>(null);
  const [userEditStatus, setUserEditStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  // User delete state
  const [deletingUser, setDeletingUser] = useState<{ id: number; name: string; nameFr: string } | null>(null);
  const [userDeleteStatus, setUserDeleteStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  // Tariff edit state
  const [editingTariff, setEditingTariff] = useState<{ id: string; name: string; range: string; price: string } | null>(null);
  const [tariffEditStatus, setTariffEditStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  // Tariff delete state
  const [deletingTariff, setDeletingTariff] = useState<{ id: string; name: string } | null>(null);
  const [tariffDeleteStatus, setTariffDeleteStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  // Complaints state
  const [complaintSearchQuery, setComplaintSearchQuery] = useState('');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState<'all' | 'pending' | 'inProgress' | 'resolved'>('all');
  const [complaintDateFilter, setComplaintDateFilter] = useState<'all' | '7days' | '30days'>('all');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [complaintUpdateStatus, setComplaintUpdateStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [adminComment, setAdminComment] = useState('');
  const [newStatus, setNewStatus] = useState<'pending' | 'inProgress' | 'resolved'>('pending');

  // Notifications state
  const [adminNotifications, setAdminNotifications] = useState<any[]>([]);
  const [newNotification, setNewNotification] = useState({
    user_id: '' as string | number, // empty string means broadcast
    title_ar: '',
    title_fr: '',
    message_ar: '',
    message_fr: '',
    type: 'info'
  });
  const [notifSendStatus, setNotifSendStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [processingUserId, setProcessingUserId] = useState<number | null>(null);

  const [users, setUsers] = useState<any[]>([]);
  const [meters, setMeters] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [dbTariffs, setDbTariffs] = useState<any[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const usersRes = await fetchUsers();
        if (usersRes.success) setUsers(usersRes.users);

        const complaintsRes = await fetchComplaints();
        if (complaintsRes.success) setComplaints(complaintsRes.complaints);

        const logsRes = await fetchAdminLogs();
        if (logsRes.success) setActivityLogs(logsRes.logs);

        const tariffsRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`);
        const tariffsData = await tariffsRes.json();
        if (tariffsData.success) {
          setDbTariffs(tariffsData.tariffs);
        }

        const notifsRes = await fetchNotifications();
        if (notifsRes.success) setAdminNotifications(notifsRes.notifications);

        const metersRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=meters`);
        const metersData = await metersRes.json();
        if (metersData.success) setMeters(metersData.meters);
      } catch (err) {
        console.error("Failed to load admin data", err);
      }
    };
    loadData();
    const interval = setInterval(loadData, 10000); // basic polling
    return () => clearInterval(interval);
  }, []);

  const pendingIdentityCount = React.useMemo(() => 
    users.filter(u => ['pending', 'pending_verification', 'under_review'].includes(u.identity_status)).length,
  [users]);

  const pendingComplaintsCount = React.useMemo(() => 
    complaints.filter(c => c.status === 'pending').length,
  [complaints]);

  const pendingMetersCount = React.useMemo(() => 
    meters.filter(m => !m.isVerified || m.isVerified == 0).length,
  [meters]);

  const unit = getUnit();
  
  const dbTariffRow = dbTariffs.find(t => t.service_type === serviceType);
  const tariffs = dbTariffRow && dbTariffRow.tiers_json 
    ? JSON.parse(dbTariffRow.tiers_json) 
    : getAdminTariffList(serviceType, unit, isRTL);

  const parseCSVDate = (raw: string): string | null => {
    // Accepts DD/MM/YYYY
    const m = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return null;
    return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`; // YYYY-MM-DD
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCsvFile(file);
    setImportStatus('idle');
    setImportMessage('');

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
      if (lines.length < 2) { setCsvPreviewData([]); return; }

      // Skip header row — format: CustomerNumber,CustomerName,MeterNumber,ServiceType,Date,Value
      const rows = lines.slice(1).map((line, i) => {
        const cols = line.split(',').map(c => c.trim());
        const [customerNumber, customerName, meterNumber, serviceType, dateRaw, valueRaw] = cols;
        const rowNum = i + 2;

        if (!meterNumber) return { customerNumber: customerNumber || '', customerName: customerName || '', meterNumber: '', serviceType: '', date: dateRaw || '', value: 0, status: 'error' as const, error: `صف ${rowNum}: رقم العداد (MeterNumber) مفقود` };
        if (!serviceType || !['electricity', 'gas'].includes(serviceType.toLowerCase())) return { customerNumber: customerNumber || '', customerName: customerName || '', meterNumber, serviceType: serviceType || '', date: dateRaw || '', value: 0, status: 'error' as const, error: `صف ${rowNum}: نوع الخدمة يجب أن يكون electricity أو gas` };
        const parsedDate = parseCSVDate(dateRaw);
        if (!parsedDate) return { customerNumber: customerNumber || '', customerName: customerName || '', meterNumber, serviceType, date: dateRaw || '', value: 0, status: 'error' as const, error: `صف ${rowNum}: التاريخ '${dateRaw}' غير صحيح، يجب أن يكون DD/MM/YYYY` };
        const value = parseFloat(valueRaw);
        if (isNaN(value) || value < 0) return { customerNumber: customerNumber || '', customerName: customerName || '', meterNumber, serviceType, date: dateRaw, value: 0, status: 'error' as const, error: `صف ${rowNum}: القيمة '${valueRaw}' غير صالحة` };

        return { customerNumber: customerNumber || '', customerName: customerName || '', meterNumber, serviceType: serviceType.toLowerCase(), date: dateRaw, value, status: 'valid' as const };
      });

      setCsvPreviewData(rows);
    };
    reader.readAsText(file, 'utf-8');
  };
  const handleImport = async () => {
    const validRows = csvPreviewData.filter(r => r.status === 'valid');
    if (validRows.length === 0) {
      setImportStatus('error');
      setImportMessage(isRTL ? 'لا توجد سجلات صالحة للاستيراد' : 'Aucun enregistrement valide à importer');
      return;
    }
    setImportStatus('loading');
    try {
      const payload = validRows.map(r => ({
        customerNumber: r.customerNumber,
        customerName: r.customerName,
        meterNumber: r.meterNumber,
        serviceType: r.serviceType,
        date: r.date, // server converts DD/MM/YYYY → YYYY-MM-DD
        value: r.value,
      }));
      const res = await fetch(`${import.meta.env.BASE_URL}api/consumptions.php?action=import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: payload, adminEmail: currentAdmin?.email })
      });
      const data = await res.json();
      if (data.success) {
        // Fetch fresh logs
        const logsRes = await fetchAdminLogs();
        if (logsRes.success) setActivityLogs(logsRes.logs);
        setImportStatus('success');
        setImportMessage(isRTL
          ? `تم استيراد ${data.importedCount ?? validRows.length} سجل بنجاح${data.skippedCount ? ` (تم تخطي ${data.skippedCount})` : ''}`
          : `${data.importedCount ?? validRows.length} enregistrement(s) importé(s) avec succès`);
        setTimeout(() => { setImportStatus('idle'); setCsvFile(null); setCsvPreviewData([]); }, 4000);
      } else {
        setImportStatus('error');
        setImportMessage(data.message || (isRTL ? 'فشل الاستيراد' : 'Échec de l\'importation'));
      }
    } catch (e) {
      setImportStatus('error');
      setImportMessage(isRTL ? 'خطأ في الاتصال بالسيرفر' : 'Erreur de connexion au serveur');
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotifSendStatus('loading');
    try {
        const payload = {
            ...newNotification,
            user_id: newNotification.user_id === '' ? null : Number(newNotification.user_id)
        };
        const res = await sendNotification(payload);
        if (res.success) {
            setNotifSendStatus('success');
            setNewNotification({ user_id: '', title_ar: '', title_fr: '', message_ar: '', message_fr: '', type: 'info' });
            // Refresh list
            const notifsRes = await fetchNotifications();
            if (notifsRes.success) setAdminNotifications(notifsRes.notifications);
        } else {
            setNotifSendStatus('error');
        }
    } catch (e) {
        setNotifSendStatus('error');
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter complaints
  const filteredComplaints = complaints.filter((complaint) => {
    const searchMatch =
      String(complaint.id).toLowerCase().includes(complaintSearchQuery.toLowerCase()) ||
      String(complaint.complaint_code || '').toLowerCase().includes(complaintSearchQuery.toLowerCase()) ||
      String(complaint.subject || '').toLowerCase().includes(complaintSearchQuery.toLowerCase()) ||
      String(complaint.subjectFr || '').toLowerCase().includes(complaintSearchQuery.toLowerCase()) ||
      String(complaint.customerNumber || '').toLowerCase().includes(complaintSearchQuery.toLowerCase()) ||
      String(complaint.meterNumber || '').toLowerCase().includes(complaintSearchQuery.toLowerCase());

    const statusMatch = complaintStatusFilter === 'all' || complaint.status === complaintStatusFilter;

    // Date filter logic (simplified)
    const dateMatch = complaintDateFilter === 'all'; // In real app, would check actual dates

    return searchMatch && statusMatch && dateMatch;
  });

  const getStatusBadge = (status: 'pending' | 'inProgress' | 'resolved') => {
    const variants: Record<string, 'warning' | 'info' | 'success'> = {
      pending: 'warning',
      inProgress: 'info',
      resolved: 'success',
    };

    const labels = {
      pending: isRTL ? 'قيد الانتظار' : 'En attente',
      inProgress: isRTL ? 'قيد المعالجة' : 'En cours',
      resolved: isRTL ? 'محلولة' : 'Résolue',
    };

    return (
      <Badge variant={variants[status]}>
        {labels[status]}
      </Badge>
    );
  };

  const handleViewComplaint = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status);
    setAdminComment(complaint.adminComments || '');
    setComplaintUpdateStatus('idle');
  };

  const handleUpdateComplaint = async () => {
    if (!selectedComplaint) return;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=update_complaint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedComplaint.id, status: newStatus, adminComments: adminComment, adminEmail: currentAdmin?.email })
      });
      const data = await res.json();
      if (data.success) {
        // Fetch fresh logs
        const logsRes = await fetchAdminLogs();
        if (logsRes.success) setActivityLogs(logsRes.logs);
        setComplaintUpdateStatus('success');
      }
      setTimeout(() => {
        setComplaintUpdateStatus('idle');
        setSelectedComplaint(null);
        setAdminComment('');
      }, 2000);
    } catch (e) {
      console.error(e);
      setComplaintUpdateStatus('error');
    }
  };

  const handleSaveTariff = async () => {
    if (!editingTariff) return;
    try {
      const newTariffs = [...tariffs];
      const index = newTariffs.findIndex(t => t.id === editingTariff.id);
      if (index >= 0) {
        newTariffs[index] = editingTariff;
      } else {
        newTariffs.push(editingTariff);
      }

      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType,
          tiers: newTariffs,
          fixedFee: dbTariffRow ? dbTariffRow.fixed_fee : 0,
          taxRate: dbTariffRow ? dbTariffRow.tax_rate : 0.19,
          adminEmail: currentAdmin?.email
        })
      });
      const data = await res.json();
      if (data.success) {
        // Fetch fresh logs
        const logsRes = await fetchAdminLogs();
        if (logsRes.success) setActivityLogs(logsRes.logs);
        setTariffEditStatus('success');
        const tariffsRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`);
        const tariffsData = await tariffsRes.json();
        if (tariffsData.success) {
          setDbTariffs(tariffsData.tariffs);
        }
        setTimeout(() => {
          setTariffEditStatus('idle');
          setEditingTariff(null);
        }, 2000);
      } else {
        setTariffEditStatus('error');
      }
    } catch(e) {
      console.error(e);
      setTariffEditStatus('error');
    }
  };

  const handleDeleteTariff = async () => {
    if (!deletingTariff) return;
    
    try {
      const newTariffs = tariffs.filter((t: any) => t.id !== deletingTariff.id);
      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType,
          tiers: newTariffs,
          fixedFee: dbTariffRow ? dbTariffRow.fixed_fee : 0,
          taxRate: dbTariffRow ? dbTariffRow.tax_rate : 0.19,
          adminEmail: currentAdmin?.email
        })
      });
      const data = await res.json();
      if (data.success) {
        // Fetch fresh logs
        const logsRes = await fetchAdminLogs();
        if (logsRes.success) setActivityLogs(logsRes.logs);
        setTariffDeleteStatus('success');
        const tariffsRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=tariffs`);
        const tariffsData = await tariffsRes.json();
        if (tariffsData.success) {
          setDbTariffs(tariffsData.tariffs);
        }
        setTimeout(() => {
          setTariffDeleteStatus('idle');
          setDeletingTariff(null);
        }, 2000);
      } else {
        setTariffDeleteStatus('error');
      }
    } catch(e) {
      console.error(e);
      setTariffDeleteStatus('error');
    }
  };

  const handleSaveUser = async () => {
    if (!editingUser) return;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=save_user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editingUser, adminEmail: currentAdmin?.email })
      });
      const data = await res.json();
      if (data.success) {
        // Fetch fresh logs
        const logsRes = await fetchAdminLogs();
        if (logsRes.success) setActivityLogs(logsRes.logs);
        setUserEditStatus('success');
        const usersRes = await fetchUsers();
        if (usersRes.success) setUsers(usersRes.users);
        setTimeout(() => {
          setUserEditStatus('idle');
          setEditingUser(null);
        }, 2000);
      } else {
        setUserEditStatus('error');
      }
    } catch(e) {
      console.error(e);
      setUserEditStatus('error');
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=delete_user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deletingUser.id, adminEmail: currentAdmin?.email })
      });
      const data = await res.json();
      if (data.success) {
        setUserDeleteStatus('success');
        const usersRes = await fetchUsers();
        if (usersRes.success) setUsers(usersRes.users);
        setTimeout(() => {
          setUserDeleteStatus('idle');
          setDeletingUser(null);
        }, 2000);
      } else {
        setUserDeleteStatus('error');
      }
    } catch(e) {
      console.error(e);
      setUserDeleteStatus('error');
    }
  };

  const handleVerifyMeter = async (meterId: number, status: number) => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=verify_meter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meterId, status, adminEmail: currentAdmin?.email })
      });
      const data = await res.json();
      if (data.success) {
        // Refresh meters list
        const metersRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=meters`);
        const metersData = await metersRes.json();
        if (metersData.success) setMeters(metersData.meters);
        
        // Refresh logs
        const logsRes = await fetchAdminLogs();
        if (logsRes.success) setActivityLogs(logsRes.logs);
      }
    } catch (e) {
      console.error("Failed to verify meter", e);
    }
  };

  const handleDeleteMeter = async (meterId: number) => {
    if (!confirm(isRTL ? 'هل أنت متأكد من حذف العداد نهائياً؟' : 'Voulez-vous vraiment supprimer ce compteur ?')) return;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=delete_meter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meterId, adminEmail: currentAdmin?.email })
      });
      const data = await res.json();
      if (data.success) {
        const metersRes = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=meters`);
        const metersData = await metersRes.json();
        if (metersData.success) setMeters(metersData.meters);
      }
    } catch (e) {
      console.error("Failed to delete meter", e);
    }
  };


  useEffect(() => {
    const fetchLogs = async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=get_logs`);
      const data = await res.json();
      if (data.success) setActivityLogs(data.logs);
    };
    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={cn('flex items-center justify-between', isRTL && 'flex-row-reverse')}>
        <div className={isRTL ? 'text-right' : ''}>
          <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">{t('admin')}</h1>
          <p className="text-sm text-[#4B5563]">
            {isRTL
              ? 'إدارة المستخدمين والتعريفات والبيانات والشكاوى'
              : 'Gérez les utilisateurs, tarifs, données et réclamations'}
          </p>
        </div>
        <Link
          to="/admin/system-status"
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#008AC9] to-[#00A651] text-white rounded-lg hover:shadow-lg transition-all"
        >
          <Server className="w-4 h-4" />
          <span className="text-sm font-medium">
            {isRTL ? 'حالة النظام' : 'État système'}
          </span>
        </Link>
      </div>

      {/* Unified Global Alerts for Pending Actions */}
      {(pendingIdentityCount > 0 || pendingComplaintsCount > 0) && (
        <div className={cn(
          "bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-4 rounded-xl shadow-lg border-b-4 border-red-700 animate-pulse flex items-center justify-between",
          isRTL && "flex-row-reverse"
        )}>
          <div className={cn("flex items-center gap-4", isRTL && "flex-row-reverse")}>
            <div className="bg-white/20 p-2 rounded-lg">
              <Bell className="w-6 h-6 animate-bounce" />
            </div>
            <div className={isRTL ? "text-right" : ""}>
              <h3 className="font-bold text-lg">
                {isRTL 
                  ? (pendingIdentityCount > 0 && pendingComplaintsCount > 0 
                      ? `هناك ${pendingIdentityCount} هوية و ${pendingComplaintsCount} شكوى و ${pendingMetersCount} عداد معلق!` 
                      : `هناك طلبات معلقة بانتظار مراجعتك! (${pendingIdentityCount} هوية، ${pendingComplaintsCount} شكوى، ${pendingMetersCount} عداد)`)
                  : (pendingIdentityCount > 0 && pendingComplaintsCount > 0 
                      ? `Il y a ${pendingIdentityCount} identité(s), ${pendingComplaintsCount} réclamation(s) et ${pendingMetersCount} compteur(s) en attente !` 
                      : `Il y a des demandes en attente ! (${pendingIdentityCount} id, ${pendingComplaintsCount} récl., ${pendingMetersCount} compt.)`)
                }
              </h3>
              <p className="text-white/90 text-sm">
                {isRTL 
                  ? 'يرجى مراجعة الطلبات المعلقة لضمان جودة الخدمة ورضا المستخدمين.' 
                  : 'Veuillez traiter les demandes en attente pour assurer la qualité du service.'}
              </p>
            </div>
          </div>
          <div className={cn("flex gap-2", isRTL && "flex-row-reverse")}>
            {pendingIdentityCount > 0 && (
              <button 
                onClick={() => setActiveTab('identity')}
                className="px-4 py-2 bg-white text-red-600 font-bold rounded-lg hover:bg-gray-100 transition-colors shadow-md whitespace-nowrap text-sm"
              >
                {isRTL ? 'مراجعة الهويات' : 'Identités'}
              </button>
            )}
            {pendingComplaintsCount > 0 && (
              <button 
                onClick={() => setActiveTab('complaints')}
                className="px-4 py-2 bg-white text-red-600 font-bold rounded-lg hover:bg-gray-100 transition-colors shadow-md whitespace-nowrap text-sm"
              >
                {isRTL ? 'الشكاوى' : 'Réclamations'}
              </button>
            )}
            {pendingMetersCount > 0 && (
              <button 
                onClick={() => setActiveTab('meters')}
                className="px-4 py-2 bg-white text-red-600 font-bold rounded-lg hover:bg-gray-100 transition-colors shadow-md whitespace-nowrap text-sm"
              >
                {isRTL ? 'العدادات الجديدة' : 'Compteurs'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex gap-2 mb-6 border-b border-gray-100 overflow-x-auto">
          <button
            onClick={() => setActiveTab('users')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'users' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <Users className="w-4 h-4" />
            {t('users')}
            {activeTab === 'users' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('tariffs')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'tariffs' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <DollarSign className="w-4 h-4" />
            {t('tariffs')}
            {activeTab === 'tariffs' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('import')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'import' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <Upload className="w-4 h-4" />
            {t('importReadings')}
            {activeTab === 'import' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'activity' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <Activity className="w-4 h-4" />
            {isRTL ? 'سجل النشاط' : 'Journal d\'activité'}
            {activeTab === 'activity' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('complaints')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'complaints' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <MessageSquare className="w-4 h-4" />
            {t('userComplaints')}
            {pendingComplaintsCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                {pendingComplaintsCount}
              </span>
            )}
            {activeTab === 'complaints' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('identity')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'identity' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <CheckCircle className="w-4 h-4" />
            {isRTL ? 'التحقق من الهوية' : 'Vérification d\'identité'}
            {pendingIdentityCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                {pendingIdentityCount}
              </span>
            )}
            {activeTab === 'identity' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'notifications' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <Bell className="w-4 h-4" />
            {isRTL ? 'التنبيهات' : 'Notifications'}
            {activeTab === 'notifications' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('meters')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 font-medium transition-colors relative whitespace-nowrap',
              activeTab === 'meters' ? 'text-[#008AC9]' : 'text-[#4B5563] hover:text-[#1F2937]'
            )}
          >
            <CreditCard className="w-4 h-4" />
            {isRTL ? 'إدارة العدادات' : 'Compteurs'}
            {pendingMetersCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                {pendingMetersCount}
              </span>
            )}
            {activeTab === 'meters' && (
              <div className="absolute bottom-0 start-0 end-0 h-0.5 bg-[#008AC9]"></div>
            )}
          </button>
        </div>

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            {/* Search & Add */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 max-w-md relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('search')}
                  className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E88E5]"
                />
              </div>
              <button 
                onClick={() => setEditingUser({ name: '', nameFr: '', email: '', role: 'user', status: 'active', customerNumber: '', meterNumber: '', nin: '', password: '' })}
                className="flex items-center gap-2 px-4 py-2 bg-[#1E88E5] text-white rounded-lg hover:bg-[#1565C0] transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                {t('addUser')}
              </button>
            </div>

            {/* Users Table */}
            <div className="overflow-hidden border border-gray-200 rounded-lg">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {t('name')}
                    </th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {t('email')}
                    </th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {t('role')}
                    </th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {t('status')}
                    </th>
                    <th className="px-4 py-3 text-end text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {t('actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-[#1F2937]">
                        {user.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-[#6B7280]">{user.email}</td>
                      <td className="px-4 py-3">
                        <Badge variant={user.role === 'admin' ? 'primary' : 'secondary'}>
                          {user.role === 'admin' ? t('adminRole') : t('userRole')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={user.status === 'active' ? 'success' : 'secondary'}>
                          {user.status === 'active'
                            ? isRTL
                              ? 'نشط'
                              : 'Actif'
                            : isRTL
                            ? 'غير نشط'
                            : 'Inactif'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => setEditingUser(user)}
                            className="p-1.5 text-[#1E88E5] hover:bg-blue-50 rounded transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setDeletingUser({ id: user.id, name: user.name, nameFr: user.nameFr })}
                            className="p-1.5 text-[#D32F2F] hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tariffs Tab */}
        {activeTab === 'tariffs' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-200">
               <div>
                  <ServiceSelector />
               </div>
              <button 
                onClick={() => setEditingTariff({ id: `tier${tariffs.length + 1}`, name: isRTL ? `الشريحة ${tariffs.length + 1}` : `Tranche ${tariffs.length + 1}`, range: '', price: '' })}
                className="flex items-center gap-2 px-4 py-2 bg-[#1E88E5] text-white rounded-lg hover:bg-[#1565C0] transition-colors"
               >
                <UserPlus className="w-4 h-4" />
                {isRTL ? 'إضافة تعريفة' : 'Ajouter tarif'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {tariffs.map((tariff: any) => (
                <div
                  key={tariff.id}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-5"
                >
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="font-semibold text-lg text-[#1F2937]">
                      {tariff.name}
                    </h3>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => setEditingTariff(tariff)}
                        className="p-1.5 text-[#1E88E5] hover:bg-blue-50 rounded transition-colors"
                        title={isRTL ? "تعديل" : "Modifier"}
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setDeletingTariff({ id: tariff.id, name: tariff.name })}
                        className="p-1.5 text-[#D32F2F] hover:bg-red-50 rounded transition-colors"
                        title={isRTL ? "حذف" : "Supprimer"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-[#6B7280] mb-1">
                        {t('tierRange')}
                      </p>
                      <p className="font-medium text-[#1F2937]">{tariff.range}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#6B7280] mb-1">
                        {t('pricePerKWh')}
                      </p>
                      <p className="text-2xl font-bold text-[#1E88E5]">
                        {tariff.price} {t('DA')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Import Tab */}
        {activeTab === 'import' && (
          <div className="space-y-6">
            {/* Upload Zone */}
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center hover:border-[#1E88E5] transition-colors cursor-pointer">
              <Upload className="w-12 h-12 text-[#6B7280] mx-auto mb-4" />
              <h3 className="font-semibold text-[#1F2937] mb-2">
                {isRTL
                  ? 'اسحب ملف CSV هنا أو انقر للتحميل'
                  : 'Glissez un fichier CSV ici ou cliquez'}
              </h3>
              <p className="text-sm text-[#6B7280]">
                {isRTL
                  ? 'الحد الأقصى: 10 ميجابايت'
                  : 'Taille max: 10 MB'}
              </p>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
                id="csv-upload"
              />
              <label
                htmlFor="csv-upload"
                className="text-[#1E88E5] cursor-pointer"
              >
                {isRTL ? 'اختر ملف' : 'Choisir un fichier'}
              </label>
            </div>

            {/* Preview Table */}
            <div>
              <h3 className="font-semibold text-[#1F2937] mb-3">
                {t('previewTable')}
              </h3>
              <div className="overflow-hidden border border-gray-200 rounded-lg">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase">
                        {isRTL ? 'رقم الزبون' : 'N° Client'}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase">
                        {isRTL ? 'اسم الزبون' : 'Nom Client'}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase">
                        {isRTL ? 'رقم العداد' : 'N° Compteur'}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase">
                        {isRTL ? 'نوع الخدمة' : 'Service'}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase">
                        {isRTL ? 'التاريخ' : 'Date'}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase">
                        {isRTL ? 'القيمة' : 'Valeur'}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase">
                        {isRTL ? 'الحالة' : 'Statut'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {csvPreviewData.map((row, idx) => (
                      <tr key={idx} className={cn('hover:bg-gray-50', row.status === 'error' && 'bg-red-50')}>
                        <td className="px-4 py-3 text-sm text-[#6B7280]">{row.customerNumber || '—'}</td>
                        <td className="px-4 py-3 text-sm text-[#1F2937]">{row.customerName || '—'}</td>
                        <td className="px-4 py-3 text-sm font-mono text-[#1F2937]">{row.meterNumber || '—'}</td>
                        <td className="px-4 py-3 text-sm">
                          <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', row.serviceType === 'electricity' ? 'bg-yellow-100 text-yellow-800' : row.serviceType === 'gas' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-500')}>
                            {row.serviceType === 'electricity' ? (isRTL ? '⚡ كهرباء' : '⚡ Électricité') : row.serviceType === 'gas' ? (isRTL ? '🔥 غاز' : '🔥 Gaz') : row.serviceType || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-[#6B7280]">{row.date || '—'}</td>
                        <td className="px-4 py-3 text-sm font-medium text-[#1F2937]">{row.status === 'valid' ? row.value : '—'}</td>
                        <td className="px-4 py-3">
                          {row.status === 'valid' ? (
                            <Badge variant="success">{isRTL ? 'صالح' : 'Valide'}</Badge>
                          ) : (
                            <div>
                              <Badge variant="error">{isRTL ? 'خطأ' : 'Erreur'}</Badge>
                              {row.error && <p className="text-xs text-red-600 mt-1">{row.error}</p>}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Import status messages */}
              {importStatus === 'success' && (
                <SuccessMessage message={importMessage || (isRTL ? 'تم استيراد البيانات بنجاح' : 'Données importées avec succès')} isRTL={isRTL} className="mt-4" />
              )}
              {importStatus === 'error' && (
                <ErrorMessage message={importMessage || (isRTL ? 'حدث خطأ أثناء الاستيراد' : 'Erreur lors de l\'importation')} isRTL={isRTL} className="mt-4" />
              )}
              {csvPreviewData.length > 0 && (
                <div className="mt-4 flex items-center gap-4">
                  <div className="text-sm text-[#6B7280]">
                    <span className="font-medium text-green-600">{csvPreviewData.filter(r=>r.status==='valid').length}</span> {isRTL ? 'صالح' : 'valide(s)'} &nbsp;/&nbsp;
                    <span className="font-medium text-red-500">{csvPreviewData.filter(r=>r.status==='error').length}</span> {isRTL ? 'خطأ' : 'erreur(s)'}
                  </div>
                  <button
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 bg-[#008AC9] text-white rounded-lg transition-colors',
                      (importStatus === 'loading' || csvPreviewData.filter(r=>r.status==='valid').length === 0) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#006FA1]'
                    )}
                    onClick={handleImport}
                    disabled={importStatus === 'loading' || csvPreviewData.filter(r=>r.status==='valid').length === 0}
                  >
                    {importStatus === 'loading' ? (
                      <>{isRTL ? 'جاري الاستيراد...' : 'Importation...'}</>
                    ) : (
                      <><Upload className="w-4 h-4" />{isRTL ? 'استيراد البيانات الصالحة' : 'Importer les données valides'}</>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div className="space-y-4">
            <div className="overflow-hidden border border-gray-200 rounded-lg">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {isRTL ? 'الإجراء' : 'Action'}
                    </th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {isRTL ? 'المستخدم' : 'Utilisateur'}
                    </th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {isRTL ? 'التاريخ' : 'Date'}
                    </th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
                      {isRTL ? 'النوع' : 'Type'}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {activityLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-[#1F2937]">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 text-sm text-[#6B7280]">{log.user}</td>
                      <td className="px-4 py-3 text-sm text-[#6B7280]">{log.timestamp}</td>
                      <td className="px-4 py-3 text-sm text-[#6B7280]">
                        {log.type === 'import' && (
                          <Badge variant="info">
                            {isRTL ? 'استيراد' : 'Import'}
                          </Badge>
                        )}
                        {log.type === 'update' && (
                          <Badge variant="warning">
                            {isRTL ? 'تحديث' : 'Update'}
                          </Badge>
                        )}
                        {log.type === 'create' && (
                          <Badge variant="success">
                            {isRTL ? 'إنشاء' : 'Create'}
                          </Badge>
                        )}
                        {log.type === 'delete' && (
                          <Badge variant="error">
                            {isRTL ? 'حذف' : 'Delete'}
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Complaints Tab */}
        {activeTab === 'complaints' && (
          <div className="space-y-4">
            {/* Search & Filters */}
            <div className="space-y-3">
              {/* Search Bar */}
              <div className="w-full relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
                <input
                  type="text"
                  value={complaintSearchQuery}
                  onChange={(e) => setComplaintSearchQuery(e.target.value)}
                  placeholder={isRTL ? 'بحث بالرقم، الموضوع، أو رقم الزبون...' : 'Recherche par ID, sujet, ou numéro client...'}
                  className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E88E5]"
                />
              </div>
              
              {/* Filters Row */}
              <div className={cn('grid grid-cols-1 sm:grid-cols-2 gap-2', isRTL && 'direction-rtl')}>
                <select
                  value={complaintStatusFilter}
                  onChange={(e) => setComplaintStatusFilter(e.target.value as 'all' | 'pending' | 'inProgress' | 'resolved')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E88E5] text-sm bg-white"
                >
                  <option value="all">{t('allStatuses')}</option>
                  <option value="pending">{t('pending')}</option>
                  <option value="inProgress">{t('inProgress')}</option>
                  <option value="resolved">{t('resolved')}</option>
                </select>
                <select
                  value={complaintDateFilter}
                  onChange={(e) => setComplaintDateFilter(e.target.value as 'all' | '7days' | '30days')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E88E5] text-sm bg-white"
                >
                  <option value="all">{t('allTime')}</option>
                  <option value="7days">{t('last7Days')}</option>
                  <option value="30days">{t('last30Days')}</option>
                </select>
              </div>
            </div>

            {/* Complaints Table */}
            {filteredComplaints.length > 0 ? (
              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap">
                        {t('complaintId')}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap">
                        {t('subject')}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap">
                        {t('status')}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap">
                        {t('dateSubmitted')}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap">
                        {t('customerNumber')}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap">
                        {t('meterNumber')}
                      </th>
                      <th className="px-4 py-3 text-end text-xs font-semibold text-[#6B7280] uppercase tracking-wider whitespace-nowrap">
                        {t('actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredComplaints.map((complaint) => (
                      <tr key={complaint.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-sm font-medium text-[#1F2937] whitespace-nowrap">
                          {complaint.id}
                        </td>
                        <td className="px-4 py-3 text-sm text-[#1F2937] max-w-xs truncate" title={isRTL ? complaint.subject : complaint.subjectFr}>
                          {isRTL ? complaint.subject : complaint.subjectFr}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {getStatusBadge(complaint.status)}
                        </td>
                        <td className="px-4 py-3 text-sm text-[#6B7280] whitespace-nowrap">
                          {complaint.dateSubmitted}
                        </td>
                        <td className="px-4 py-3 text-sm text-[#6B7280] whitespace-nowrap">
                          {complaint.customerNumber}
                        </td>
                        <td className="px-4 py-3 text-sm text-[#6B7280] whitespace-nowrap">
                          {complaint.meterNumber}
                        </td>
                        <td className="px-4 py-3 text-end whitespace-nowrap">
                          <button
                            onClick={() => handleViewComplaint(complaint)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-[#008AC9] hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            {isRTL ? 'عرض' : 'Voir'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
                <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-lg font-medium text-[#1F2937] mb-1">
                  {t('noComplaintsAvailable')}
                </p>
                <p className="text-sm text-[#6B7280]">
                  {isRTL ? 'لا توجد شكاوى مطابقة للفلاتر المحددة' : 'Aucune réclamation ne correspond aux filtres sélectionnés'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Identity Verification Tab */}
        {activeTab === 'identity' && (
          <div className="space-y-6">
            <div className={isRTL ? "text-right" : ""}>
              <h3 className="text-lg font-semibold text-[#1F2937] mb-2">
                {isRTL ? 'طلبات التحقق من الهوية المعلقة' : 'Demandes de vérification d\'identité en attente'}
              </h3>
              <p className="text-sm text-[#6B7280]">
                {isRTL ? 'يرجى مراجعة صور الهوية ومطابقتها مع بيانات المستخدم' : 'Veuillez vérifier les photos d\'identité et les faire correspondre aux données utilisateur'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {users.filter(u => ['pending', 'pending_verification', 'under_review'].includes(u.identity_status)).length > 0 ? (
                users.filter(u => ['pending', 'pending_verification', 'under_review'].includes(u.identity_status)).map((u) => (
                  <div key={u.id} className="bg-gray-50 rounded-xl border border-gray-200 p-6">
                    <div className={cn("flex flex-col md:flex-row gap-6", isRTL && "md:flex-row-reverse")}>
                      {/* Image Source */}
                      <div className="w-full md:w-1/3 aspect-[4/3] bg-gray-200 rounded-lg overflow-hidden border border-gray-300 relative group">
                        <img 
                          src={u.id_image ? `${import.meta.env.BASE_URL}uploads/identities/${u.id_image}` : '/placeholder-id.png'} 
                          alt="ID Card" 
                          className="w-full h-full object-contain"
                          onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/600x400?text=ID+Image+Not+Found'; }}
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                           <a 
                             href={u.id_image ? `${import.meta.env.BASE_URL}uploads/identities/${u.id_image}` : '#'} 
                             target="_blank" 
                             rel="noopener noreferrer"
                             className="bg-white p-2 rounded-full shadow-lg"
                           >
                             <Eye className="w-5 h-5 text-gray-700" />
                           </a>
                        </div>
                      </div>

                      {/* Info & Actions */}
                      <div className={cn("flex-1 space-y-4", isRTL && "text-right")}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs font-semibold text-gray-400 block uppercase">{t('name')}</label>
                            <p className="font-semibold text-gray-800 text-lg">{u.name}</p>
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-400 block uppercase">{isRTL ? 'رقم التعريف الوطني' : 'NIN'}</label>
                            <p className="font-mono text-gray-800 text-lg">{u.nin || '---'}</p>
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-400 block uppercase">{t('customerNumber')}</label>
                            <p className="text-gray-700">{u.customerNumber || '---'}</p>
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-400 block uppercase">{t('meterNumber')}</label>
                            <p className="text-gray-700">{u.meterNumber || '---'}</p>
                          </div>
                        </div>

                        <div className={cn("flex gap-3 pt-4 border-t border-gray-200", isRTL && "flex-row-reverse")}>
                          <button 
                            disabled={processingUserId === u.id}
                            onClick={async () => {
                              setProcessingUserId(u.id);
                              try {
                                const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=verify_identity`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ userId: u.id, status: 'verified', adminEmail: currentAdmin?.email })
                                });
                                const data = await res.json();
                                if (data.success) {
                                    // Fetch fresh logs
                                    const logsRes = await fetchAdminLogs();
                                    if (logsRes.success) setActivityLogs(logsRes.logs);
                                    setUsers(users.map(user => user.id === u.id ? { ...user, identity_status: 'verified' } : user));
                                }
                              } finally {
                                setProcessingUserId(null);
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold disabled:opacity-50"
                          >
                            {processingUserId === u.id ? (
                                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <CheckCircle className="w-5 h-5" />
                            )}
                            {isRTL ? 'قبول التحقق' : 'Approuver'}
                          </button>
                          <button 
                            disabled={processingUserId === u.id}
                            onClick={async () => {
                              setProcessingUserId(u.id);
                              try {
                                const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=verify_identity`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ userId: u.id, status: 'rejected', adminEmail: currentAdmin?.email })
                                });
                                const data = await res.json();
                                if (data.success) {
                                    // Fetch fresh logs
                                    const logsRes = await fetchAdminLogs();
                                    if (logsRes.success) setActivityLogs(logsRes.logs);
                                    setUsers(users.filter(user => user.id !== u.id));
                                }
                              } finally {
                                setProcessingUserId(null);
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-semibold disabled:opacity-50"
                          >
                            {processingUserId === u.id ? (
                                <div className="w-5 h-5 border-2 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
                            ) : (
                                <XCircle className="w-5 h-5" />
                            )}
                            {isRTL ? 'رفض' : 'Rejeter'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
                  <CheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium">{isRTL ? 'لا توجد طلبات معلقة حالياً' : 'Aucune demande en attente'}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#1F2937]">{isRTL ? 'إدارة التنبيهات' : 'Gestion des Notifications'}</h2>
                <p className="text-sm text-[#6B7280] mt-1">
                  {isRTL ? 'أرسل تنبيهات عامة أو خاصة للمستخدمين' : 'Envoyer des alertes globales ou privées'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Create New Notification Form */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="font-semibold text-[#1F2937] mb-4 flex items-center gap-2">
                    <Bell className="w-5 h-5 text-[#008AC9]" />
                    {isRTL ? 'تنبيه جديد' : 'Nouvelle Alerte'}
                  </h3>
                  
                  {notifSendStatus === 'success' && <SuccessMessage message={isRTL ? 'تم الإرسال بنجاح' : 'Envoyé avec succès'} className="mb-4" />}
                  {notifSendStatus === 'error' && <ErrorMessage message={isRTL ? 'فشل الإرسال' : 'Échec de l\'envoi'} className="mb-4" />}

                  <form onSubmit={handleSendNotification} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{isRTL ? 'المستلم' : 'Destinataire'}</label>
                      <select 
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                        value={newNotification.user_id}
                        onChange={e => setNewNotification({...newNotification, user_id: e.target.value})}
                      >
                        <option value="">{isRTL ? 'الكل (بث عام)' : 'Tous (Broadcast)'}</option>
                        {users.map(u => (
                            <option key={u.id} value={u.id}>{u.name} ({u.meterNumber})</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                         <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{isRTL ? 'العنوان (AR)' : 'Titre (AR)'}</label>
                            <input 
                                type="text" required
                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                                value={newNotification.title_ar}
                                onChange={e => setNewNotification({...newNotification, title_ar: e.target.value})}
                            />
                         </div>
                         <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{isRTL ? 'العنوان (FR)' : 'Titre (FR)'}</label>
                            <input 
                                type="text" required
                                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                                value={newNotification.title_fr}
                                onChange={e => setNewNotification({...newNotification, title_fr: e.target.value})}
                            />
                         </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{isRTL ? 'الرسالة (AR)' : 'Message (AR)'}</label>
                      <textarea 
                        required rows={3}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                        value={newNotification.message_ar}
                        onChange={e => setNewNotification({...newNotification, message_ar: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{isRTL ? 'الرسالة (FR)' : 'Message (FR)'}</label>
                      <textarea 
                        required rows={3}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                        value={newNotification.message_fr}
                        onChange={e => setNewNotification({...newNotification, message_fr: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{isRTL ? 'النوع' : 'Type'}</label>
                      <select 
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                        value={newNotification.type}
                        onChange={e => setNewNotification({...newNotification, type: e.target.value})}
                      >
                        <option value="info">Info</option>
                        <option value="success">Success</option>
                        <option value="warning">Warning</option>
                        <option value="danger">Danger</option>
                      </select>
                    </div>
                    <button 
                      type="submit" disabled={notifSendStatus === 'loading'}
                      className="w-full py-2 bg-[#008AC9] text-white rounded-lg font-medium hover:bg-[#007AB8] transition-colors flex items-center justify-center gap-2"
                    >
                      {notifSendStatus === 'loading' ? (
                        <span className="animate-spin border-2 border-white/20 border-t-white rounded-full w-4 h-4"></span>
                      ) : <Bell className="w-4 h-4" />}
                      {isRTL ? 'إرسال التنبيه' : 'Envoyer l\'alerte'}
                    </button>
                  </form>
                </div>
              </div>

              {/* History of Notifications */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-4 border-b border-gray-100">
                    <h3 className="font-semibold text-[#1F2937]">{isRTL ? 'سجل التنبيهات الأخيرة' : 'Historique des notifications'}</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr className={isRTL ? "text-right" : "text-left"}>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase">{isRTL ? 'التاريخ' : 'Date'}</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase">{isRTL ? 'المستلم' : 'Destinataire'}</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase">{isRTL ? 'العنوان' : 'Titre'}</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase">{isRTL ? 'النوع' : 'Type'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {adminNotifications.map((notif) => (
                          <tr key={notif.id} className="hover:bg-gray-50/50">
                            <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                              {new Date(notif.created_at).toLocaleString(isRTL ? 'ar-DZ' : 'fr-DZ')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {notif.user_id ? (
                                <span className="text-sm font-medium text-gray-700">User ID: {notif.user_id}</span>
                              ) : (
                                <Badge variant="info">{isRTL ? 'للجميع' : 'Broadcast'}</Badge>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm text-gray-900 font-medium">{isRTL ? notif.title_ar : notif.title_fr}</div>
                              <div className="text-xs text-gray-500 line-clamp-1">{isRTL ? notif.message_ar : notif.message_fr}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <Badge variant={notif.type}>{notif.type}</Badge>
                            </td>
                          </tr>
                        ))}
                        {adminNotifications.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-6 py-10 text-center text-gray-500">
                                    {isRTL ? 'لا توجد تنبيهات مرسلة' : 'Aucune notification envoyée'}
                                </td>
                            </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'meters' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1F2937]">
                {isRTL ? 'إدارة عدادات المستخدمين' : 'Gestion des compteurs'}
              </h2>
            </div>
            
            <div className="overflow-hidden border border-gray-200 rounded-lg">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">{t('name')}</th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">{t('meterNumber')}</th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">{t('service')}</th>
                    <th className="px-4 py-3 text-start text-xs font-semibold text-[#6B7280] uppercase tracking-wider">{t('status')}</th>
                    <th className="px-4 py-3 text-end text-xs font-semibold text-[#6B7280] uppercase tracking-wider">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {meters.map((m) => (
                    <tr key={m.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-[#1F2937]">{m.userName}</div>
                        <div className="text-xs text-gray-500">{m.userEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-[#4B5563] font-mono">{m.meterNumber}</td>
                      <td className="px-4 py-3">
                        <Badge variant={m.serviceType === 'electricity' ? 'info' : 'warning'}>
                          {m.serviceType === 'electricity' ? (isRTL ? 'كهرباء' : 'Électricité') : (isRTL ? 'غاز' : 'Gaz')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={m.isVerified == 1 ? 'success' : 'warning'}>
                          {m.isVerified == 1 ? (isRTL ? 'مفعل' : 'Vérifié') : (isRTL ? 'قيد الانتظار' : 'En attente')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="flex items-center justify-end gap-2">
                          {(!m.isVerified || m.isVerified == 0) && (
                            <button
                              onClick={() => handleVerifyMeter(m.id, 1)}
                              className="px-3 py-1 bg-green-600 text-white text-xs font-bold rounded-lg hover:bg-green-700 transition-all flex items-center gap-1"
                            >
                              <CheckCircle className="w-3 h-3" />
                              {isRTL ? 'موافقة' : 'Approuver'}
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteMeter(m.id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                            title={isRTL ? 'حذف' : 'Supprimer'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {meters.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                        {isRTL ? 'لا توجد عدادات مسجلة' : 'Aucun compteur enregistré'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Complaint Details Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className={cn('sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between', isRTL && 'flex-row-reverse')}>
              <div className={isRTL ? 'text-right' : ''}>
                <h2 className="text-xl font-semibold text-[#1F2937]">{t('complaintDetails')}</h2>
                <p className="text-sm text-[#6B7280] mt-1">{selectedComplaint.id}</p>
              </div>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-[#6B7280]" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#6B7280] uppercase mb-1 block">
                    {isRTL ? 'اسم الزبون' : 'Nom du client'}
                  </label>
                  <p className="text-sm font-medium text-[#1F2937]">
                    {isRTL ? selectedComplaint.userName : selectedComplaint.userNameFr}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6B7280] uppercase mb-1 block">
                    {t('dateSubmitted')}
                  </label>
                  <p className="text-sm font-medium text-[#1F2937]">
                    {selectedComplaint.dateSubmitted}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6B7280] uppercase mb-1 block">
                    {t('customerNumber')}
                  </label>
                  <p className="text-sm font-medium text-[#1F2937]">
                    {selectedComplaint.customerNumber}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6B7280] uppercase mb-1 block">
                    {t('meterNumber')}
                  </label>
                  <p className="text-sm font-medium text-[#1F2937]">
                    {selectedComplaint.meterNumber}
                  </p>
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="text-xs font-semibold text-[#6B7280] uppercase mb-1 block">
                  {t('subject')}
                </label>
                <p className="text-sm font-medium text-[#1F2937] bg-gray-50 p-3 rounded-lg">
                  {isRTL ? selectedComplaint.subject : selectedComplaint.subjectFr}
                </p>
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-semibold text-[#6B7280] uppercase mb-1 block">
                  {t('description')}
                </label>
                <p className="text-sm text-[#1F2937] bg-gray-50 p-4 rounded-lg leading-relaxed">
                  {isRTL ? selectedComplaint.description : selectedComplaint.descriptionFr}
                </p>
              </div>

              {/* Attachments */}
              <div>
                <label className="text-xs font-semibold text-[#6B7280] uppercase mb-2 block">
                  {t('attachments')}
                </label>
                {selectedComplaint.attachments && selectedComplaint.attachments.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedComplaint.attachments.map((file: string, index: number) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-[#008AC9] rounded-lg text-sm"
                      >
                        <FileText className="w-4 h-4" />
                        <span>{file}</span>
                        <Download className="w-4 h-4 cursor-pointer hover:text-[#006FA1]" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#6B7280] italic">
                    {t('noAttachments')}
                  </p>
                )}
              </div>

              {/* Current Status */}
              <div>
                <label className="text-xs font-semibold text-[#6B7280] uppercase mb-2 block">
                  {isRTL ? 'الحالة الحالية' : 'Statut actuel'}
                </label>
                {getStatusBadge(selectedComplaint.status)}
              </div>

              {/* Divider */}
              <div className="border-t border-gray-200"></div>

              {/* Admin Section */}
              <div className="bg-gradient-to-br from-blue-50 to-green-50 p-4 rounded-xl space-y-4">
                <h3 className="font-semibold text-[#1F2937] flex items-center gap-2">
                  <Edit className="w-5 h-5 text-[#008AC9]" />
                  {isRTL ? 'قسم الإدارة' : 'Section Administration'}
                </h3>

                {/* Status Update */}
                <div>
                  <label className="text-sm font-medium text-[#1F2937] mb-2 block">
                    {t('updateStatus')}
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as 'pending' | 'inProgress' | 'resolved')}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] bg-white"
                  >
                    <option value="pending">{t('pending')}</option>
                    <option value="inProgress">{t('inProgress')}</option>
                    <option value="resolved">{t('resolved')}</option>
                  </select>
                </div>

                {/* Admin Comments */}
                <div>
                  <label className="text-sm font-medium text-[#1F2937] mb-2 block">
                    {t('adminComments')}
                  </label>
                  <textarea
                    value={adminComment}
                    onChange={(e) => setAdminComment(e.target.value)}
                    placeholder={isRTL ? 'أضف ملاحظاتك أو تعليقاتك هنا...' : 'Ajoutez vos notes ou commentaires ici...'}
                    rows={4}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] resize-none"
                  />
                </div>

                {/* Action Buttons */}
                <div className={cn('flex items-center gap-3', isRTL && 'flex-row-reverse')}>
                  <button
                    onClick={handleUpdateComplaint}
                    disabled={complaintUpdateStatus === 'success'}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#008AC9] to-[#00A651] text-white rounded-lg font-medium transition-all',
                      complaintUpdateStatus === 'success' ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'
                    )}
                  >
                    {complaintUpdateStatus === 'success' ? (
                      <>
                        <CheckCircle className="w-5 h-5" />
                        {isRTL ? 'تم التحديث' : 'Mis à jour'}
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5" />
                        {isRTL ? 'حفظ التحديثات' : 'Sauvegarder les modifications'}
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setSelectedComplaint(null)}
                    className="px-4 py-2.5 bg-white border border-gray-300 text-[#1F2937] rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    {t('cancel')}
                  </button>
                </div>

                {complaintUpdateStatus === 'success' && (
                  <SuccessMessage
                    message={t('complaintUpdated')}
                    isRTL={isRTL}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tariff Edit Modal */}
      {editingTariff && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
            <div className={cn('bg-gradient-to-r from-[#008AC9] to-[#00A651] rounded-t-xl px-6 py-4 flex items-center justify-between', isRTL && 'flex-row-reverse')}>
              <div className={cn('text-white', isRTL && 'text-right')}>
                <h2 className="text-xl font-semibold">{isRTL ? 'تعديل التعريفة' : 'Modifier le tarif'}</h2>
                <p className="text-sm opacity-90 mt-0.5">{editingTariff.name}</p>
              </div>
              <button
                onClick={() => setEditingTariff(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Range Display */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {t('tierRange')}
                </label>
                <input
                  type="text"
                  value={editingTariff.range}
                  onChange={(e) => setEditingTariff({ ...editingTariff, range: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] bg-white text-[#1F2937]"
                  placeholder={isRTL ? "مثال: kWh 100 - 0" : "ex: 0 - 100 kWh"}
                />
              </div>

              {/* Price Input */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {isRTL ? 'السعر لكل وحدة' : 'Prix par unité'} ({unit})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.001"
                    value={editingTariff.price}
                    onChange={(e) => setEditingTariff({ ...editingTariff, price: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                    placeholder="0.000"
                  />
                  <div className="absolute end-4 top-1/2 -translate-y-1/2 text-[#6B7280] font-medium">
                    {t('DA')}
                  </div>
                </div>
                <p className="text-xs text-[#6B7280] mt-1">
                  {isRTL ? 'أدخل السعر بالدينار الجزائري' : 'Entrez le prix en Dinars algériens'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className={cn('flex items-center gap-3 pt-2', isRTL && 'flex-row-reverse')}>
                <button
                  onClick={handleSaveTariff}
                  disabled={tariffEditStatus === 'success'}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#008AC9] to-[#00A651] text-white rounded-lg font-medium transition-all',
                    tariffEditStatus === 'success' ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'
                  )}
                >
                  {tariffEditStatus === 'success' ? (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {isRTL ? 'تم الحفظ' : 'Enregistré'}
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {isRTL ? 'حفظ التغييرات' : 'Enregistrer'}
                    </>
                  )}
                </button>
                <button
                  onClick={() => setEditingTariff(null)}
                  className="px-4 py-2.5 bg-white border border-gray-300 text-[#1F2937] rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  {t('cancel')}
                </button>
              </div>

              {tariffEditStatus === 'success' && (
                <SuccessMessage
                  message={isRTL ? 'تم تحديث التعريفة بنجاح' : 'Tarif mis à jour avec succès'}
                  isRTL={isRTL}
                />
              )}
              {tariffEditStatus === 'error' && (
                <ErrorMessage
                  message={isRTL ? 'حدث خطأ أثناء حفظ التعريفة.' : 'Une erreur est survenue lors de l\'enregistrement.'}
                  isRTL={isRTL}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* User Add/Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 pt-10">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh]">
            <div className={cn('shrink-0 bg-gradient-to-r from-[#008AC9] to-[#00A651] rounded-t-xl px-6 py-4 flex items-center justify-between', isRTL && 'flex-row-reverse')}>
              <div className={cn('text-white', isRTL && 'text-right')}>
                <h2 className="text-xl font-semibold">
                  {editingUser.id ? (isRTL ? 'تعديل المستخدم' : 'Modifier l\'utilisateur') : (isRTL ? 'إضافة مستخدم' : 'Ajouter un utilisateur')}
                </h2>
                {editingUser.id && (
                  <p className="text-sm opacity-90 mt-0.5">
                    {isRTL ? editingUser.name : editingUser.nameFr || editingUser.name}
                  </p>
                )}
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Name (Arabic) */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {isRTL ? 'الاسم (بالعربية)' : 'Nom (en arabe)'}
                </label>
                <input
                  type="text"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                  placeholder={isRTL ? 'أدخل الاسم بالعربية' : 'Entrez le nom en arabe'}
                  dir="rtl"
                />
              </div>

              {/* Name (French) */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {isRTL ? 'الاسم (بالفرنسية)' : 'Nom (en français)'}
                </label>
                <input
                  type="text"
                  value={editingUser.nameFr}
                  onChange={(e) => setEditingUser({ ...editingUser, nameFr: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                  placeholder={isRTL ? 'أدخل الاسم بالفرنسية' : 'Entrez le nom en français'}
                  dir="ltr"
                />
              </div>

              {/* Email */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {t('email')}
                </label>
                <input
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                  placeholder="exemple@email.com"
                  dir="ltr"
                />
              </div>

              {/* Password */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {isRTL ? 'كلمة المرور' : 'Mot de passe'}
                </label>
                <input
                  type="password"
                  value={editingUser.password || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                  placeholder={editingUser.id ? (isRTL ? 'اتركه فارغاً لعدم التغيير' : 'Laissez vide pour ne pas changer') : '••••••••'}
                  dir="ltr"
                />
              </div>

              {/* Customer Number */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                    {t('customerNumber')}
                  </label>
                  <input
                    type="text"
                    value={editingUser.customerNumber || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, customerNumber: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                    placeholder="e.g. CUST1234"
                  />
                </div>

                {/* Meter Number */}
                <div>
                  <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                    {t('meterNumber')}
                  </label>
                  <input
                    type="text"
                    value={editingUser.meterNumber || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, meterNumber: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                    placeholder="e.g. METER5678"
                  />
                </div>
              </div>

              {/* NIN */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {isRTL ? 'رقم التعريف الوطني' : 'NIN'}
                </label>
                <input
                  type="text"
                  value={editingUser.nin || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, nin: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9]"
                  placeholder="18 digits..."
                />
              </div>

              {/* Role */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {t('role')}
                </label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] bg-white"
                >
                  <option value="user">{t('userRole')}</option>
                  <option value="admin">{t('adminRole')}</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="text-sm font-semibold text-[#1F2937] mb-2 block">
                  {t('status')}
                </label>
                <select
                  value={editingUser.status}
                  onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008AC9] bg-white"
                >
                  <option value="active">{isRTL ? 'نشط' : 'Actif'}</option>
                  <option value="inactive">{isRTL ? 'غير نشط' : 'Inactif'}</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className={cn('flex items-center gap-3 pt-2', isRTL && 'flex-row-reverse')}>
                <button
                  onClick={handleSaveUser}
                  disabled={userEditStatus === 'success'}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#008AC9] to-[#00A651] text-white rounded-lg font-medium transition-all',
                    userEditStatus === 'success' ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'
                  )}
                >
                  {userEditStatus === 'success' ? (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {isRTL ? 'تم الحفظ' : 'Enregistré'}
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {editingUser.id ? (isRTL ? 'حفظ التغييرات' : 'Enregistrer') : (isRTL ? 'إضافة' : 'Ajouter')}
                    </>
                  )}
                </button>
                <button
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2.5 bg-white border border-gray-300 text-[#1F2937] rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  {t('cancel')}
                </button>
              </div>

              {userEditStatus === 'success' && (
                <SuccessMessage
                  message={editingUser.id 
                    ? (isRTL ? 'تم تحديث المستخدم بنجاح' : 'Utilisateur mis à jour avec succès') 
                    : (isRTL ? 'تمت إضافة المستخدم بنجاح' : 'Utilisateur ajouté avec succès')}
                  isRTL={isRTL}
                />
              )}
              {userEditStatus === 'error' && (
                <ErrorMessage
                  message={isRTL ? 'حدث خطأ. تأكد من ملء جميع الحقول المطلوبة (كالاسم والبريد الإلكتروني).' : 'Erreur. Assurez-vous de remplir tous les champs obligatoires.'}
                  isRTL={isRTL}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* User Delete Confirmation Modal */}
      {deletingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className={cn('bg-gradient-to-r from-[#D32F2F] to-[#F44336] rounded-t-xl px-6 py-4 flex items-center justify-between', isRTL && 'flex-row-reverse')}>
              <div className={cn('text-white flex items-center gap-3', isRTL && 'flex-row-reverse')}>
                <div className="p-2 bg-white/20 rounded-lg">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div className={isRTL ? 'text-right' : ''}>
                  <h2 className="text-xl font-semibold">
                    {isRTL ? 'تأكيد الحذف' : 'Confirmer la suppression'}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setDeletingUser(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Warning Message */}
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <XCircle className="w-5 h-5 text-[#D32F2F] flex-shrink-0 mt-0.5" />
                <div className={isRTL ? 'text-right' : ''}>
                  <p className="text-sm font-medium text-[#D32F2F] mb-1">
                    {isRTL ? 'تحذير: هذا الإجراء لا يمكن التراجع عنه' : 'Attention : Cette action est irréversible'}
                  </p>
                  <p className="text-sm text-[#6B7280]">
                    {isRTL 
                      ? 'سيتم حذف جميع بيانات المستخدم بشكل دائم' 
                      : 'Toutes les données de l\'utilisateur seront définitivement supprimées'}
                  </p>
                </div>
              </div>

              {/* User Info */}
              <div className={cn('p-4 bg-gray-50 rounded-lg', isRTL && 'text-right')}>
                <p className="text-sm text-[#6B7280] mb-1">
                  {isRTL ? 'هل أنت متأكد من حذف المستخدم:' : 'Êtes-vous sûr de vouloir supprimer l\'utilisateur :'}
                </p>
                <p className="text-lg font-semibold text-[#1F2937]">
                  {isRTL ? deletingUser.name : deletingUser.nameFr}
                </p>
              </div>

              {/* Action Buttons */}
              <div className={cn('flex items-center gap-3 pt-2', isRTL && 'flex-row-reverse')}>
                <button
                  onClick={handleDeleteUser}
                  disabled={userDeleteStatus === 'success'}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#D32F2F] to-[#F44336] text-white rounded-lg font-medium transition-all',
                    userDeleteStatus === 'success' ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'
                  )}
                >
                  {userDeleteStatus === 'success' ? (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {isRTL ? 'تم الحذف' : 'Supprimé'}
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-5 h-5" />
                      {isRTL ? 'نعم، احذف المستخدم' : 'Oui, supprimer'}
                    </>
                  )}
                </button>
                <button
                  onClick={() => setDeletingUser(null)}
                  className="flex-1 px-4 py-2.5 bg-white border border-gray-300 text-[#1F2937] rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  {isRTL ? 'إلغاء' : 'Annuler'}
                </button>
              </div>

              {userDeleteStatus === 'success' && (
                <SuccessMessage
                  message={isRTL ? 'تم حذف المستخدم بنجاح' : 'Utilisateur supprimé avec succès'}
                  isRTL={isRTL}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tariff Delete Confirmation Modal */}
      {deletingTariff && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className={cn('bg-gradient-to-r from-[#D32F2F] to-[#F44336] rounded-t-xl px-6 py-4 flex items-center justify-between', isRTL && 'flex-row-reverse')}>
              <div className={cn('text-white flex items-center gap-3', isRTL && 'flex-row-reverse')}>
                <div className="p-2 bg-white/20 rounded-lg">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div className={isRTL ? 'text-right' : ''}>
                  <h2 className="text-xl font-semibold">
                    {isRTL ? 'تأكيد الحذف' : 'Confirmer la suppression'}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setDeletingTariff(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <XCircle className="w-5 h-5 text-[#D32F2F] flex-shrink-0 mt-0.5" />
                <div className={isRTL ? 'text-right' : ''}>
                  <p className="text-sm font-medium text-[#D32F2F] mb-1">
                    {isRTL ? 'تحذير: لقد اخترت حذف الشريحة.' : 'Attention : Vous avez choisi de supprimer ce tarif.'}
                  </p>
                </div>
              </div>

              <div className={cn('p-4 bg-gray-50 rounded-lg', isRTL && 'text-right')}>
                <p className="text-sm text-[#6B7280] mb-1">
                  {isRTL ? 'الشريحة المحددة للحذف:' : 'Tarif sélectionné pour suppression :'}
                </p>
                <p className="text-lg font-semibold text-[#1F2937]">
                  {deletingTariff.name}
                </p>
              </div>

              <div className={cn('flex items-center gap-3 pt-2', isRTL && 'flex-row-reverse')}>
                <button
                  onClick={handleDeleteTariff}
                  disabled={tariffDeleteStatus === 'success'}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#D32F2F] to-[#F44336] text-white rounded-lg font-medium transition-all',
                    tariffDeleteStatus === 'success' ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'
                  )}
                >
                  {tariffDeleteStatus === 'success' ? (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {isRTL ? 'تم الحذف' : 'Supprimé'}
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-5 h-5" />
                      {isRTL ? 'نعم، احذف الشريحة' : 'Oui, supprimer'}
                    </>
                  )}
                </button>
                <button
                  onClick={() => setDeletingTariff(null)}
                  className="flex-1 px-4 py-2.5 bg-white border border-gray-300 text-[#1F2937] rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  {isRTL ? 'إلغاء' : 'Annuler'}
                </button>
              </div>

              {tariffDeleteStatus === 'success' && (
                <SuccessMessage
                  message={isRTL ? 'تم حذف الشريحة بنجاح' : 'Tarif supprimé avec succès'}
                  isRTL={isRTL}
                />
              )}
              {tariffDeleteStatus === 'error' && (
                <ErrorMessage
                  message={isRTL ? 'حدث خطأ أثناء الحذف.' : 'Une erreur s\'est produite lors de la suppression.'}
                  isRTL={isRTL}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Database, Users, DollarSign, HardDrive, Activity, Clock, TrendingUp, Server } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { cn } from '../lib/utils';
import { Badge } from '../components/ui/Badge';

interface SystemHealthCard {
  id: string;
  title: string;
  value: string;
  status: 'healthy' | 'warning' | 'error';
  lastUpdate: string;
  icon: React.ElementType;
  details: string;
}

interface ActivityLog {
  id: number;
  action: string;
  adminUser: string;
  timestamp: string;
  type: 'import' | 'update' | 'create' | 'delete' | 'system';
  status: 'success' | 'error';
}

export function SystemStatus() {
  const { t, isRTL } = useLanguage();
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}api/admin.php?action=get_logs`);
        const data = await res.json();
        if (data.success) {
          setActivityLogs(data.logs);
          setStats(data.stats);
        }
      } catch (err) {
        console.error("Failed to load logs", err);
      } finally {
        setLoadingLogs(false);
      }
    };
    loadLogs();
  }, []);

  const systemHealthCards: SystemHealthCard[] = [
    {
      id: 'data-imports',
      title: isRTL ? 'استيراد البيانات' : 'Imports de données',
      value: stats ? stats.totalReadings.toLocaleString() : '...',
      status: 'healthy',
      lastUpdate: isRTL ? 'محدث' : 'À jour',
      icon: Database,
      details: isRTL ? 'إجمالي السجلات في النظام' : 'Enregistrements totaux',
    },
    {
      id: 'tariff-config',
      title: isRTL ? 'تكوين التعريفات' : 'Configuration tarifs',
      value: stats ? stats.activeTariffs.toString() : '...',
      status: 'healthy',
      lastUpdate: isRTL ? 'محدث' : 'À jour',
      icon: DollarSign,
      details: isRTL ? 'شرائح تعريفية نشطة' : 'tranches tarifaires actives',
    },
    {
      id: 'users',
      title: isRTL ? 'المستخدمون المسجلون' : 'Utilisateurs inscrits',
      value: stats ? stats.totalUsers.toString() : '...',
      status: 'healthy',
      lastUpdate: isRTL ? 'الآن' : 'Maintenant',
      icon: Users,
      details: isRTL ? 'إجمالي الحسابات' : 'Comptes totaux',
    },
    {
      id: 'audit-logs',
      title: isRTL ? 'سجلات النشاط' : 'Slogs d\'audit',
      value: stats ? stats.totalLogs.toLocaleString() : '...',
      status: 'healthy',
      lastUpdate: isRTL ? 'مستمر' : 'Continu',
      icon: Activity,
      details: isRTL ? 'إجراءات مسجلة' : 'Actions enregistrées',
    },
  ];

  // Calculate pagination
  const totalPages = Math.ceil(activityLogs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, activityLogs.length);
  const paginatedLogs = activityLogs.slice(startIndex, endIndex);

  // Pagination handlers
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const goToPrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getStatusColor = (status: 'healthy' | 'warning' | 'error') => {
    switch (status) {
      case 'healthy':
        return 'text-[#00A651]';
      case 'warning':
        return 'text-[#F9A825]';
      case 'error':
        return 'text-[#D32F2F]';
    }
  };

  const getStatusBg = (status: 'healthy' | 'warning' | 'error') => {
    switch (status) {
      case 'healthy':
        return 'bg-green-50';
      case 'warning':
        return 'bg-yellow-50';
      case 'error':
        return 'bg-red-50';
    }
  };

  const getActivityIcon = (type: ActivityLog['type']) => {
    switch (type) {
      case 'import':
        return Database;
      case 'update':
        return Activity;
      case 'create':
        return Users;
      case 'delete':
        return AlertCircle;
      case 'system':
        return Server;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={isRTL ? 'text-right' : ''}>
        <h1 className="text-2xl font-semibold text-[#1F2937] mb-1">
          {isRTL ? 'حالة النظام والتدقيق' : 'État système et audit'}
        </h1>
        <p className="text-sm text-[#4B5563]">
          {isRTL
            ? 'مراقبة صحة النظام وسجل نشاط المسؤولين'
            : 'Surveillance de la santé système et journal d\'activité admin'}
        </p>
      </div>

      {/* System Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {systemHealthCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className={cn(
                'bg-white rounded-xl shadow-sm border border-gray-100 p-6 transition-all hover:shadow-md',
                getStatusBg(card.status)
              )}
            >
              <div className={cn('flex items-start justify-between mb-4', isRTL && 'flex-row-reverse')}>
                <div className={isRTL ? 'text-right' : ''}>
                  <p className="text-sm font-medium text-[#4B5563] mb-1">{card.title}</p>
                  <p className="text-2xl font-bold text-[#1F2937]">{card.value}</p>
                </div>
                <div className={cn('p-3 rounded-lg', getStatusBg(card.status))}>
                  <Icon className={cn('w-6 h-6', getStatusColor(card.status))} />
                </div>
              </div>
              <div className={cn('flex items-center gap-2', isRTL && 'flex-row-reverse')}>
                {card.status === 'healthy' ? (
                  <CheckCircle className="w-4 h-4 text-[#00A651]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#F9A825]" />
                )}
                <span className="text-xs text-[#4B5563]">{card.lastUpdate}</span>
              </div>
              <p className={cn('text-xs text-[#4B5563] mt-2', isRTL && 'text-right')}>
                {card.details}
              </p>
            </div>
          );
        })}
      </div>

      {/* Quick Stats */}
      <div className="bg-gradient-to-br from-[#008AC9] to-[#00A651] rounded-xl shadow-lg p-6 text-white">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className={cn('flex items-center gap-4', isRTL && 'flex-row-reverse text-right')}>
            <div className="p-3 bg-white/20 rounded-lg">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm opacity-90">{isRTL ? 'معدل الاستيراد' : 'Taux d\'import'}</p>
              <p className="text-2xl font-bold">{stats ? `${stats.importRate}%` : '...'}</p>
            </div>
          </div>
          <div className={cn('flex items-center gap-4', isRTL && 'flex-row-reverse text-right')}>
            <div className="p-3 bg-white/20 rounded-lg">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm opacity-90">{isRTL ? 'وقت تشغيل النظام' : 'Uptime système'}</p>
              <p className="text-2xl font-bold">
                {stats ? (
                  stats.uptime > 24 
                    ? `${(stats.uptime / 24).toFixed(1)} ${isRTL ? 'يوم' : 'jours'}`
                    : `${stats.uptime} ${isRTL ? 'ساعة' : 'h'}`
                ) : '...'}
              </p>
            </div>
          </div>
          <div className={cn('flex items-center gap-4', isRTL && 'flex-row-reverse text-right')}>
            <div className="p-3 bg-white/20 rounded-lg">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm opacity-90">{isRTL ? 'حجم قاعدة البيانات' : 'Taille DB'}</p>
              <p className="text-2xl font-bold">
                {stats ? (
                  stats.dbSize > 1024 
                    ? `${(stats.dbSize / 1024).toFixed(2)} GB`
                    : `${stats.dbSize} MB`
                ) : '...'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Log Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className={cn('text-lg font-semibold text-[#1F2937]', isRTL && 'text-right')}>
            {isRTL ? 'سجل نشاط المسؤولين' : 'Journal d\'activité administrateurs'}
          </h2>
          <p className={cn('text-sm text-[#4B5563] mt-1', isRTL && 'text-right')}>
            {isRTL ? 'آخر 20 إجراء من قبل المسؤولين' : 'Les 20 dernières actions administrateurs'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className={cn('px-6 py-3 text-xs font-semibold text-[#4B5563] uppercase tracking-wider', isRTL ? 'text-right' : 'text-left')}>
                  {isRTL ? 'الإجراء' : 'Action'}
                </th>
                <th className={cn('px-6 py-3 text-xs font-semibold text-[#4B5563] uppercase tracking-wider', isRTL ? 'text-right' : 'text-left')}>
                  {isRTL ? 'المسؤول' : 'Administrateur'}
                </th>
                <th className={cn('px-6 py-3 text-xs font-semibold text-[#4B5563] uppercase tracking-wider', isRTL ? 'text-right' : 'text-left')}>
                  {isRTL ? 'التاريخ والوقت' : 'Date et heure'}
                </th>
                <th className={cn('px-6 py-3 text-xs font-semibold text-[#4B5563] uppercase tracking-wider', isRTL ? 'text-right' : 'text-left')}>
                  {isRTL ? 'الحالة' : 'Statut'}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {paginatedLogs.map((log) => {
                const Icon = getActivityIcon(log.type);
                return (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className={cn('flex items-center gap-3', isRTL && 'flex-row-reverse')}>
                        <div className="p-2 bg-gray-100 rounded-lg">
                          <Icon className="w-4 h-4 text-[#4B5563]" />
                        </div>
                        <span className={cn('text-sm text-[#1F2937]', isRTL && 'text-right')}>
                          {log.action}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn('text-sm font-medium text-[#1F2937]', isRTL && 'text-right block')}>
                        {log.adminUser}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className={cn('flex items-center gap-2 text-sm text-[#4B5563]', isRTL && 'flex-row-reverse')}>
                        <Clock className="w-4 h-4" />
                        <span>{log.timestamp}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={log.status === 'success' ? 'success' : 'error'}>
                        {log.status === 'success'
                          ? isRTL
                            ? 'نجح'
                            : 'Succès'
                          : isRTL
                          ? 'فشل'
                          : 'Échec'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className={cn('p-4 border-t border-gray-100 flex items-center justify-between', isRTL && 'flex-row-reverse')}>
          <p className="text-sm text-[#4B5563]">
            {isRTL 
              ? `عرض ${startIndex + 1}-${endIndex} من ${activityLogs.length} سجل`
              : `Affichage de ${startIndex + 1}-${endIndex} sur ${activityLogs.length} enregistrements`
            }
          </p>
          <div className={cn('flex gap-2', isRTL && 'flex-row-reverse')}>
            <button 
              className={cn(
                'px-3 py-1 border border-gray-300 rounded-lg text-sm text-[#4B5563] transition-colors',
                currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
              )}
              onClick={goToPrevious}
              disabled={currentPage === 1}
            >
              {isRTL ? 'السابق' : 'Précédent'}
            </button>
            {Array.from({ length: totalPages }, (_, index) => (
              <button
                key={index + 1}
                className={cn(
                  'px-3 py-1 rounded-lg text-sm transition-colors',
                  index + 1 === currentPage 
                    ? 'bg-[#008AC9] text-white hover:bg-[#006FA1]' 
                    : 'border border-gray-300 text-[#4B5563] hover:bg-gray-50'
                )}
                onClick={() => goToPage(index + 1)}
              >
                {index + 1}
              </button>
            ))}
            <button 
              className={cn(
                'px-3 py-1 border border-gray-300 rounded-lg text-sm text-[#4B5563] transition-colors',
                currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
              )}
              onClick={goToNext}
              disabled={currentPage === totalPages}
            >
              {isRTL ? 'التالي' : 'Suivant'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
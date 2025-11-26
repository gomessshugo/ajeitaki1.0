'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import { 
  Calendar, Clock, MapPin, User, Phone, Mail, 
  CheckCircle, XCircle, AlertCircle, ArrowLeft
} from 'lucide-react';
import Link from 'next/link';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import { 
  listenToProfessionalSchedules,
  updateScheduleStatus,
  ScheduledService 
} from '@/services/scheduling';
import { getDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function ProfessionalAgendaPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [schedules, setSchedules] = useState<ScheduledService[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [clientInfo, setClientInfo] = useState<Record<string, any>>({});
  
  // Garantir que o tema seja aplicado corretamente
  useEffect(() => {
    const savedTheme = localStorage.getItem('ajeitaki-theme') || theme;
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.body.className = savedTheme === 'dark' ? 'bg-neutral-black' : 'bg-gray-50';
  }, [theme]);
  
  const isDark = theme === 'dark' || localStorage.getItem('ajeitaki-theme') === 'dark';
  const bgMain = isDark ? 'bg-neutral-black' : 'bg-gray-50';
  const bgCard = isDark ? 'bg-neutral-black-light/50' : 'bg-white';
  const textPrimary = isDark ? 'text-white' : 'text-neutral-black';
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600';
  const borderColor = isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-200';

  useEffect(() => {
    if (!user) {
      router.push('/professional/login');
      return;
    }

    const unsubscribe = listenToProfessionalSchedules(user.uid, (schedules) => {
      setSchedules(schedules);
      setLoading(false);
      
      // Buscar informações dos clientes
      schedules.forEach(async (schedule) => {
        if (!clientInfo[schedule.clientId]) {
          try {
            const clientDoc = await getDoc(doc(db, 'users', schedule.clientId));
            if (clientDoc.exists()) {
              setClientInfo(prev => ({
                ...prev,
                [schedule.clientId]: clientDoc.data()
              }));
            }
          } catch (error) {
            console.error('Erro ao buscar cliente:', error);
          }
        }
      });
    });

    return () => unsubscribe();
  }, [user]);

  const formatDate = (date: Date | any) => {
    if (!date) return '';
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (time: string) => {
    return time;
  };

  const getStatusBadge = (status: ScheduledService['status']) => {
    const badges = {
      scheduled: { label: 'Agendado', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
      confirmed: { label: 'Confirmado', color: 'bg-green-500/20 text-green-300 border-green-500/30' },
      in_progress: { label: 'Em Andamento', color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
      completed: { label: 'Concluído', color: 'bg-gray-500/20 text-gray-300 border-gray-500/30' },
      cancelled: { label: 'Cancelado', color: 'bg-red-500/20 text-red-300 border-red-500/30' }
    };

    const badge = badges[status] || badges.scheduled;
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${badge.color}`}>
        {badge.label}
      </span>
    );
  };

  const handleStatusChange = async (scheduleId: string, newStatus: ScheduledService['status']) => {
    try {
      await updateScheduleStatus(scheduleId, newStatus);
    } catch (error: any) {
      console.error('Erro ao atualizar status:', error);
      alert(error.message || 'Erro ao atualizar status. Tente novamente.');
    }
  };

  // Filtrar agendamentos por data selecionada
  const filteredSchedules = schedules.filter(schedule => {
    const scheduleDate = schedule.scheduledDate?.toDate ? schedule.scheduledDate.toDate() : new Date(schedule.scheduledDate);
    return scheduleDate.toDateString() === selectedDate.toDateString();
  });

  // Agrupar por data
  const schedulesByDate = schedules.reduce((acc, schedule) => {
    const scheduleDate = schedule.scheduledDate?.toDate ? schedule.scheduledDate.toDate() : new Date(schedule.scheduledDate);
    const dateKey = scheduleDate.toDateString();
    
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(schedule);
    return acc;
  }, {} as Record<string, ScheduledService[]>);

  const sortedDates = Object.keys(schedulesByDate).sort((a, b) => 
    new Date(a).getTime() - new Date(b).getTime()
  );

  if (loading) {
    return (
      <div className={`min-h-screen ${bgMain} flex items-center justify-center`}>
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${bgMain} pb-20`}>
      {/* Header */}
      <div className={`${bgCard} border-b ${borderColor} sticky top-0 z-10`}>
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/professional/dashboard"
              className={`p-2 ${isDark ? 'hover:bg-neutral-black' : 'hover:bg-gray-100'} rounded-lg transition-colors`}
            >
              <ArrowLeft className={`h-5 w-5 ${textPrimary}`} />
            </Link>
            <div className="flex-1">
              <h1 className={`text-xl font-bold ${textPrimary}`}>Agenda</h1>
              <p className={`text-sm ${textSecondary}`}>
                Seus agendamentos e compromissos
              </p>
            </div>
            <Link
              href="/professional/settings/availability"
              className="px-4 py-2 bg-[var(--primary-orange)]/20 hover:bg-[var(--primary-orange)]/30 text-[var(--primary-orange)] rounded-xl font-medium transition-colors text-sm"
            >
              Configurar Horários
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {schedules.length === 0 ? (
          <div className={`${bgCard} border ${borderColor} rounded-2xl p-12 text-center`}>
            <Calendar className={`h-16 w-16 ${textSecondary} mx-auto mb-4`} />
            <h3 className={`text-lg font-bold ${textPrimary} mb-2`}>Nenhum agendamento</h3>
            <p className={textSecondary + ' mb-6'}>
              Quando clientes agendarem serviços, eles aparecerão aqui
            </p>
            <Link
              href="/professional/settings/availability"
              className="inline-block px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all"
            >
              Configurar Disponibilidade
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {sortedDates.map(dateKey => {
              const dateSchedules = schedulesByDate[dateKey];
              const date = new Date(dateKey);
              
              return (
                <div key={dateKey} className={`${bgCard} border ${borderColor} rounded-2xl p-6`}>
                  <div className={`flex items-center gap-3 mb-4 pb-4 border-b ${borderColor}`}>
                    <Calendar className="h-5 w-5 text-[var(--primary-orange)]" />
                    <h2 className={`text-lg font-bold ${textPrimary}`}>
                      {date.toLocaleDateString('pt-BR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </h2>
                    <span className={`ml-auto text-sm ${textSecondary}`}>
                      {dateSchedules.length} agendamento{dateSchedules.length > 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {dateSchedules
                      .sort((a, b) => {
                        const timeA = a.scheduledTime || '00:00';
                        const timeB = b.scheduledTime || '00:00';
                        return timeA.localeCompare(timeB);
                      })
                      .map(schedule => {
                        const client = clientInfo[schedule.clientId] || {};
                        
                        return (
                          <div
                            key={schedule.id}
                            className={`${isDark ? 'bg-neutral-black/50' : 'bg-gray-50'} border ${borderColor} rounded-xl p-4`}
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <Clock className="h-4 w-4 text-[var(--primary-orange)]" />
                                  <span className={`${textPrimary} font-semibold`}>
                                    {formatTime(schedule.scheduledTime)}
                                  </span>
                                  {getStatusBadge(schedule.status)}
                                </div>
                                
                                <div className="space-y-2 mt-3">
                                  <div className={`flex items-center gap-2 text-sm ${textSecondary}`}>
                                    <User className="h-4 w-4" />
                                    <span>{client.name || client.displayName || 'Cliente'}</span>
                                  </div>
                                  
                                  {client.phone && (
                                    <div className={`flex items-center gap-2 text-sm ${textSecondary}`}>
                                      <Phone className="h-4 w-4" />
                                      <span>{client.phone}</span>
                                    </div>
                                  )}
                                  
                                  {client.email && (
                                    <div className={`flex items-center gap-2 text-sm ${textSecondary}`}>
                                      <Mail className="h-4 w-4" />
                                      <span>{client.email}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2 mt-4">
                              {schedule.status === 'scheduled' && (
                                <button
                                  onClick={() => handleStatusChange(schedule.id, 'confirmed')}
                                  className="flex-1 px-4 py-2 bg-green-600/20 hover:bg-green-600/30 border border-green-500/30 text-green-300 rounded-lg text-sm font-medium transition-colors"
                                >
                                  Confirmar
                                </button>
                              )}
                              
                              {schedule.status === 'confirmed' && (
                                <button
                                  onClick={() => handleStatusChange(schedule.id, 'in_progress')}
                                  className="flex-1 px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 rounded-lg text-sm font-medium transition-colors"
                                >
                                  Iniciar
                                </button>
                              )}
                              
                              <Link
                                href={`/professional/jobs?service=${schedule.serviceRequestId}`}
                                className="flex-1 px-4 py-2 bg-[var(--primary-orange)]/20 hover:bg-[var(--primary-orange)]/30 border border-[var(--primary-orange)]/30 text-[var(--primary-orange)] rounded-lg text-sm font-medium transition-colors text-center"
                              >
                                Ver Detalhes
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProfessionalBottomNav />
    </div>
  );
}


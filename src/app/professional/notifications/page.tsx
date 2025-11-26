'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Bell, ArrowLeft, CheckCircle, AlertTriangle, Info, XCircle,
  Check, Trash2, Settings, Sun, Moon, LogOut, Award
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import { listenToUserNotifications, markNotificationAsRead, markAllAsRead, deleteNotification, Notification } from '@/services/notifications';

export default function ProfessionalNotificationsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    console.log('🔥 Iniciando listener de notificações para:', user.uid);

    const unsubscribe = listenToUserNotifications(user.uid, (notificationsData) => {
      console.log('📥 Notificações recebidas:', notificationsData.length);
      setNotifications(notificationsData);
      setLoading(false);
    });

    return () => {
      console.log('🛑 Removendo listener de notificações');
      unsubscribe();
    };
  }, [user]);

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markNotificationAsRead(notificationId);
    } catch (error) {
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      if (!user) return;
      await markAllAsRead(user.uid);
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  const handleDelete = async (notificationId: string) => {
    try {
      if (confirm('Tem certeza que deseja excluir esta notificação?')) {
        await deleteNotification(notificationId);
      }
    } catch (error) {
      console.error('Erro ao excluir notificação:', error);
      alert('Erro ao excluir notificação. Tente novamente.');
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'proposal_accepted':
      case 'service_completed':
      case 'payment_received':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'proposal_rejected':
      case 'service_cancelled':
        return <XCircle className="h-5 w-5 text-red-400" />;
      case 'new_service_request':
      case 'new_proposal':
      case 'new_message':
        return <Bell className="h-5 w-5 text-blue-400" />;
      case 'admin_message':
      case 'system_update':
        return <Info className="h-5 w-5 text-yellow-400" />;
      default:
        return <Bell className="h-5 w-5 text-gray-400" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'proposal_accepted':
      case 'service_completed':
      case 'payment_received':
        return 'border-green-500/30 bg-green-500/10';
      case 'proposal_rejected':
      case 'service_cancelled':
        return 'border-red-500/30 bg-red-500/10';
      case 'new_service_request':
      case 'new_proposal':
      case 'new_message':
        return 'border-blue-500/30 bg-blue-500/10';
      case 'admin_message':
      case 'system_update':
        return 'border-yellow-500/30 bg-yellow-500/10';
      default:
        return 'border-[var(--primary-orange)]/30 bg-[var(--primary-orange)]/10';
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Agora';
    if (minutes < 60) return `${minutes} min atrás`;
    if (hours < 24) return `${hours}h atrás`;
    if (days < 7) return `${days}d atrás`;
    return date.toLocaleDateString('pt-BR');
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="layout-professional min-h-screen pb-24">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/dashboard" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Award className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-white">AjeitaKi Pro</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Profissional</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-white">AjeitaKi Pro</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
              
              <button
                onClick={async () => {
                  const { auth } = await import('@/lib/firebase');
                  await auth.signOut();
                  router.push('/');
                }}
                className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <Bell className="h-6 w-6 text-[var(--primary-orange)]" />
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-4xl font-bold text-white">
                      Notificações
                    </h1>
                    {unreadCount > 0 && (
                      <p className="text-sm text-[var(--primary-orange)] mt-1">
                        {unreadCount} não lida{unreadCount > 1 ? 's' : ''}
                      </p>
                    )}
                  </div>
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg transition-all text-sm"
                  >
                    <Check className="h-4 w-4" />
                    <span className="font-semibold">Marcar todas como lidas</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center space-y-4">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
              <p className="text-white">Carregando notificações...</p>
            </div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-12 text-center">
            <Bell className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">Nenhuma notificação</h2>
            <p className="text-gray-400">Você não tem notificações no momento.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-neutral-black-light/50 border rounded-xl p-4 transition-all ${
                  notification.isRead 
                    ? 'border-gray-700/50' 
                    : `${getNotificationColor(notification.type)} border-l-4`
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className={`font-semibold mb-1 ${notification.isRead ? 'text-gray-400' : 'text-white'}`}>
                          {notification.title}
                        </h3>
                        <p className={`text-sm mb-2 ${notification.isRead ? 'text-gray-500' : 'text-gray-300'}`}>
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(notification.createdAt)}
                        </p>
                      </div>

                      {!notification.isRead && (
                        <div className="w-2 h-2 bg-[var(--primary-orange)] rounded-full flex-shrink-0 mt-2"></div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      {!notification.isRead && (
                        <button
                          onClick={() => handleMarkAsRead(notification.id)}
                          className="px-3 py-1 bg-[var(--primary-orange)]/20 hover:bg-[var(--primary-orange)]/30 text-[var(--primary-orange)] rounded-lg text-xs font-medium transition-colors flex items-center gap-1"
                        >
                          <Check className="h-3 w-3" />
                          Marcar como lida
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(notification.id)}
                        className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-xs font-medium transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" />
                        Excluir
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProfessionalBottomNav />
    </div>
  );
}


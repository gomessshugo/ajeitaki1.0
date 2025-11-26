'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Bell, ArrowLeft, CheckCircle, AlertTriangle, Info, XCircle,
  Check, Trash2, Settings, Sun, Moon, LogOut, Home, MessageSquare, Wallet, User
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { listenToUserNotifications, markNotificationAsRead, markAllAsRead, deleteNotification, Notification } from '@/services/notifications';

export default function ClientNotificationsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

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
  }, [user, router]);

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
        return 'border-gray-500/30 bg-gray-500/10';
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Agora';
    
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
      
      if (diffInSeconds < 60) return 'Agora';
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}min atrás`;
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h atrás`;
      if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d atrás`;
      
      return date.toLocaleDateString('pt-BR', { 
        day: '2-digit', 
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return 'Agora';
    }
  };

  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.isRead)
    : notifications;

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (loading) {
    return (
      <div className="layout-client min-h-screen flex items-center justify-center pb-24">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="layout-client min-h-screen pb-24">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <div className="flex items-center space-x-3">
              <Link href="/cliente" className="p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors">
                <ArrowLeft className="h-5 w-5 text-white" />
              </Link>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">Notificações</h1>
                {unreadCount > 0 && (
                  <p className="text-xs text-[var(--primary-orange)]">{unreadCount} não lidas</p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Filtros e Ações */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-[var(--primary-orange)] text-white'
                  : 'bg-neutral-black-light/50 text-gray-400 hover:text-white border border-[var(--primary-orange)]/30'
              }`}
            >
              Todas ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'unread'
                  ? 'bg-[var(--primary-orange)] text-white'
                  : 'bg-neutral-black-light/50 text-gray-400 hover:text-white border border-[var(--primary-orange)]/30'
              }`}
            >
              Não Lidas ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="px-4 py-2 bg-green-600/20 hover:bg-green-600/30 text-green-400 border border-green-500/30 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
            >
              <Check className="h-4 w-4" />
              Marcar todas como lidas
            </button>
          )}
        </div>

        {/* Lista de Notificações */}
        {filteredNotifications.length === 0 ? (
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-12 text-center">
            <Bell className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">
              {filter === 'unread' ? 'Nenhuma notificação não lida' : 'Nenhuma notificação'}
            </h3>
            <p className="text-gray-400">
              {filter === 'unread' 
                ? 'Você leu todas as suas notificações!' 
                : 'Suas notificações aparecerão aqui'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-neutral-black-light/50 border rounded-xl p-4 transition-all cursor-pointer hover:border-[var(--primary-orange)]/50 ${
                  notification.isRead 
                    ? 'border-gray-700/50' 
                    : `${getNotificationColor(notification.type)} border-l-4`
                }`}
                onClick={() => {
                  // Marcar como lida ao clicar
                  if (!notification.isRead) {
                    handleMarkAsRead(notification.id);
                  }
                  
                  // Navegar baseado no tipo de notificação
                  if (notification.data?.chatId) {
                    router.push(`/chat/${notification.data.chatId}`);
                  } else if (notification.data?.serviceRequestId) {
                    router.push(`/pedidos/${notification.data.serviceRequestId}`);
                  }
                }}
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
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(notification.id);
                          }}
                          className="px-3 py-1 bg-green-600/20 hover:bg-green-600/30 text-green-400 border border-green-500/30 rounded-lg text-xs font-medium transition-colors flex items-center gap-1"
                        >
                          <Check className="h-3 w-3" />
                          Marcar como lida
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(notification.id);
                        }}
                        className="px-3 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-lg text-xs font-medium transition-colors flex items-center gap-1"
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

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}



'use client';

import { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, updateDoc, deleteDoc, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
  Bell, Send, ArrowLeft, Plus, X, AlertTriangle, Info, CheckCircle, 
  Trash2, Eye, Users, UserCheck, Briefcase, Settings, Filter, Search
} from 'lucide-react';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  targetType: 'all' | 'users' | 'professionals';
  priority: 'low' | 'medium' | 'high';
  status: 'sent' | 'draft' | 'scheduled';
  createdAt: any;
  scheduledFor?: any;
  readBy?: string[];
  clickCount?: number;
}

const NotificationTypeIcons = {
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle,
  error: AlertTriangle
};

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'info' as 'info' | 'warning' | 'success' | 'error',
    targetType: 'all' as 'all' | 'users' | 'professionals',
    priority: 'medium' as 'low' | 'medium' | 'high',
    scheduleFor: ''
  });

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      // Carregar do histórico de notificações do admin
      const notificationsQuery = query(
        collection(db, 'admin_notifications'),
        orderBy('createdAt', 'desc')
      );
      const notificationsSnapshot = await getDocs(notificationsQuery);
      const notificationsData = notificationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Notification[];
      setNotifications(notificationsData);
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
      // Se a coleção não existir, usar array vazio
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const createNotification = async () => {
    try {
      if (!formData.title.trim() || !formData.message.trim()) {
        alert('Por favor, preencha título e mensagem');
        return;
      }

      // 🔥 USAR O SERVIÇO DE BROADCAST PARA ENVIAR PARA TODOS OS USUÁRIOS
      const { broadcastNotification } = await import('@/services/notifications');
      
      // Mapear targetType para o formato do serviço
      const userType = formData.targetType === 'all' 
        ? 'all' 
        : formData.targetType === 'users' 
          ? 'client' 
          : 'professional';

      await broadcastNotification({
        userType: userType as 'client' | 'professional' | 'all',
        title: formData.title,
        message: formData.message,
        priority: formData.priority
      });

      // Também salvar no histórico de notificações do admin
      const notificationData = {
        ...formData,
        createdAt: serverTimestamp(),
        status: 'sent' as const,
        readBy: [],
        clickCount: 0
      };

      await addDoc(collection(db, 'admin_notifications'), notificationData);
      
      // Reset form
      setFormData({
        title: '',
        message: '',
        type: 'info',
        targetType: 'all',
        priority: 'medium',
        scheduleFor: ''
      });
      
      setShowModal(false);
      loadNotifications();
      alert('✅ Notificações enviadas com sucesso!');
    } catch (error: any) {
      console.error('Erro ao criar notificação:', error);
      alert('Erro ao enviar notificações: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const deleteNotification = async (notificationId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta notificação?')) {
      return;
    }
    
    try {
      await deleteDoc(doc(db, 'notifications', notificationId));
      setNotifications(notifications.filter(n => n.id !== notificationId));
    } catch (error) {
      console.error('Erro ao excluir notificação:', error);
    }
  };

  const filteredNotifications = notifications.filter(notification => {
    const matchesSearch = notification.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notification.message?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || notification.type === filterType;
    const matchesStatus = filterStatus === 'all' || notification.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const NotificationModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl p-6 max-w-2xl w-full">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Nova Notificação</h2>
          <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-gray-400 text-sm font-medium mb-2">Título</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
              placeholder="Digite o título da notificação"
            />
          </div>

          {/* Message */}
          <div>
            <label className="block text-gray-400 text-sm font-medium mb-2">Mensagem</label>
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              rows={4}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50 resize-none"
              placeholder="Digite a mensagem da notificação"
            />
          </div>

          {/* Type and Target */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 text-sm font-medium mb-2">Tipo</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
              >
                <option value="info">Informação</option>
                <option value="warning">Aviso</option>
                <option value="success">Sucesso</option>
                <option value="error">Erro</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-400 text-sm font-medium mb-2">Público-alvo</label>
              <select
                value={formData.targetType}
                onChange={(e) => setFormData({ ...formData, targetType: e.target.value as any })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
              >
                <option value="all">Todos os usuários</option>
                <option value="users">Apenas clientes</option>
                <option value="professionals">Apenas profissionais</option>
              </select>
            </div>
          </div>

          {/* Priority and Schedule */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 text-sm font-medium mb-2">Prioridade</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
              >
                <option value="low">Baixa</option>
                <option value="medium">Média</option>
                <option value="high">Alta</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-400 text-sm font-medium mb-2">Agendar para (opcional)</label>
              <input
                type="datetime-local"
                value={formData.scheduleFor}
                onChange={(e) => setFormData({ ...formData, scheduleFor: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-4">
            <button
              onClick={() => setShowModal(false)}
              className="px-6 py-3 border border-gray-600 text-gray-400 rounded-xl hover:bg-gray-800"
            >
              Cancelar
            </button>
            <button
              onClick={createNotification}
              disabled={!formData.title || !formData.message}
              className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-xl flex items-center space-x-2"
            >
              <Send className="h-4 w-4" />
              <span>{formData.scheduleFor ? 'Agendar' : 'Enviar'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando notificações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Link href="/admin" className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Notificações</h1>
            <p className="text-gray-400">Gerencie e envie notificações para os usuários</p>
          </div>
        </div>
        
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl"
        >
          <Plus className="h-5 w-5" />
          <span>Nova Notificação</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-200 text-sm">Total Enviadas</p>
              <p className="text-2xl font-bold text-white">{notifications.filter(n => n.status === 'sent').length}</p>
            </div>
            <Bell className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-200 text-sm">Agendadas</p>
              <p className="text-2xl font-bold text-white">{notifications.filter(n => n.status === 'scheduled').length}</p>
            </div>
            <Settings className="h-8 w-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-200 text-sm">Rascunhos</p>
              <p className="text-2xl font-bold text-white">{notifications.filter(n => n.status === 'draft').length}</p>
            </div>
            <Eye className="h-8 w-8 text-green-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 text-sm">Total Cliques</p>
              <p className="text-2xl font-bold text-white">{notifications.reduce((sum, n) => sum + (n.clickCount || 0), 0)}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar notificações..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-700/50 border border-gray-600/50 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/50"
            />
          </div>
          
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
          >
            <option value="all">Todos os tipos</option>
            <option value="info">Informação</option>
            <option value="warning">Aviso</option>
            <option value="success">Sucesso</option>
            <option value="error">Erro</option>
          </select>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
          >
            <option value="all">Todos os status</option>
            <option value="sent">Enviadas</option>
            <option value="scheduled">Agendadas</option>
            <option value="draft">Rascunhos</option>
          </select>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {filteredNotifications.map((notification) => {
          const IconComponent = NotificationTypeIcons[notification.type];
          
          return (
            <div key={notification.id} className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  <div className={`p-3 rounded-full ${
                    notification.type === 'info' ? 'bg-blue-500/20 text-blue-400' :
                    notification.type === 'warning' ? 'bg-yellow-500/20 text-yellow-400' :
                    notification.type === 'success' ? 'bg-green-500/20 text-green-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    <IconComponent className="h-6 w-6" />
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{notification.title}</h3>
                      
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        notification.status === 'sent' ? 'bg-green-500/20 text-green-400' :
                        notification.status === 'scheduled' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-gray-500/20 text-gray-400'
                      }`}>
                        {notification.status === 'sent' ? 'Enviada' :
                         notification.status === 'scheduled' ? 'Agendada' : 'Rascunho'}
                      </span>
                      
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        notification.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                        notification.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-gray-500/20 text-gray-400'
                      }`}>
                        {notification.priority === 'high' ? 'Alta' :
                         notification.priority === 'medium' ? 'Média' : 'Baixa'}
                      </span>
                    </div>
                    
                    <p className="text-gray-300 mb-3">{notification.message}</p>
                    
                    <div className="flex items-center space-x-6 text-sm text-gray-400">
                      <div className="flex items-center space-x-1">
                        {notification.targetType === 'all' ? <Users className="h-4 w-4" /> :
                         notification.targetType === 'professionals' ? <UserCheck className="h-4 w-4" /> :
                         <Briefcase className="h-4 w-4" />}
                        <span>
                          {notification.targetType === 'all' ? 'Todos' :
                           notification.targetType === 'professionals' ? 'Profissionais' : 'Clientes'}
                        </span>
                      </div>
                      
                      <span>
                        {notification.createdAt?.toDate?.()?.toLocaleDateString() || 'Data não disponível'}
                      </span>
                      
                      {notification.clickCount !== undefined && (
                        <span>{notification.clickCount} cliques</span>
                      )}
                      
                      {notification.scheduledFor && (
                        <span>Agendada para: {notification.scheduledFor.toDate?.()?.toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => deleteNotification(notification.id)}
                  className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-400"
                  title="Excluir notificação"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
          );
        })}
        
        {filteredNotifications.length === 0 && (
          <div className="text-center py-12">
            <Bell className="h-12 w-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">Nenhuma notificação encontrada</p>
            <p className="text-gray-500 text-sm">Crie sua primeira notificação para começar</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && <NotificationModal />}
    </div>
  );
}

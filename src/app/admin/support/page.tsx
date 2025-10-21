'use client';

import { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, updateDoc, addDoc, orderBy, where, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
  MessageCircle, ArrowLeft, Plus, X, Search, Filter, Clock, 
  AlertTriangle, CheckCircle, User, Phone, Mail, Calendar,
  Send, Paperclip, Eye, Star, Flag, MessageSquare, Headphones
} from 'lucide-react';

interface SupportTicket {
  id: string;
  userId: string;
  userType: 'client' | 'professional';
  userName: string;
  userEmail: string;
  userPhone?: string;
  subject: string;
  description: string;
  category: 'technical' | 'payment' | 'service' | 'account' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in-progress' | 'waiting-user' | 'resolved' | 'closed';
  assignedTo?: string;
  createdAt: any;
  updatedAt: any;
  responses: {
    id: string;
    from: 'user' | 'admin';
    message: string;
    timestamp: any;
    adminName?: string;
  }[];
  rating?: number;
  tags: string[];
}

const priorityColors = {
  low: 'bg-gray-500/20 text-gray-400',
  medium: 'bg-blue-500/20 text-blue-400',
  high: 'bg-yellow-500/20 text-yellow-400',
  urgent: 'bg-red-500/20 text-red-400'
};

const statusColors = {
  open: 'bg-green-500/20 text-green-400',
  'in-progress': 'bg-blue-500/20 text-blue-400',
  'waiting-user': 'bg-yellow-500/20 text-yellow-400',
  resolved: 'bg-purple-500/20 text-purple-400',
  closed: 'bg-gray-500/20 text-gray-400'
};

export default function AdminSupport() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [newResponse, setNewResponse] = useState('');
  const [sendingResponse, setSendingResponse] = useState(false);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      setLoading(true);
      // Simulando dados de tickets - em produção, viria do Firestore
      const mockTickets: SupportTicket[] = [
        {
          id: '1',
          userId: 'user1',
          userType: 'client',
          userName: 'João Silva',
          userEmail: 'joao@email.com',
          userPhone: '(11) 99999-9999',
          subject: 'Problema com pagamento',
          description: 'Não consegui finalizar o pagamento do serviço. O cartão foi recusado mas o valor foi debitado.',
          category: 'payment',
          priority: 'high',
          status: 'open',
          createdAt: { toDate: () => new Date() },
          updatedAt: { toDate: () => new Date() },
          responses: [],
          tags: ['pagamento', 'cartão', 'débito']
        },
        {
          id: '2',
          userId: 'prof1',
          userType: 'professional',
          userName: 'Maria Santos',
          userEmail: 'maria@email.com',
          userPhone: '(11) 88888-8888',
          subject: 'Dificuldade para receber pagamentos',
          description: 'Não estou conseguindo receber os pagamentos dos serviços realizados. Já se passaram 3 dias.',
          category: 'payment',
          priority: 'urgent',
          status: 'in-progress',
          assignedTo: 'Admin João',
          createdAt: { toDate: () => new Date(Date.now() - 86400000) },
          updatedAt: { toDate: () => new Date() },
          responses: [
            {
              id: '1',
              from: 'admin',
              message: 'Olá Maria, estamos verificando sua conta. Em breve retornaremos.',
              timestamp: { toDate: () => new Date() },
              adminName: 'Admin João'
            }
          ],
          tags: ['pagamento', 'profissional', 'saque']
        }
      ];
      setTickets(mockTickets);
    } catch (error) {
      console.error('Erro ao carregar tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateTicketStatus = async (ticketId: string, status: string) => {
    try {
      // Em produção, atualizaria no Firestore
      setTickets(tickets.map(ticket => 
        ticket.id === ticketId 
          ? { ...ticket, status: status as any, updatedAt: { toDate: () => new Date() } }
          : ticket
      ));
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    }
  };

  const sendResponse = async () => {
    if (!selectedTicket || !newResponse.trim()) return;

    setSendingResponse(true);
    
    try {
      const response = {
        id: Date.now().toString(),
        from: 'admin' as const,
        message: newResponse.trim(),
        timestamp: { toDate: () => new Date() },
        adminName: 'Admin Sistema'
      };

      // Atualizar o ticket com a nova resposta
      const updatedTicket = {
        ...selectedTicket,
        responses: [...selectedTicket.responses, response],
        status: 'waiting-user' as const,
        updatedAt: { toDate: () => new Date() }
      };

      setTickets(tickets.map(ticket => 
        ticket.id === selectedTicket.id ? updatedTicket : ticket
      ));
      setSelectedTicket(updatedTicket);
      setNewResponse('');
    } catch (error) {
      console.error('Erro ao enviar resposta:', error);
    }

    setSendingResponse(false);
  };

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.userEmail.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || ticket.priority === filterPriority;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const TicketModal = ({ ticket, onClose }: { ticket: SupportTicket; onClose: () => void }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Ticket #{ticket.id}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Ticket Info */}
            <div className="bg-gray-800/50 rounded-xl p-4">
              <h3 className="text-lg font-semibold text-white mb-4">{ticket.subject}</h3>
              <p className="text-gray-300 mb-4">{ticket.description}</p>
              
              <div className="flex flex-wrap gap-2">
                {ticket.tags.map((tag, index) => (
                  <span key={index} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-sm">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Conversation */}
            <div className="bg-gray-800/50 rounded-xl p-4">
              <h4 className="text-lg font-semibold text-white mb-4">Conversa</h4>
              
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {ticket.responses.map((response) => (
                  <div key={response.id} className={`flex ${response.from === 'admin' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-xl ${
                      response.from === 'admin' 
                        ? 'bg-green-600 text-white' 
                        : 'bg-gray-700 text-white'
                    }`}>
                      <p className="text-sm">{response.message}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {response.from === 'admin' && response.adminName} • {response.timestamp.toDate().toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* New Response */}
              <div className="mt-4 pt-4 border-t border-gray-700">
                <div className="flex space-x-3">
                  <textarea
                    value={newResponse}
                    onChange={(e) => setNewResponse(e.target.value)}
                    placeholder="Digite sua resposta..."
                    className="flex-1 bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/50 resize-none"
                    rows={3}
                  />
                  <button
                    onClick={sendResponse}
                    disabled={sendingResponse || !newResponse.trim()}
                    className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-xl flex items-center space-x-2"
                  >
                    <Send className="h-4 w-4" />
                    <span>{sendingResponse ? 'Enviando...' : 'Enviar'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* User Info */}
            <div className="bg-gray-800/50 rounded-xl p-4">
              <h4 className="text-lg font-semibold text-white mb-4">Informações do Usuário</h4>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4 text-gray-400" />
                  <span className="text-white">{ticket.userName}</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    ticket.userType === 'professional' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'
                  }`}>
                    {ticket.userType === 'professional' ? 'Profissional' : 'Cliente'}
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-300">{ticket.userEmail}</span>
                </div>
                
                {ticket.userPhone && (
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-300">{ticket.userPhone}</span>
                  </div>
                )}
                
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-300">
                    Criado em {ticket.createdAt.toDate().toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-gray-800/50 rounded-xl p-4">
              <h4 className="text-lg font-semibold text-white mb-4">Ações</h4>
              
              <div className="space-y-3">
                <select
                  value={ticket.status}
                  onChange={(e) => updateTicketStatus(ticket.id, e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
                >
                  <option value="open">Aberto</option>
                  <option value="in-progress">Em Andamento</option>
                  <option value="waiting-user">Aguardando Usuário</option>
                  <option value="resolved">Resolvido</option>
                  <option value="closed">Fechado</option>
                </select>

                <button className="w-full flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl">
                  <Flag className="h-4 w-4" />
                  <span>Escalar Ticket</span>
                </button>

                <button className="w-full flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl">
                  <Star className="h-4 w-4" />
                  <span>Marcar como VIP</span>
                </button>
              </div>
            </div>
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
          <p className="text-white">Carregando tickets de suporte...</p>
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
            <h1 className="text-3xl font-bold text-white">Centro de Suporte</h1>
            <p className="text-gray-400">Gerencie tickets e atenda usuários</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-200 text-sm">Abertos</p>
              <p className="text-2xl font-bold text-white">{tickets.filter(t => t.status === 'open').length}</p>
            </div>
            <MessageCircle className="h-8 w-8 text-green-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-200 text-sm">Em Andamento</p>
              <p className="text-2xl font-bold text-white">{tickets.filter(t => t.status === 'in-progress').length}</p>
            </div>
            <Clock className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-200 text-sm">Aguard. Usuário</p>
              <p className="text-2xl font-bold text-white">{tickets.filter(t => t.status === 'waiting-user').length}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 text-sm">Resolvidos</p>
              <p className="text-2xl font-bold text-white">{tickets.filter(t => t.status === 'resolved').length}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-purple-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-600/20 to-red-700/20 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-200 text-sm">Urgentes</p>
              <p className="text-2xl font-bold text-white">{tickets.filter(t => t.priority === 'urgent').length}</p>
            </div>
            <Headphones className="h-8 w-8 text-red-400" />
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
              placeholder="Buscar tickets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-700/50 border border-gray-600/50 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/50"
            />
          </div>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
          >
            <option value="all">Todos os status</option>
            <option value="open">Abertos</option>
            <option value="in-progress">Em Andamento</option>
            <option value="waiting-user">Aguardando Usuário</option>
            <option value="resolved">Resolvidos</option>
            <option value="closed">Fechados</option>
          </select>
          
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
          >
            <option value="all">Todas as prioridades</option>
            <option value="urgent">Urgente</option>
            <option value="high">Alta</option>
            <option value="medium">Média</option>
            <option value="low">Baixa</option>
          </select>
        </div>
      </div>

      {/* Tickets List */}
      <div className="space-y-4">
        {filteredTickets.map((ticket) => (
          <div key={ticket.id} className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-gray-600 transition-colors">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-3">
                  <h3 className="text-lg font-semibold text-white">#{ticket.id} - {ticket.subject}</h3>
                  
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[ticket.status]}`}>
                    {ticket.status === 'open' ? 'Aberto' :
                     ticket.status === 'in-progress' ? 'Em Andamento' :
                     ticket.status === 'waiting-user' ? 'Aguardando Usuário' :
                     ticket.status === 'resolved' ? 'Resolvido' : 'Fechado'}
                  </span>
                  
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${priorityColors[ticket.priority]}`}>
                    {ticket.priority === 'urgent' ? 'Urgente' :
                     ticket.priority === 'high' ? 'Alta' :
                     ticket.priority === 'medium' ? 'Média' : 'Baixa'}
                  </span>
                </div>
                
                <p className="text-gray-300 mb-3 line-clamp-2">{ticket.description}</p>
                
                <div className="flex items-center space-x-4 text-sm text-gray-400">
                  <div className="flex items-center space-x-1">
                    <User className="h-4 w-4" />
                    <span>{ticket.userName}</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      ticket.userType === 'professional' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'
                    }`}>
                      {ticket.userType === 'professional' ? 'Profissional' : 'Cliente'}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    <MessageSquare className="h-4 w-4" />
                    <span>{ticket.responses.length} respostas</span>
                  </div>
                  
                  <span>{ticket.createdAt.toDate().toLocaleDateString()}</span>
                </div>
              </div>
              
              <button 
                onClick={() => {
                  setSelectedTicket(ticket);
                  setShowModal(true);
                }}
                className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-blue-400"
                title="Ver detalhes"
              >
                <Eye className="h-5 w-5" />
              </button>
            </div>
          </div>
        ))}
        
        {filteredTickets.length === 0 && (
          <div className="text-center py-12">
            <MessageCircle className="h-12 w-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">Nenhum ticket encontrado</p>
            <p className="text-gray-500 text-sm">Todos os tickets foram resolvidos!</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && selectedTicket && (
        <TicketModal ticket={selectedTicket} onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}

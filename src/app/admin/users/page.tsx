'use client';

import { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, updateDoc, deleteDoc, orderBy, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import {
  Users, Search, Filter, Eye, Edit, Trash2, UserCheck, UserX, 
  Ban, Unlock, ArrowLeft, CheckCircle, AlertTriangle, Star,
  Calendar, Mail, Phone, MapPin, Award, Activity, Plus, X
} from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  cpf?: string;
  address?: string;
  type: 'client' | 'professional' | 'admin';
  status: 'active' | 'suspended' | 'pending';
  createdAt: any;
  verified?: boolean;
  completedJobs?: number;
  rating?: number;
  profession?: string;
  description?: string;
  specialties?: string[];
}

export default function AdminUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const usersQuery = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      const usersSnapshot = await getDocs(usersQuery);
      const usersData = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as User[];
      setUsers(usersData);
    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
    } finally {
      setLoading(false);
    }
  };

  const [showBanModal, setShowBanModal] = useState(false);
  const [banningUser, setBanningUser] = useState<User | null>(null);
  const [banReason, setBanReason] = useState('');
  const [banType, setBanType] = useState<'temporary' | 'permanent'>('temporary');
  const [banDays, setBanDays] = useState(7);

  const updateUserStatus = async (userId: string, status: 'active' | 'suspended' | 'banned') => {
    try {
      await updateDoc(doc(db, 'users', userId), { status });
      setUsers(users.map(u => u.id === userId ? { ...u, status } : u));
    } catch (error) {
      console.error('Erro ao atualizar status do usuário:', error);
    }
  };

  const handleBanUser = async () => {
    if (!banningUser || !banReason || !user?.uid) return;

    try {
      const { banUser } = await import('@/services/moderation');
      
      const expiresAt = banType === 'temporary' 
        ? new Date(Date.now() + banDays * 24 * 60 * 60 * 1000)
        : undefined;

      await banUser(banningUser.id, user.uid, banReason, banType, expiresAt);
      await updateUserStatus(banningUser.id, 'banned');
      setShowBanModal(false);
      setBanningUser(null);
      setBanReason('');
      alert('Usuário banido com sucesso.');
      loadUsers(); // Recarregar lista
    } catch (error) {
      console.error('Erro ao banir usuário:', error);
      alert('Erro ao banir usuário. Tente novamente.');
    }
  };

  const verifyProfessional = async (userId: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { verified: true });
      setUsers(users.map(u => u.id === userId ? { ...u, verified: true } : u));
    } catch (error) {
      console.error('Erro ao verificar profissional:', error);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!confirm('Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.')) {
      return;
    }
    
    try {
      await deleteDoc(doc(db, 'users', userId));
      setUsers(users.filter(u => u.id !== userId));
      setShowModal(false);
    } catch (error) {
      console.error('Erro ao excluir usuário:', error);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.profession?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || user.type === selectedFilter || user.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  const UserModal = ({ user, onClose }: { user: User; onClose: () => void }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Detalhes do Usuário</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Profile Header */}
          <div className="flex items-center space-x-4 p-4 bg-gray-800/50 rounded-xl">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white text-xl font-bold">
                {user.name?.charAt(0) || 'U'}
              </span>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-white">{user.name || 'Nome não informado'}</h3>
              <p className="text-gray-400">{user.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  user.type === 'professional' ? 'bg-green-500/20 text-green-400' :
                  user.type === 'client' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-red-500/20 text-red-400'
                }`}>
                  {user.type === 'professional' ? 'Profissional' :
                   user.type === 'client' ? 'Cliente' : 'Admin'}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  user.status === 'active' ? 'bg-green-500/20 text-green-400' :
                  user.status === 'suspended' ? 'bg-red-500/20 text-red-400' :
                  'bg-yellow-500/20 text-yellow-400'
                }`}>
                  {user.status === 'active' ? 'Ativo' :
                   user.status === 'suspended' ? 'Suspenso' : 'Pendente'}
                </span>
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
                <div className="flex items-center space-x-2 text-white">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span>{user.email}</span>
                </div>
              </div>
              
              {user.phone && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Telefone</label>
                  <div className="flex items-center space-x-2 text-white">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span>{user.phone}</span>
                  </div>
                </div>
              )}
              
              {user.cpf && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">CPF</label>
                  <div className="flex items-center space-x-2 text-white">
                    <span>{user.cpf}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Data de Registro</label>
                <div className="flex items-center space-x-2 text-white">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span>{user.createdAt?.toDate?.()?.toLocaleDateString() || 'Data não disponível'}</span>
                </div>
              </div>
              
              {user.address && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Endereço</label>
                  <div className="flex items-center space-x-2 text-white">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{user.address}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Professional Info */}
          {user.type === 'professional' && (
            <div className="space-y-4 p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
              <h4 className="text-lg font-bold text-white flex items-center gap-2">
                <Award className="h-5 w-5 text-green-400" />
                Informações Profissionais
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Profissão</label>
                  <p className="text-white">{user.profession || 'Não informado'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Status de Verificação</label>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    user.verified ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {user.verified ? 'Verificado' : 'Pendente'}
                  </span>
                </div>
              </div>

              {user.description && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Descrição</label>
                  <p className="text-gray-300 text-sm">{user.description}</p>
                </div>
              )}

              {user.specialties && user.specialties.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Especialidades</label>
                  <div className="flex flex-wrap gap-2">
                    {user.specialties.map((specialty, index) => (
                      <span key={index} className="px-2 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs">
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{user.rating || '0.0'}</p>
                  <div className="flex items-center justify-center space-x-1">
                    <Star className="h-4 w-4 text-yellow-400 fill-current" />
                    <span className="text-gray-400 text-sm">Avaliação</span>
                  </div>
                </div>
                
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{user.completedJobs || '0'}</p>
                  <p className="text-gray-400 text-sm">Trabalhos</p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-700">
            {user.type === 'professional' && !user.verified && (
              <button 
                onClick={() => verifyProfessional(user.id)}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
              >
                <UserCheck className="h-4 w-4" />
                <span>Verificar Profissional</span>
              </button>
            )}
            
            {user.status === 'active' ? (
              <button 
                onClick={() => updateUserStatus(user.id, 'suspended')}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
              >
                <Ban className="h-4 w-4" />
                <span>Suspender</span>
              </button>
            ) : (
              <button 
                onClick={() => updateUserStatus(user.id, 'active')}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
              >
                <Unlock className="h-4 w-4" />
                <span>Reativar</span>
              </button>
            )}
            
            <button 
              onClick={() => deleteUser(user.id)}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
            >
              <Trash2 className="h-4 w-4" />
              <span>Excluir</span>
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
          <p className="text-white">Carregando usuários...</p>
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
            <h1 className="text-3xl font-bold text-white">Gerenciamento de Usuários</h1>
            <p className="text-gray-400">Gerencie todos os usuários da plataforma</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-200 text-sm">Total de Usuários</p>
              <p className="text-2xl font-bold text-white">{users.length}</p>
            </div>
            <Users className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-200 text-sm">Profissionais</p>
              <p className="text-2xl font-bold text-white">{users.filter(u => u.type === 'professional').length}</p>
            </div>
            <Award className="h-8 w-8 text-green-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 text-sm">Clientes</p>
              <p className="text-2xl font-bold text-white">{users.filter(u => u.type === 'client').length}</p>
            </div>
            <Users className="h-8 w-8 text-purple-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-200 text-sm">Pendentes</p>
              <p className="text-2xl font-bold text-white">{users.filter(u => !u.verified && u.type === 'professional').length}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-yellow-400" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-8">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por nome, email ou profissão..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-700/50 border border-gray-600/50 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
          </div>
          
          <select
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 min-w-[200px]"
          >
            <option value="all">Todos os usuários</option>
            <option value="client">Clientes</option>
            <option value="professional">Profissionais</option>
            <option value="admin">Administradores</option>
            <option value="active">Ativos</option>
            <option value="suspended">Suspensos</option>
            <option value="pending">Pendentes</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-900/50">
              <tr>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Usuário</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Tipo</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Status</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Registro</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((userData) => (
                <tr key={userData.id} className="border-t border-gray-700/50 hover:bg-gray-700/30">
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-bold">
                          {userData.name?.charAt(0) || 'U'}
                        </span>
                      </div>
                      <div>
                        <p className="text-white font-medium">{userData.name || 'Nome não informado'}</p>
                        <p className="text-gray-400 text-sm">{userData.email}</p>
                        {userData.profession && (
                          <p className="text-gray-500 text-xs">{userData.profession}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      userData.type === 'professional' ? 'bg-green-500/20 text-green-400' :
                      userData.type === 'client' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {userData.type === 'professional' ? 'Profissional' :
                       userData.type === 'client' ? 'Cliente' : 'Admin'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col gap-1">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${
                        userData.status === 'active' ? 'bg-green-500/20 text-green-400' :
                        userData.status === 'suspended' ? 'bg-red-500/20 text-red-400' :
                        'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {userData.status === 'active' ? <CheckCircle className="h-3 w-3" /> :
                         userData.status === 'suspended' ? <Ban className="h-3 w-3" /> :
                         <AlertTriangle className="h-3 w-3" />}
                        {userData.status === 'active' ? 'Ativo' :
                         userData.status === 'suspended' ? 'Suspenso' : 'Pendente'}
                      </span>
                      
                      {userData.type === 'professional' && (
                        <span className={`px-2 py-1 rounded text-xs ${
                          userData.verified ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {userData.verified ? 'Verificado' : 'Não verificado'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6 text-gray-400 text-sm">
                    {userData.createdAt?.toDate?.()?.toLocaleDateString() || 'Data não disponível'}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => {
                          setSelectedUser(userData);
                          setShowModal(true);
                        }}
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-blue-400"
                        title="Ver detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      
                      {userData.type === 'professional' && !userData.verified && (
                        <button 
                          onClick={() => verifyProfessional(userData.id)}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-green-400"
                          title="Verificar profissional"
                        >
                          <UserCheck className="h-4 w-4" />
                        </button>
                      )}
                      
                      {userData.status === 'active' ? (
                        <>
                          <button 
                            onClick={() => updateUserStatus(userData.id, 'suspended')}
                            className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-yellow-400"
                            title="Suspender usuário"
                          >
                            <Ban className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => {
                              setBanningUser(userData);
                              setShowBanModal(true);
                            }}
                            className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-400"
                            title="Banir usuário"
                          >
                            <AlertTriangle className="h-4 w-4" />
                          </button>
                        </>
                      ) : userData.status === 'banned' ? (
                        <button 
                          onClick={async () => {
                            try {
                              const { unbanUser } = await import('@/services/moderation');
                              await unbanUser(userData.id);
                              await updateUserStatus(userData.id, 'active');
                              loadUsers();
                            } catch (error) {
                              console.error('Erro ao desbanir usuário:', error);
                              alert('Erro ao desbanir usuário.');
                            }
                          }}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-green-400"
                          title="Desbanir usuário"
                        >
                          <Unlock className="h-4 w-4" />
                        </button>
                      ) : (
                        <button 
                          onClick={() => updateUserStatus(userData.id, 'active')}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-green-400"
                          title="Reativar usuário"
                        >
                          <Unlock className="h-4 w-4" />
                        </button>
                      )}
                      
                      <button 
                        onClick={() => deleteUser(userData.id)}
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-400"
                        title="Excluir usuário"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Modal */}
      {showModal && selectedUser && (
        <UserModal user={selectedUser} onClose={() => setShowModal(false)} />
      )}

      {/* Ban Modal */}
      {showBanModal && banningUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Banir Usuário</h2>
              <button 
                onClick={() => {
                  setShowBanModal(false);
                  setBanningUser(null);
                  setBanReason('');
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-gray-400 text-sm mb-2 block">Usuário</label>
                <p className="text-white font-medium">{banningUser.name} ({banningUser.email})</p>
              </div>

              <div>
                <label className="text-gray-400 text-sm mb-2 block">Tipo de Ban</label>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setBanType('temporary')}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                      banType === 'temporary'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    Temporário
                  </button>
                  <button
                    onClick={() => setBanType('permanent')}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                      banType === 'permanent'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    Permanente
                  </button>
                </div>
              </div>

              {banType === 'temporary' && (
                <div>
                  <label className="text-gray-400 text-sm mb-2 block">Duração (dias)</label>
                  <input
                    type="number"
                    min="1"
                    value={banDays}
                    onChange={(e) => setBanDays(parseInt(e.target.value) || 7)}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="text-gray-400 text-sm mb-2 block">Motivo do Ban *</label>
                <textarea
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Descreva o motivo do banimento..."
                  rows={4}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex space-x-2 pt-4">
                <button
                  onClick={handleBanUser}
                  disabled={!banReason}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg transition-colors"
                >
                  Confirmar Ban
                </button>
                <button
                  onClick={() => {
                    setShowBanModal(false);
                    setBanningUser(null);
                    setBanReason('');
                  }}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

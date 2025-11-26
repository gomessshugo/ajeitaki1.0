'use client';

import { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, updateDoc, deleteDoc, orderBy, where, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
  Award, Search, Filter, Eye, Edit, Trash2, UserCheck, UserX, 
  Ban, Unlock, ArrowLeft, CheckCircle, AlertTriangle, Star,
  Calendar, Mail, Phone, MapPin, Briefcase, Activity, Plus, X,
  FileText, Download, XCircle, Shield
} from 'lucide-react';

interface Professional {
  id: string;
  name: string;
  email: string;
  phone?: string;
  cpf?: string;
  cnpj?: string;
  address?: string;
  profession: string;
  experience?: string;
  description?: string;
  specialties?: string[];
  status: 'active' | 'suspended' | 'pending';
  createdAt: any;
  verified: boolean;
  completedJobs: number;
  rating: number;
  reviewsCount: number;
  available: boolean;
  photos?: any[];
  documents?: {
    cpf?: string;
    cnpj?: string;
    rg?: string;
    addressProof?: string;
  };
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  verificationRequestedAt?: any;
}

export default function AdminProfessionals() {
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedProfessional, setSelectedProfessional] = useState<Professional | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadProfessionals();
  }, []);

  const loadProfessionals = async () => {
    try {
      setLoading(true);
      const professionalsQuery = query(
        collection(db, 'users'), 
        where('type', '==', 'professional'),
        orderBy('createdAt', 'desc')
      );
      const professionalsSnapshot = await getDocs(professionalsQuery);
      const professionalsData = professionalsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Professional[];
      setProfessionals(professionalsData);
    } catch (error) {
      console.error('Erro ao carregar profissionais:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateProfessionalStatus = async (professionalId: string, status: 'active' | 'suspended') => {
    try {
      await updateDoc(doc(db, 'users', professionalId), { status });
      setProfessionals(professionals.map(p => p.id === professionalId ? { ...p, status } : p));
    } catch (error) {
      console.error('Erro ao atualizar status do profissional:', error);
    }
  };

  const verifyProfessional = async (professionalId: string, adminId?: string) => {
    try {
      const updateData: any = { 
        verified: true,
        verificationStatus: 'approved',
        verifiedAt: serverTimestamp()
      };
      
      if (adminId) {
        updateData.verifiedBy = adminId;
      }
      
      await updateDoc(doc(db, 'users', professionalId), updateData);
      
      // Notificar o profissional
      const { createNotification } = await import('@/services/notifications');
      await createNotification({
        userId: professionalId,
        userType: 'professional',
        type: 'system_update',
        title: '✅ Perfil Verificado!',
        message: 'Seu perfil profissional foi verificado e aprovado pelo admin. Agora você tem o selo de verificado!',
        priority: 'high'
      });
      
      setProfessionals(professionals.map(p => p.id === professionalId ? { ...p, verified: true, verificationStatus: 'approved' } : p));
      alert('✅ Profissional verificado com sucesso!');
    } catch (error) {
      console.error('Erro ao verificar profissional:', error);
      alert('Erro ao verificar profissional. Tente novamente.');
    }
  };

  const rejectVerification = async (professionalId: string, reason?: string) => {
    try {
      await updateDoc(doc(db, 'users', professionalId), { 
        verificationStatus: 'rejected',
        verificationRejectedAt: serverTimestamp(),
        verificationRejectionReason: reason || 'Documentos não atendem aos requisitos'
      });
      
      // Notificar o profissional
      const { createNotification } = await import('@/services/notifications');
      await createNotification({
        userId: professionalId,
        userType: 'professional',
        type: 'system_update',
        title: '⚠️ Verificação Rejeitada',
        message: reason || 'Sua solicitação de verificação foi rejeitada. Por favor, revise seus documentos e tente novamente.',
        priority: 'high'
      });
      
      setProfessionals(professionals.map(p => p.id === professionalId ? { ...p, verificationStatus: 'rejected' } : p));
      alert('Verificação rejeitada. O profissional foi notificado.');
    } catch (error) {
      console.error('Erro ao rejeitar verificação:', error);
      alert('Erro ao rejeitar verificação. Tente novamente.');
    }
  };

  const deleteProfessional = async (professionalId: string) => {
    if (!confirm('Tem certeza que deseja excluir este profissional? Esta ação não pode ser desfeita.')) {
      return;
    }
    
    try {
      await deleteDoc(doc(db, 'users', professionalId));
      setProfessionals(professionals.filter(p => p.id !== professionalId));
      setShowModal(false);
    } catch (error) {
      console.error('Erro ao excluir profissional:', error);
    }
  };

  const filteredProfessionals = professionals.filter(professional => {
    const matchesSearch = professional.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         professional.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         professional.profession?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || 
                         professional.status === selectedFilter || 
                         (selectedFilter === 'verified' && professional.verified) ||
                         (selectedFilter === 'unverified' && !professional.verified) ||
                         (selectedFilter === 'available' && professional.available) ||
                         (selectedFilter === 'unavailable' && !professional.available);
    return matchesSearch && matchesFilter;
  });

  const ProfessionalModal = ({ professional, onClose }: { professional: Professional; onClose: () => void }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Perfil do Profissional</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <div className="flex items-center space-x-4 p-4 bg-gray-800/50 rounded-xl">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xl font-bold">
                  {professional.name?.charAt(0) || 'P'}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white">{professional.name || 'Nome não informado'}</h3>
                <p className="text-gray-400">{professional.profession}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    professional.status === 'active' ? 'bg-green-500/20 text-green-400' :
                    professional.status === 'suspended' ? 'bg-red-500/20 text-red-400' :
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {professional.status === 'active' ? 'Ativo' :
                     professional.status === 'suspended' ? 'Suspenso' : 'Pendente'}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    professional.verified ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {professional.verified ? 'Verificado' : 'Não verificado'}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    professional.available ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {professional.available ? 'Disponível' : 'Indisponível'}
                  </span>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Briefcase className="h-6 w-6 text-blue-400" />
                </div>
                <p className="text-2xl font-bold text-white">{professional.completedJobs || 0}</p>
                <p className="text-blue-200 text-sm">Trabalhos</p>
              </div>
              
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Star className="h-6 w-6 text-yellow-400" />
                </div>
                <p className="text-2xl font-bold text-white">{professional.rating?.toFixed(1) || '0.0'}</p>
                <p className="text-yellow-200 text-sm">Avaliação</p>
              </div>
              
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <div className="flex items-center justify-center mb-2">
                  <CheckCircle className="h-6 w-6 text-green-400" />
                </div>
                <p className="text-2xl font-bold text-white">{professional.reviewsCount || 0}</p>
                <p className="text-green-200 text-sm">Avaliações</p>
              </div>
            </div>

            {/* Contact Info */}
            <div className="bg-gray-800/30 rounded-xl p-4">
              <h4 className="text-lg font-semibold text-white mb-4">Informações de Contato</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-gray-400 text-xs">Email</p>
                    <p className="text-white">{professional.email}</p>
                  </div>
                </div>
                
                {professional.phone && (
                  <div className="flex items-center space-x-3">
                    <Phone className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-gray-400 text-xs">Telefone</p>
                      <p className="text-white">{professional.phone}</p>
                    </div>
                  </div>
                )}
                
                {professional.cpf && (
                  <div className="flex items-center space-x-3">
                    <UserCheck className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-gray-400 text-xs">CPF</p>
                      <p className="text-white">{professional.cpf}</p>
                    </div>
                  </div>
                )}
                
                {professional.address && (
                  <div className="flex items-center space-x-3">
                    <MapPin className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-gray-400 text-xs">Endereço</p>
                      <p className="text-white text-sm">{professional.address}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Professional Info */}
            <div className="bg-gray-800/30 rounded-xl p-4">
              <h4 className="text-lg font-semibold text-white mb-4">Informações Profissionais</h4>
              
              {professional.experience && (
                <div className="mb-4">
                  <p className="text-gray-400 text-sm mb-2">Experiência</p>
                  <p className="text-white">{professional.experience}</p>
                </div>
              )}
              
              {professional.description && (
                <div className="mb-4">
                  <p className="text-gray-400 text-sm mb-2">Descrição</p>
                  <p className="text-gray-300 text-sm">{professional.description}</p>
                </div>
              )}
              
              {professional.specialties && professional.specialties.length > 0 && (
                <div>
                  <p className="text-gray-400 text-sm mb-2">Especialidades</p>
                  <div className="flex flex-wrap gap-2">
                    {professional.specialties.map((specialty, index) => (
                      <span key={index} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-sm">
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions Sidebar */}
          <div className="space-y-4">
            <div className="bg-gray-800/30 rounded-xl p-4">
              <h4 className="text-lg font-semibold text-white mb-4">Ações</h4>
              
              <div className="space-y-3">
                {!professional.verified && professional.documents && Object.keys(professional.documents).length > 0 && (
                  <>
                    <button 
                      onClick={() => {
                        if (confirm('Deseja aprovar a verificação deste profissional?')) {
                          verifyProfessional(professional.id);
                        }
                      }}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                    >
                      <UserCheck className="h-4 w-4" />
                      <span>Aprovar Verificação</span>
                    </button>
                    
                    <button 
                      onClick={() => {
                        const reason = prompt('Motivo da rejeição (opcional):');
                        if (reason !== null) {
                          rejectVerification(professional.id, reason || undefined);
                        }
                      }}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Rejeitar Verificação</span>
                    </button>
                  </>
                )}
                
                {!professional.verified && (!professional.documents || Object.keys(professional.documents).length === 0) && (
                  <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <p className="text-yellow-400 text-xs text-center">
                      Nenhum documento enviado
                    </p>
                  </div>
                )}
                
                {professional.status === 'active' ? (
                  <button 
                    onClick={() => updateProfessionalStatus(professional.id, 'suspended')}
                    className="w-full flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
                  >
                    <Ban className="h-4 w-4" />
                    <span>Suspender</span>
                  </button>
                ) : (
                  <button 
                    onClick={() => updateProfessionalStatus(professional.id, 'active')}
                    className="w-full flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                  >
                    <Unlock className="h-4 w-4" />
                    <span>Reativar</span>
                  </button>
                )}
                
                <button 
                  onClick={() => deleteProfessional(professional.id)}
                  className="w-full flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Excluir</span>
                </button>
              </div>
            </div>

            {/* Documents for Verification */}
            {professional.documents && Object.keys(professional.documents).length > 0 && (
              <div className="bg-gray-800/30 rounded-xl p-4">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-400" />
                  Documentos para Verificação
                </h4>
                <div className="space-y-3">
                  {professional.documents.cpf && (
                    <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-blue-400" />
                        <div>
                          <p className="text-white font-medium">CPF</p>
                          <p className="text-gray-400 text-xs">Documento de identificação</p>
                        </div>
                      </div>
                      <a 
                        href={professional.documents.cpf} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white"
                        title="Visualizar documento"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                  
                  {professional.documents.cnpj && (
                    <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-blue-400" />
                        <div>
                          <p className="text-white font-medium">CNPJ</p>
                          <p className="text-gray-400 text-xs">Documento empresarial</p>
                        </div>
                      </div>
                      <a 
                        href={professional.documents.cnpj} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white"
                        title="Visualizar documento"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                  
                  {professional.documents.rg && (
                    <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-blue-400" />
                        <div>
                          <p className="text-white font-medium">RG</p>
                          <p className="text-gray-400 text-xs">Registro Geral</p>
                        </div>
                      </div>
                      <a 
                        href={professional.documents.rg} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white"
                        title="Visualizar documento"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                  
                  {professional.documents.addressProof && (
                    <div className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-blue-400" />
                        <div>
                          <p className="text-white font-medium">Comprovante de Endereço</p>
                          <p className="text-gray-400 text-xs">Comprovante residencial</p>
                        </div>
                      </div>
                      <a 
                        href={professional.documents.addressProof} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white"
                        title="Visualizar documento"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
                
                {professional.verificationStatus === 'pending' && (
                  <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <p className="text-yellow-400 text-sm flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Aguardando verificação
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Photos */}
            {professional.photos && professional.photos.length > 0 && (
              <div className="bg-gray-800/30 rounded-xl p-4">
                <h4 className="text-lg font-semibold text-white mb-4">Fotos</h4>
                <div className="grid grid-cols-2 gap-2">
                  {professional.photos.slice(0, 4).map((photo, index) => (
                    <div key={index} className="aspect-square bg-gray-700 rounded-lg overflow-hidden">
                      <img 
                        src={photo.url} 
                        alt="Foto do profissional" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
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
          <p className="text-white">Carregando profissionais...</p>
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
            <h1 className="text-3xl font-bold text-white">Gerenciamento de Profissionais</h1>
            <p className="text-gray-400">Gerencie todos os profissionais da plataforma</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-200 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">{professionals.length}</p>
            </div>
            <Award className="h-8 w-8 text-green-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-200 text-sm">Verificados</p>
              <p className="text-2xl font-bold text-white">{professionals.filter(p => p.verified).length}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-200 text-sm">Pendentes</p>
              <p className="text-2xl font-bold text-white">{professionals.filter(p => !p.verified).length}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 text-sm">Disponíveis</p>
              <p className="text-2xl font-bold text-white">{professionals.filter(p => p.available).length}</p>
            </div>
            <Activity className="h-8 w-8 text-purple-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-600/20 to-red-700/20 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-200 text-sm">Suspensos</p>
              <p className="text-2xl font-bold text-white">{professionals.filter(p => p.status === 'suspended').length}</p>
            </div>
            <Ban className="h-8 w-8 text-red-400" />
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
                className="w-full bg-gray-700/50 border border-gray-600/50 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/50"
              />
            </div>
          </div>
          
          <select
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value)}
            className="bg-gray-700/50 border border-gray-600/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50 min-w-[200px]"
          >
            <option value="all">Todos os profissionais</option>
            <option value="active">Ativos</option>
            <option value="suspended">Suspensos</option>
            <option value="pending">Pendentes</option>
            <option value="verified">Verificados</option>
            <option value="unverified">Não verificados</option>
            <option value="available">Disponíveis</option>
            <option value="unavailable">Indisponíveis</option>
          </select>
        </div>
      </div>

      {/* Professionals Table */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-900/50">
              <tr>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Profissional</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Profissão</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Status</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Avaliação</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Trabalhos</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Registro</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredProfessionals.map((professional) => (
                <tr key={professional.id} className="border-t border-gray-700/50 hover:bg-gray-700/30">
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-bold">
                          {professional.name?.charAt(0) || 'P'}
                        </span>
                      </div>
                      <div>
                        <p className="text-white font-medium">{professional.name || 'Nome não informado'}</p>
                        <p className="text-gray-400 text-sm">{professional.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-white">{professional.profession}</p>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col gap-1">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${
                        professional.status === 'active' ? 'bg-green-500/20 text-green-400' :
                        professional.status === 'suspended' ? 'bg-red-500/20 text-red-400' :
                        'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {professional.status === 'active' ? <CheckCircle className="h-3 w-3" /> :
                         professional.status === 'suspended' ? <Ban className="h-3 w-3" /> :
                         <AlertTriangle className="h-3 w-3" />}
                        {professional.status === 'active' ? 'Ativo' :
                         professional.status === 'suspended' ? 'Suspenso' : 'Pendente'}
                      </span>
                      
                      <span className={`px-2 py-1 rounded text-xs ${
                        professional.verified ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {professional.verified ? 'Verificado' : 'Não verificado'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-white font-semibold">{professional.rating?.toFixed(1) || '0.0'}</span>
                      <span className="text-gray-400 text-sm">({professional.reviewsCount || 0})</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-white font-semibold">{professional.completedJobs || 0}</span>
                  </td>
                  <td className="py-4 px-6 text-gray-400 text-sm">
                    {professional.createdAt?.toDate?.()?.toLocaleDateString() || 'Data não disponível'}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => {
                          setSelectedProfessional(professional);
                          setShowModal(true);
                        }}
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-blue-400"
                        title="Ver detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      
                      {!professional.verified && (
                        <button 
                          onClick={() => verifyProfessional(professional.id)}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-green-400"
                          title="Verificar profissional"
                        >
                          <UserCheck className="h-4 w-4" />
                        </button>
                      )}
                      
                      {professional.status === 'active' ? (
                        <button 
                          onClick={() => updateProfessionalStatus(professional.id, 'suspended')}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-400"
                          title="Suspender profissional"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      ) : (
                        <button 
                          onClick={() => updateProfessionalStatus(professional.id, 'active')}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-green-400"
                          title="Reativar profissional"
                        >
                          <Unlock className="h-4 w-4" />
                        </button>
                      )}
                      
                      <button 
                        onClick={() => deleteProfessional(professional.id)}
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-400"
                        title="Excluir profissional"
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

      {/* Professional Modal */}
      {showModal && selectedProfessional && (
        <ProfessionalModal professional={selectedProfessional} onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}

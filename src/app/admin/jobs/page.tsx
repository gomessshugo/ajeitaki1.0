'use client';

import { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, updateDoc, deleteDoc, orderBy, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
  Briefcase, Search, Filter, Eye, Edit, Trash2, ArrowLeft, 
  CheckCircle, AlertTriangle, Clock, DollarSign, MapPin,
  User, Calendar, Star, Award, Activity, X, Ban, PlayCircle
} from 'lucide-react';

interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  clientId: string;
  clientName: string;
  professionalId?: string;
  professionalName?: string;
  status: 'open' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  budget: number;
  category: string;
  urgency: 'low' | 'medium' | 'urgent';
  createdAt: any;
  acceptedAt?: any;
  completedAt?: any;
  location?: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    state: string;
  };
  rating?: number;
  review?: string;
}

export default function AdminJobs() {
  const [jobs, setJobs] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedJob, setSelectedJob] = useState<ServiceRequest | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const jobsQuery = query(collection(db, 'service_requests'), orderBy('createdAt', 'desc'));
      const jobsSnapshot = await getDocs(jobsQuery);
      const jobsData = jobsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ServiceRequest[];
      setJobs(jobsData);
    } catch (error) {
      console.error('Erro ao carregar trabalhos:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateJobStatus = async (jobId: string, status: ServiceRequest['status']) => {
    try {
      const updateData: any = { status };
      if (status === 'completed') {
        updateData.completedAt = new Date();
      }
      
      await updateDoc(doc(db, 'service_requests', jobId), updateData);
      setJobs(jobs.map(j => j.id === jobId ? { ...j, status, ...updateData } : j));
    } catch (error) {
      console.error('Erro ao atualizar status do trabalho:', error);
    }
  };

  const deleteJob = async (jobId: string) => {
    if (!confirm('Tem certeza que deseja excluir este trabalho? Esta ação não pode ser desfeita.')) {
      return;
    }
    
    try {
      await deleteDoc(doc(db, 'service_requests', jobId));
      setJobs(jobs.filter(j => j.id !== jobId));
      setShowModal(false);
    } catch (error) {
      console.error('Erro ao excluir trabalho:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <Clock className="h-4 w-4" />;
      case 'accepted': return <CheckCircle className="h-4 w-4" />;
      case 'in_progress': return <PlayCircle className="h-4 w-4" />;
      case 'completed': return <Award className="h-4 w-4" />;
      case 'cancelled': return <Ban className="h-4 w-4" />;
      default: return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'accepted': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'in_progress': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'completed': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'cancelled': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open': return 'Aberto';
      case 'accepted': return 'Aceito';
      case 'in_progress': return 'Em Andamento';
      case 'completed': return 'Concluído';
      case 'cancelled': return 'Cancelado';
      default: return 'Desconhecido';
    }
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.professionalName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || job.status === selectedFilter || job.category === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  const JobModal = ({ job, onClose }: { job: ServiceRequest; onClose: () => void }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Detalhes do Trabalho</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Job Header */}
          <div className="p-4 bg-gray-800/50 rounded-xl">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">{job.title}</h3>
                <p className="text-gray-300 text-sm leading-relaxed">{job.description}</p>
              </div>
              <div className="ml-4 flex flex-col items-end gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 ${getStatusColor(job.status)}`}>
                  {getStatusIcon(job.status)}
                  {getStatusText(job.status)}
                </span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  job.urgency === 'urgent' ? 'bg-red-500/20 text-red-400' :
                  job.urgency === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-green-500/20 text-green-400'
                }`}>
                  {job.urgency === 'urgent' ? 'Urgente' :
                   job.urgency === 'medium' ? 'Médio' : 'Normal'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-400" />
                <span className="text-white font-semibold">R$ {job.budget.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-blue-400" />
                <span className="text-gray-300">{job.category}</span>
              </div>
            </div>
          </div>

          {/* Client and Professional Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
              <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <User className="h-5 w-5 text-blue-400" />
                Cliente
              </h4>
              <div className="space-y-2">
                <p className="text-white font-medium">{job.clientName}</p>
                <p className="text-gray-400 text-sm">ID: {job.clientId}</p>
              </div>
            </div>

            <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
              <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Award className="h-5 w-5 text-green-400" />
                Profissional
              </h4>
              <div className="space-y-2">
                {job.professionalName ? (
                  <>
                    <p className="text-white font-medium">{job.professionalName}</p>
                    <p className="text-gray-400 text-sm">ID: {job.professionalId}</p>
                  </>
                ) : (
                  <p className="text-gray-400">Não atribuído</p>
                )}
              </div>
            </div>
          </div>

          {/* Location Info */}
          {job.location && (
            <div className="p-4 bg-gray-800/30 rounded-xl">
              <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-orange-400" />
                Localização
              </h4>
              <div className="space-y-2">
                <p className="text-gray-300">{job.location.address}</p>
                <p className="text-gray-400 text-sm">{job.location.city}, {job.location.state}</p>
                <p className="text-gray-500 text-xs">
                  Coordenadas: {job.location.latitude.toFixed(6)}, {job.location.longitude.toFixed(6)}
                </p>
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="p-4 bg-gray-800/30 rounded-xl">
            <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-purple-400" />
              Cronologia
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                <div>
                  <p className="text-gray-300 text-sm">Trabalho criado</p>
                  <p className="text-gray-500 text-xs">
                    {job.createdAt?.toDate?.()?.toLocaleString() || 'Data não disponível'}
                  </p>
                </div>
              </div>
              
              {job.acceptedAt && (
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                  <div>
                    <p className="text-gray-300 text-sm">Trabalho aceito</p>
                    <p className="text-gray-500 text-xs">
                      {job.acceptedAt?.toDate?.()?.toLocaleString() || 'Data não disponível'}
                    </p>
                  </div>
                </div>
              )}
              
              {job.completedAt && (
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <div>
                    <p className="text-gray-300 text-sm">Trabalho concluído</p>
                    <p className="text-gray-500 text-xs">
                      {job.completedAt?.toDate?.()?.toLocaleString() || 'Data não disponível'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Review */}
          {job.rating && (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
              <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-400" />
                Avaliação
              </h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < job.rating! ? 'text-yellow-400 fill-current' : 'text-gray-600'}`} />
                    ))}
                  </div>
                  <span className="text-white font-semibold">{job.rating}/5</span>
                </div>
                {job.review && (
                  <p className="text-gray-300 text-sm italic">"{job.review}"</p>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-700">
            {job.status !== 'completed' && (
              <button 
                onClick={() => updateJobStatus(job.id, 'completed')}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
              >
                <Award className="h-4 w-4" />
                <span>Marcar como Concluído</span>
              </button>
            )}
            
            {job.status !== 'cancelled' && (
              <button 
                onClick={() => updateJobStatus(job.id, 'cancelled')}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
              >
                <Ban className="h-4 w-4" />
                <span>Cancelar</span>
              </button>
            )}
            
            <button 
              onClick={() => deleteJob(job.id)}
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
          <p className="text-white">Carregando trabalhos...</p>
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
            <h1 className="text-3xl font-bold text-white">Gerenciamento de Trabalhos</h1>
            <p className="text-gray-400">Gerencie todas as solicitações de serviço</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-200 text-sm">Abertos</p>
              <p className="text-2xl font-bold text-white">{jobs.filter(j => j.status === 'open').length}</p>
            </div>
            <Clock className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-200 text-sm">Aceitos</p>
              <p className="text-2xl font-bold text-white">{jobs.filter(j => j.status === 'accepted').length}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-600/20 to-orange-700/20 border border-orange-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-200 text-sm">Em Andamento</p>
              <p className="text-2xl font-bold text-white">{jobs.filter(j => j.status === 'in_progress').length}</p>
            </div>
            <PlayCircle className="h-8 w-8 text-orange-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-200 text-sm">Concluídos</p>
              <p className="text-2xl font-bold text-white">{jobs.filter(j => j.status === 'completed').length}</p>
            </div>
            <Award className="h-8 w-8 text-green-400" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-600/20 to-red-700/20 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-200 text-sm">Cancelados</p>
              <p className="text-2xl font-bold text-white">{jobs.filter(j => j.status === 'cancelled').length}</p>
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
                placeholder="Buscar por título, descrição, cliente ou profissional..."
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
            <option value="all">Todos os trabalhos</option>
            <option value="open">Abertos</option>
            <option value="accepted">Aceitos</option>
            <option value="in_progress">Em andamento</option>
            <option value="completed">Concluídos</option>
            <option value="cancelled">Cancelados</option>
          </select>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-900/50">
              <tr>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Trabalho</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Cliente</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Profissional</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Status</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Valor</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Data</th>
                <th className="text-left text-gray-400 text-sm font-medium py-4 px-6">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.map((job) => (
                <tr key={job.id} className="border-t border-gray-700/50 hover:bg-gray-700/30">
                  <td className="py-4 px-6">
                    <div>
                      <p className="text-white font-medium">{job.title}</p>
                      <p className="text-gray-400 text-sm line-clamp-2">{job.description}</p>
                      <span className="inline-block mt-1 px-2 py-1 bg-gray-600/30 text-gray-300 rounded text-xs">
                        {job.category}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-white">{job.clientName}</p>
                    <p className="text-gray-400 text-xs">{job.clientId}</p>
                  </td>
                  <td className="py-4 px-6">
                    {job.professionalName ? (
                      <div>
                        <p className="text-white">{job.professionalName}</p>
                        <p className="text-gray-400 text-xs">{job.professionalId}</p>
                      </div>
                    ) : (
                      <span className="text-gray-500">Não atribuído</span>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 w-fit ${getStatusColor(job.status)}`}>
                      {getStatusIcon(job.status)}
                      {getStatusText(job.status)}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-green-400 font-semibold">R$ {job.budget.toLocaleString()}</span>
                  </td>
                  <td className="py-4 px-6 text-gray-400 text-sm">
                    {job.createdAt?.toDate?.()?.toLocaleDateString() || 'Data não disponível'}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => {
                          setSelectedJob(job);
                          setShowModal(true);
                        }}
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-blue-400"
                        title="Ver detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      
                      {job.status !== 'completed' && (
                        <button 
                          onClick={() => updateJobStatus(job.id, 'completed')}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-green-400"
                          title="Marcar como concluído"
                        >
                          <Award className="h-4 w-4" />
                        </button>
                      )}
                      
                      {job.status !== 'cancelled' && (
                        <button 
                          onClick={() => updateJobStatus(job.id, 'cancelled')}
                          className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-400"
                          title="Cancelar trabalho"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      )}
                      
                      <button 
                        onClick={() => deleteJob(job.id)}
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-400"
                        title="Excluir trabalho"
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

      {/* Job Modal */}
      {showModal && selectedJob && (
        <JobModal job={selectedJob} onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}

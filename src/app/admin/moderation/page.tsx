'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import {
  ArrowLeft, Shield, Flag, Star, Ban, CheckCircle, XCircle,
  Eye, AlertTriangle, Clock, User, MessageSquare, FileText,
  RefreshCw, Search, Filter
} from 'lucide-react';
import {
  getAllReports,
  getPendingReports,
  updateReportStatus,
  getPendingReviews,
  moderateReview,
  banUser,
  unbanUser,
  getUserBanHistory,
  ContentReport,
  ReviewModeration
} from '@/services/moderation';
import { collection, query, getDocs, where, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

type TabType = 'reports' | 'reviews' | 'bans';

export default function AdminModerationPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('reports');
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [pendingReviews, setPendingReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ContentReport | null>(null);
  const [selectedReview, setSelectedReview] = useState<any | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showBanModal, setShowBanModal] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [banType, setBanType] = useState<'temporary' | 'permanent'>('temporary');
  const [banDays, setBanDays] = useState(7);
  const [banningUserId, setBanningUserId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'resolved'>('all');

  useEffect(() => {
    if (activeTab === 'reports') {
      loadReports();
    } else if (activeTab === 'reviews') {
      loadPendingReviews();
    }
  }, [activeTab, filterStatus]);

  const loadReports = async () => {
    try {
      setLoading(true);
      const allReports = filterStatus === 'all' 
        ? await getAllReports()
        : await getPendingReports();
      setReports(allReports);
    } catch (error) {
      console.error('Erro ao carregar denúncias:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingReviews = async () => {
    try {
      setLoading(true);
      const reviews = await getPendingReviews();
      setPendingReviews(reviews);
    } catch (error) {
      console.error('Erro ao carregar avaliações:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveReport = async (
    reportId: string,
    resolution: ContentReport['resolution'],
    notes?: string
  ) => {
    if (!user?.uid) return;

    try {
      await updateReportStatus(reportId, 'resolved', user.uid, resolution, notes);
      await loadReports();
      setShowReportModal(false);
    } catch (error) {
      console.error('Erro ao resolver denúncia:', error);
      alert('Erro ao resolver denúncia. Tente novamente.');
    }
  };

  const handleModerateReview = async (
    reviewId: string,
    status: 'approved' | 'rejected' | 'edited',
    editedContent?: string
  ) => {
    if (!user?.uid) return;

    try {
      await moderateReview(reviewId, status, user.uid, undefined, editedContent);
      await loadPendingReviews();
      setShowReviewModal(false);
    } catch (error) {
      console.error('Erro ao moderar avaliação:', error);
      alert('Erro ao moderar avaliação. Tente novamente.');
    }
  };

  const handleBanUser = async () => {
    if (!user?.uid || !banningUserId || !banReason) return;

    try {
      const expiresAt = banType === 'temporary' 
        ? new Date(Date.now() + banDays * 24 * 60 * 60 * 1000)
        : undefined;

      await banUser(banningUserId, user.uid, banReason, banType, expiresAt);
      setShowBanModal(false);
      setBanReason('');
      setBanningUserId(null);
      alert('Usuário banido com sucesso.');
    } catch (error) {
      console.error('Erro ao banir usuário:', error);
      alert('Erro ao banir usuário. Tente novamente.');
    }
  };

  const getContentTypeLabel = (type: ContentReport['contentType']) => {
    const labels = {
      review: 'Avaliação',
      message: 'Mensagem',
      profile: 'Perfil',
      service_request: 'Pedido de Serviço',
      portfolio: 'Portfólio'
    };
    return labels[type] || type;
  };

  const getReasonLabel = (reason: ContentReport['reason']) => {
    const labels = {
      spam: 'Spam',
      inappropriate: 'Conteúdo Inadequado',
      harassment: 'Assédio',
      fake: 'Falso/Enganoso',
      other: 'Outro'
    };
    return labels[reason] || reason;
  };

  const filteredReports = reports.filter(report => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        report.contentId.toLowerCase().includes(searchLower) ||
        report.reportedBy.toLowerCase().includes(searchLower) ||
        getContentTypeLabel(report.contentType).toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Link href="/admin" className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Moderação de Conteúdo</h1>
            <p className="text-gray-400">Gerencie denúncias, avaliações e banimentos</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 mb-6 border-b border-gray-700">
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'reports'
              ? 'text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <div className="flex items-center space-x-2">
            <Flag className="h-4 w-4" />
            <span>Denúncias</span>
            {reports.filter(r => r.status === 'pending').length > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                {reports.filter(r => r.status === 'pending').length}
              </span>
            )}
          </div>
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'reviews'
              ? 'text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <div className="flex items-center space-x-2">
            <Star className="h-4 w-4" />
            <span>Avaliações</span>
            {pendingReviews.length > 0 && (
              <span className="bg-yellow-500 text-white text-xs px-2 py-0.5 rounded-full">
                {pendingReviews.length}
              </span>
            )}
          </div>
        </button>
        <button
          onClick={() => setActiveTab('bans')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'bans'
              ? 'text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <div className="flex items-center space-x-2">
            <Ban className="h-4 w-4" />
            <span>Banimentos</span>
          </div>
        </button>
      </div>

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div>
          {/* Filters */}
          <div className="flex items-center space-x-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar denúncias..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Todas</option>
              <option value="pending">Pendentes</option>
              <option value="resolved">Resolvidas</option>
            </select>
            <button
              onClick={loadReports}
              className="p-2 bg-gray-800/50 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>

          {/* Reports List */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Flag className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma denúncia encontrada</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => (
                <div
                  key={report.id}
                  className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 hover:bg-gray-800 transition-colors cursor-pointer"
                  onClick={() => {
                    setSelectedReport(report);
                    setShowReportModal(true);
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          report.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                          report.status === 'resolved' ? 'bg-green-500/20 text-green-400' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          {report.status === 'pending' ? 'Pendente' :
                           report.status === 'resolved' ? 'Resolvida' : 'Revisando'}
                        </span>
                        <span className="text-sm text-gray-400">
                          {getContentTypeLabel(report.contentType)}
                        </span>
                        <span className="text-sm text-gray-500">
                          {report.createdAt?.toDate?.().toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <h3 className="text-white font-medium mb-1">
                        {getReasonLabel(report.reason)}
                      </h3>
                      {report.description && (
                        <p className="text-gray-400 text-sm line-clamp-2">
                          {report.description}
                        </p>
                      )}
                    </div>
                    <Eye className="h-5 w-5 text-gray-400" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === 'reviews' && (
        <div>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
          ) : pendingReviews.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Star className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma avaliação pendente</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingReviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-gray-800/50 border border-gray-700 rounded-lg p-6"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                        <span className="text-white font-medium">{review.rating}/5</span>
                        <span className="text-gray-400 text-sm">
                          {review.createdAt?.toDate?.().toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-gray-300">{review.comment}</p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleModerateReview(review.id, 'approved')}
                      className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                    >
                      <CheckCircle className="h-4 w-4 inline mr-2" />
                      Aprovar
                    </button>
                    <button
                      onClick={() => {
                        setSelectedReview(review);
                        setShowReviewModal(true);
                      }}
                      className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      <FileText className="h-4 w-4 inline mr-2" />
                      Editar
                    </button>
                    <button
                      onClick={() => handleModerateReview(review.id, 'rejected')}
                      className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                    >
                      <XCircle className="h-4 w-4 inline mr-2" />
                      Rejeitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bans Tab */}
      {activeTab === 'bans' && (
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
          <p className="text-gray-400 mb-4">
            Para banir um usuário, acesse a página de usuários e use a opção de banimento.
          </p>
          <Link
            href="/admin/users"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <User className="h-4 w-4" />
            <span>Gerenciar Usuários</span>
          </Link>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && selectedReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-bold text-white">Detalhes da Denúncia</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-gray-400 text-sm">Tipo de Conteúdo</label>
                <p className="text-white">{getContentTypeLabel(selectedReport.contentType)}</p>
              </div>
              <div>
                <label className="text-gray-400 text-sm">Motivo</label>
                <p className="text-white">{getReasonLabel(selectedReport.reason)}</p>
              </div>
              {selectedReport.description && (
                <div>
                  <label className="text-gray-400 text-sm">Descrição</label>
                  <p className="text-white">{selectedReport.description}</p>
                </div>
              )}
              <div>
                <label className="text-gray-400 text-sm">Status</label>
                <p className="text-white capitalize">{selectedReport.status}</p>
              </div>
              {selectedReport.status === 'pending' && (
                <div className="flex space-x-2 pt-4">
                  <button
                    onClick={() => handleResolveReport(selectedReport.id!, 'approved', 'Denúncia aprovada')}
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                  >
                    Aprovar Denúncia
                  </button>
                  <button
                    onClick={() => handleResolveReport(selectedReport.id!, 'rejected', 'Denúncia rejeitada')}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
                  >
                    Rejeitar Denúncia
                  </button>
                  <button
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
                  >
                    Fechar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Review Edit Modal */}
      {showReviewModal && selectedReview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-bold text-white">Editar Avaliação</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-gray-400 text-sm mb-2 block">Avaliação Original</label>
                <p className="text-gray-300 bg-gray-900 p-3 rounded">{selectedReview.comment}</p>
              </div>
              <div>
                <label className="text-gray-400 text-sm mb-2 block">Nova Avaliação</label>
                <textarea
                  defaultValue={selectedReview.comment}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white"
                  rows={4}
                  id="editedReview"
                />
              </div>
              <div className="flex space-x-2 pt-4">
                <button
                  onClick={() => {
                    const editedContent = (document.getElementById('editedReview') as HTMLTextAreaElement).value;
                    handleModerateReview(selectedReview.id, 'edited', editedContent);
                  }}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                >
                  Salvar Edição
                </button>
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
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




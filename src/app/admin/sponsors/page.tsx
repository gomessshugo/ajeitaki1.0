'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Plus, X, Edit2, Trash2, Image as ImageIcon,
  Eye, EyeOff, Calendar, Target, TrendingUp, Loader2
} from 'lucide-react';
import {
  getAllSponsors,
  createSponsor,
  updateSponsor,
  deleteSponsor,
  Sponsor,
  SponsorTarget,
  SponsorStatus
} from '@/services/sponsors';
import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export default function AdminSponsorsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSponsor, setEditingSponsor] = useState<Sponsor | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    imageUrl: '',
    linkUrl: '',
    target: 'both' as SponsorTarget,
    status: 'active' as SponsorStatus,
    priority: 5,
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    if (user) {
      loadSponsors();
    }
  }, [user]);

  const loadSponsors = async () => {
    try {
      setLoading(true);
      const data = await getAllSponsors();
      setSponsors(data);
    } catch (error) {
      console.error('Erro ao carregar patrocinadores:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    try {
      setUploading(true);
      const fileExtension = file.name.split('.').pop() || 'jpg';
      const fileName = `sponsors/${Date.now()}.${fileExtension}`;
      const storageRef = ref(storage, fileName);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      setFormData({ ...formData, imageUrl: downloadURL });
      setImagePreview(downloadURL);
      setUploading(false);
      return downloadURL;
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      alert('Erro ao fazer upload da imagem');
      setUploading(false);
      throw error;
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione apenas imagens');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Imagem muito grande. Máximo 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    handleImageUpload(file);
  };

  const handleSubmit = async () => {
    try {
      if (!formData.name.trim() || !formData.imageUrl) {
        alert('Por favor, preencha nome e imagem');
        return;
      }

      const sponsorData = {
        name: formData.name,
        description: formData.description,
        imageUrl: formData.imageUrl,
        linkUrl: formData.linkUrl,
        target: formData.target,
        status: formData.status,
        priority: formData.priority,
        startDate: formData.startDate ? new Date(formData.startDate) : undefined,
        endDate: formData.endDate ? new Date(formData.endDate) : undefined
      };

      if (editingSponsor) {
        await updateSponsor(editingSponsor.id, sponsorData);
        alert('✅ Patrocinador atualizado com sucesso!');
      } else {
        await createSponsor(sponsorData);
        alert('✅ Patrocinador criado com sucesso!');
      }

      resetForm();
      loadSponsors();
    } catch (error: any) {
      console.error('Erro ao salvar patrocinador:', error);
      alert('Erro ao salvar: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const handleEdit = (sponsor: Sponsor) => {
    setEditingSponsor(sponsor);
    setFormData({
      name: sponsor.name,
      description: sponsor.description || '',
      imageUrl: sponsor.imageUrl,
      linkUrl: sponsor.linkUrl || '',
      target: sponsor.target,
      status: sponsor.status,
      priority: sponsor.priority,
      startDate: sponsor.startDate?.toDate ? sponsor.startDate.toDate().toISOString().split('T')[0] : '',
      endDate: sponsor.endDate?.toDate ? sponsor.endDate.toDate().toISOString().split('T')[0] : ''
    });
    setImagePreview(sponsor.imageUrl);
    setShowModal(true);
  };

  const handleDelete = async (sponsorId: string) => {
    if (!confirm('Tem certeza que deseja excluir este patrocinador?')) return;

    try {
      await deleteSponsor(sponsorId);
      alert('✅ Patrocinador excluído com sucesso!');
      loadSponsors();
    } catch (error: any) {
      console.error('Erro ao excluir:', error);
      alert('Erro ao excluir: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      imageUrl: '',
      linkUrl: '',
      target: 'both',
      status: 'active',
      priority: 5,
      startDate: '',
      endDate: ''
    });
    setImagePreview(null);
    setEditingSponsor(null);
    setShowModal(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-[var(--primary-orange)]" />
          <p className="text-white">Carregando patrocinadores...</p>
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
            <h1 className="text-3xl font-bold text-white">Patrocinadores</h1>
            <p className="text-gray-400">Gerencie banners de patrocínio</p>
          </div>
        </div>
        
        <button 
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center space-x-2 px-6 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-xl"
        >
          <Plus className="h-5 w-5" />
          <span>Novo Patrocinador</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">{sponsors.length}</p>
            </div>
            <Target className="h-8 w-8 text-[var(--primary-orange)]" />
          </div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Ativos</p>
              <p className="text-2xl font-bold text-green-400">
                {sponsors.filter(s => s.status === 'active').length}
              </p>
            </div>
            <Eye className="h-8 w-8 text-green-400" />
          </div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Clientes</p>
              <p className="text-2xl font-bold text-blue-400">
                {sponsors.filter(s => s.target === 'client' || s.target === 'both').length}
              </p>
            </div>
            <Target className="h-8 w-8 text-blue-400" />
          </div>
        </div>
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Profissionais</p>
              <p className="text-2xl font-bold text-purple-400">
                {sponsors.filter(s => s.target === 'professional' || s.target === 'both').length}
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Sponsors List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sponsors.map((sponsor) => (
          <div key={sponsor.id} className="bg-gray-800/50 border border-gray-700 rounded-xl overflow-hidden">
            <div className="relative h-48 bg-gray-900">
              <img
                src={sponsor.imageUrl}
                alt={sponsor.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2 right-2">
                <span className={`px-2 py-1 rounded text-xs font-semibold ${
                  sponsor.status === 'active' 
                    ? 'bg-green-500/80 text-white' 
                    : 'bg-gray-500/80 text-white'
                }`}>
                  {sponsor.status === 'active' ? 'Ativo' : 'Inativo'}
                </span>
              </div>
            </div>
            <div className="p-4">
              <h3 className="text-lg font-bold text-white mb-2">{sponsor.name}</h3>
              {sponsor.description && (
                <p className="text-gray-400 text-sm mb-3 line-clamp-2">{sponsor.description}</p>
              )}
              <div className="flex items-center gap-2 mb-3">
                <span className={`px-2 py-1 rounded text-xs ${
                  sponsor.target === 'client' 
                    ? 'bg-blue-500/20 text-blue-400'
                    : sponsor.target === 'professional'
                      ? 'bg-purple-500/20 text-purple-400'
                      : 'bg-orange-500/20 text-orange-400'
                }`}>
                  {sponsor.target === 'client' ? 'Cliente' : sponsor.target === 'professional' ? 'Profissional' : 'Ambos'}
                </span>
                <span className="px-2 py-1 rounded text-xs bg-gray-700 text-gray-300">
                  Prioridade: {sponsor.priority}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                <div className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  <span>{sponsor.viewCount || 0} visualizações</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  <span>{sponsor.clickCount || 0} cliques</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(sponsor)}
                  className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
                >
                  <Edit2 className="h-4 w-4 inline mr-1" />
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(sponsor.id)}
                  className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {sponsors.length === 0 && (
        <div className="text-center py-12">
          <Target className="h-16 w-16 mx-auto text-gray-600 mb-4" />
          <p className="text-gray-400 text-lg">Nenhum patrocinador cadastrado</p>
          <p className="text-gray-500 text-sm">Clique em "Novo Patrocinador" para começar</p>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">
                {editingSponsor ? 'Editar Patrocinador' : 'Novo Patrocinador'}
              </h2>
              <button onClick={resetForm} className="text-gray-400 hover:text-white">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Nome */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Nome *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                  placeholder="Nome do patrocinador"
                />
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Descrição</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                  placeholder="Descrição do patrocinador"
                />
              </div>

              {/* Imagem */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Imagem do Banner *</label>
                <div className="flex items-center gap-4">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white cursor-pointer hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Enviando...</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="h-5 w-5" />
                        <span>Selecionar Imagem</span>
                      </>
                    )}
                  </label>
                </div>
                {imagePreview && (
                  <div className="mt-4 relative">
                    <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover rounded-lg" />
                    <button
                      onClick={() => {
                        setImagePreview(null);
                        setFormData({ ...formData, imageUrl: '' });
                      }}
                      className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-full hover:bg-red-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Link URL */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">URL do Link (opcional)</label>
                <input
                  type="url"
                  value={formData.linkUrl}
                  onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                  placeholder="https://..."
                />
              </div>

              {/* Target */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Público-Alvo *</label>
                <select
                  value={formData.target}
                  onChange={(e) => setFormData({ ...formData, target: e.target.value as SponsorTarget })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                >
                  <option value="client">Apenas Clientes</option>
                  <option value="professional">Apenas Profissionais</option>
                  <option value="both">Ambos</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status *</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as SponsorStatus })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                >
                  <option value="active">Ativo</option>
                  <option value="inactive">Inativo</option>
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Prioridade (1-10) - {formData.priority}
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                  className="w-full"
                />
                <p className="text-xs text-gray-500 mt-1">Maior prioridade = aparece primeiro</p>
              </div>

              {/* Datas */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Data Início (opcional)</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Data Fim (opcional)</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-4">
                <button
                  onClick={resetForm}
                  className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={uploading || !formData.name.trim() || !formData.imageUrl}
                  className="flex-1 px-6 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {editingSponsor ? 'Atualizar' : 'Criar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Plus, Edit, Trash2, Image as ImageIcon, X, Save,
  Star, Tag, MapPin, Calendar, User, Upload, Eye
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import {
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
  listenToProfessionalPortfolio,
  togglePortfolioFeatured,
  PortfolioItem
} from '@/services/portfolio';
import { Timestamp } from 'firebase/firestore';

const CATEGORIES = [
  'all',
  'eletricista',
  'encanador',
  'pintor',
  'pedreiro',
  'jardineiro',
  'faxineiro',
  'outros'
];

export default function ProfessionalPortfolioPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'eletricista',
    clientName: '',
    location: '',
    tags: '',
    featured: false
  });

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);

  useEffect(() => {
    if (!user) {
      router.push('/professional/login');
      return;
    }

    // Listener em tempo real
    const unsubscribe = listenToProfessionalPortfolio(user.uid, (items) => {
      setPortfolioItems(items);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, router]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Limitar a 10 imagens
    const newFiles = [...selectedImages, ...files].slice(0, 10);
    setSelectedImages(newFiles);

    // Criar previews
    const newPreviews = newFiles.map(file => URL.createObjectURL(file));
    setPreviewUrls(newPreviews);
  };

  const removeImage = (index: number) => {
    const newFiles = selectedImages.filter((_, i) => i !== index);
    const newPreviews = previewUrls.filter((_, i) => i !== index);
    setSelectedImages(newFiles);
    setPreviewUrls(newPreviews);
  };

  const removeExistingImage = (imageUrl: string) => {
    setImagesToDelete([...imagesToDelete, imageUrl]);
  };

  const handleCreateItem = async () => {
    if (!formData.title.trim() || selectedImages.length === 0) {
      alert('Preencha o título e adicione pelo menos uma imagem');
      return;
    }

    if (!user) return;

    setSaving(true);
    try {
      await createPortfolioItem(
        user.uid,
        {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          clientName: formData.clientName || undefined,
          location: formData.location || undefined,
          tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : undefined,
          featured: formData.featured,
          images: []
        },
        selectedImages
      );

      alert('✅ Item de portfólio criado com sucesso!');
      resetForm();
      setShowCreateModal(false);
    } catch (error: any) {
      console.error('Erro ao criar item:', error);
      alert(error.message || 'Erro ao criar item de portfólio');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateItem = async () => {
    if (!editingItem || !formData.title.trim()) {
      alert('Preencha o título');
      return;
    }

    setSaving(true);
    try {
      await updatePortfolioItem(
        editingItem.id,
        {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          clientName: formData.clientName || undefined,
          location: formData.location || undefined,
          tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : undefined,
          featured: formData.featured
        },
        selectedImages.length > 0 ? selectedImages : undefined,
        imagesToDelete.length > 0 ? imagesToDelete : undefined
      );

      alert('✅ Item atualizado com sucesso!');
      resetForm();
      setEditingItem(null);
    } catch (error: any) {
      console.error('Erro ao atualizar item:', error);
      alert(error.message || 'Erro ao atualizar item');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Tem certeza que deseja deletar este item do portfólio?')) return;

    try {
      await deletePortfolioItem(itemId);
      alert('✅ Item deletado com sucesso!');
    } catch (error: any) {
      console.error('Erro ao deletar item:', error);
      alert(error.message || 'Erro ao deletar item');
    }
  };

  const handleToggleFeatured = async (itemId: string, currentFeatured: boolean) => {
    try {
      await togglePortfolioFeatured(itemId, !currentFeatured);
    } catch (error: any) {
      console.error('Erro ao alternar destaque:', error);
      alert(error.message || 'Erro ao alternar destaque');
    }
  };

  const openEditModal = (item: PortfolioItem) => {
    setEditingItem(item);
    setFormData({
      title: item.title,
      description: item.description || '',
      category: item.category,
      clientName: item.clientName || '',
      location: item.location || '',
      tags: item.tags?.join(', ') || '',
      featured: item.featured
    });
    setPreviewUrls(item.images);
    setSelectedImages([]);
    setImagesToDelete([]);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: 'eletricista',
      clientName: '',
      location: '',
      tags: '',
      featured: false
    });
    setSelectedImages([]);
    setPreviewUrls([]);
    setImagesToDelete([]);
  };

  const filteredItems = selectedCategory === 'all'
    ? portfolioItems
    : portfolioItems.filter(item => item.category === selectedCategory);

  const formatDate = (date: Timestamp | Date | any) => {
    if (!date) return '';
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-black pb-20">
      {/* Header */}
      <div className="bg-neutral-black-light/50 border-b border-[var(--primary-orange)]/30 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">Meu Portfólio</h1>
              <p className="text-sm text-gray-400">
                Mostre seus trabalhos anteriores
              </p>
            </div>
            <button
              onClick={() => {
                resetForm();
                setEditingItem(null);
                setShowCreateModal(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Adicionar Trabalho
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Filtros */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedCategory === category
                    ? 'bg-[var(--primary-orange)] text-white'
                    : 'bg-neutral-black-light text-gray-400 hover:text-white'
                }`}
              >
                {category === 'all' ? 'Todos' : category.charAt(0).toUpperCase() + category.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Grid de Portfólio */}
        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const displayImages = item.images.filter(img => !imagesToDelete.includes(img));
              
              return (
                <div
                  key={item.id}
                  className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl overflow-hidden hover:border-[var(--primary-orange)]/50 transition-all"
                >
                  {/* Imagem Principal */}
                  <div className="relative aspect-video bg-neutral-black">
                    {displayImages.length > 0 ? (
                      <>
                        <img
                          src={displayImages[0]}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        {displayImages.length > 1 && (
                          <div className="absolute top-2 right-2 bg-black/50 text-white px-2 py-1 rounded text-xs">
                            +{displayImages.length - 1}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="h-12 w-12 text-gray-600" />
                      </div>
                    )}
                    
                    {item.featured && (
                      <div className="absolute top-2 left-2">
                        <Star className="h-5 w-5 text-yellow-400 fill-current" />
                      </div>
                    )}
                  </div>

                  {/* Conteúdo */}
                  <div className="p-4">
                    <h3 className="font-bold text-white mb-2 line-clamp-1">{item.title}</h3>
                    {item.description && (
                      <p className="text-sm text-gray-400 mb-3 line-clamp-2">{item.description}</p>
                    )}
                    
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                      <Tag className="h-3 w-3" />
                      <span className="capitalize">{item.category}</span>
                      {item.location && (
                        <>
                          <span>•</span>
                          <MapPin className="h-3 w-3" />
                          <span>{item.location}</span>
                        </>
                      )}
                    </div>

                    {/* Ações */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleToggleFeatured(item.id, item.featured)}
                        className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          item.featured
                            ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                            : 'bg-neutral-black text-gray-400 hover:text-white border border-gray-700'
                        }`}
                      >
                        <Star className={`h-4 w-4 inline mr-1 ${item.featured ? 'fill-current' : ''}`} />
                        Destaque
                      </button>
                      <button
                        onClick={() => openEditModal(item)}
                        className="px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 rounded-lg transition-colors"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="px-3 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-300 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <ImageIcon className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">Nenhum trabalho no portfólio</h3>
            <p className="text-gray-400 mb-4">
              Adicione fotos dos seus trabalhos anteriores para se destacar
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all"
            >
              Adicionar Primeiro Trabalho
            </button>
          </div>
        )}
      </div>

      {/* Modal Criar/Editar */}
      {(showCreateModal || editingItem) && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-2xl p-6 w-full max-w-2xl my-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                {editingItem ? 'Editar Trabalho' : 'Adicionar Trabalho ao Portfólio'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingItem(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Título */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Título *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  placeholder="Ex: Instalação elétrica completa"
                />
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  rows={3}
                  placeholder="Descreva o trabalho realizado..."
                />
              </div>

              {/* Categoria e Localização */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Categoria *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  >
                    {CATEGORIES.filter(c => c !== 'all').map(cat => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Localização
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Cidade, Estado"
                  />
                </div>
              </div>

              {/* Cliente e Tags */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Nome do Cliente (opcional)
                  </label>
                  <input
                    type="text"
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Opcional"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Tags (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="ex: instalação, elétrica, residencial"
                  />
                </div>
              </div>

              {/* Imagens */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Imagens * (máximo 10)
                </label>
                
                {/* Preview de Imagens Existentes (edição) */}
                {editingItem && (
                  <div className="grid grid-cols-4 gap-2 mb-4">
                    {editingItem.images
                      .filter(img => !imagesToDelete.includes(img))
                      .map((imgUrl, idx) => (
                        <div key={idx} className="relative group">
                          <img
                            src={imgUrl}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                          <button
                            onClick={() => removeExistingImage(imgUrl)}
                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                {/* Preview de Novas Imagens */}
                {previewUrls.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mb-4">
                    {previewUrls.map((url, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={url}
                          alt={`Preview ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <button
                          onClick={() => removeImage(idx)}
                          className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <label className="flex items-center justify-center w-full px-4 py-3 bg-neutral-black border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-[var(--primary-orange)]/50 transition-colors">
                  <Upload className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-400">
                    {previewUrls.length > 0 ? 'Adicionar mais imagens' : 'Selecionar imagens'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Destaque */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="featured"
                  checked={formData.featured}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  className="w-4 h-4 text-[var(--primary-orange)] bg-neutral-black border-gray-600 rounded focus:ring-[var(--primary-orange)]"
                />
                <label htmlFor="featured" className="text-sm text-gray-300">
                  Destacar este trabalho no perfil
                </label>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingItem(null);
                  resetForm();
                }}
                className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={editingItem ? handleUpdateItem : handleCreateItem}
                disabled={saving}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {editingItem ? 'Atualizar' : 'Criar'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <ProfessionalBottomNav />
    </div>
  );
}




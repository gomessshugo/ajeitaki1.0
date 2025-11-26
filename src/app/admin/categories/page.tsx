'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Plus, X, Edit2, Trash2, Save, Eye, EyeOff,
  Tag, Palette, Image as ImageIcon
} from 'lucide-react';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  active: boolean;
  createdAt?: any;
}

const defaultIcons = [
  '🔧', '⚡', '🎨', '🧹', '🌱', '🏗️', '💻', '🔩',
  '🚗', '🏠', '📷', '✂️', '💅', '🎵', '🎉', '🚚'
];

const defaultColors = [
  '#FF6B35', '#4ECDC4', '#45B7D1', '#FFA07A',
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
  '#F8B739', '#E74C3C', '#3498DB', '#2ECC71'
];

export default function AdminCategoriesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: '🔧',
    color: '#FF6B35',
    active: true
  });

  useEffect(() => {
    if (user) {
      loadCategories();
    }
  }, [user]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const q = query(collection(db, 'categories'), orderBy('name'));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Category[];
      setCategories(data);
    } catch (error) {
      console.error('Erro ao carregar categorias:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      if (!formData.name.trim()) {
        alert('Por favor, preencha o nome da categoria');
        return;
      }

      const categoryData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        icon: formData.icon,
        color: formData.color,
        active: formData.active,
        updatedAt: serverTimestamp()
      };

      if (editingCategory) {
        await updateDoc(doc(db, 'categories', editingCategory.id), categoryData);
        alert('✅ Categoria atualizada com sucesso!');
      } else {
        await addDoc(collection(db, 'categories'), {
          ...categoryData,
          createdAt: serverTimestamp()
        });
        alert('✅ Categoria criada com sucesso!');
      }

      resetForm();
      loadCategories();
    } catch (error: any) {
      console.error('Erro ao salvar categoria:', error);
      alert('Erro ao salvar: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      icon: category.icon || '🔧',
      color: category.color || '#FF6B35',
      active: category.active !== false
    });
    setShowModal(true);
  };

  const handleDelete = async (categoryId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta categoria?')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'categories', categoryId));
      alert('✅ Categoria excluída com sucesso!');
      loadCategories();
    } catch (error: any) {
      console.error('Erro ao excluir categoria:', error);
      alert('Erro ao excluir: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const toggleActive = async (category: Category) => {
    try {
      await updateDoc(doc(db, 'categories', category.id), {
        active: !category.active,
        updatedAt: serverTimestamp()
      });
      loadCategories();
    } catch (error: any) {
      console.error('Erro ao alterar status:', error);
      alert('Erro ao alterar status: ' + (error.message || 'Erro desconhecido'));
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      icon: '🔧',
      color: '#FF6B35',
      active: true
    });
    setEditingCategory(null);
    setShowModal(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando categorias...</p>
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
            <h1 className="text-3xl font-bold text-white">Gestão de Categorias</h1>
            <p className="text-gray-400">Criar e gerenciar categorias de serviços</p>
          </div>
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center space-x-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg px-4 py-2"
        >
          <Plus className="h-5 w-5" />
          <span>Nova Categoria</span>
        </button>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {categories.map((category) => (
          <div
            key={category.id}
            className={`bg-gray-800/50 border rounded-xl p-6 ${
              category.active ? 'border-gray-700' : 'border-gray-800 opacity-60'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl"
                style={{ backgroundColor: `${category.color}20` }}
              >
                {category.icon}
              </div>
              <button
                onClick={() => toggleActive(category)}
                className={`p-2 rounded-lg ${
                  category.active
                    ? 'text-green-400 hover:bg-green-500/10'
                    : 'text-gray-500 hover:bg-gray-700/50'
                }`}
                title={category.active ? 'Desativar' : 'Ativar'}
              >
                {category.active ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
              </button>
            </div>

            <h3 className="text-lg font-bold text-white mb-1">{category.name}</h3>
            {category.description && (
              <p className="text-gray-400 text-sm mb-4 line-clamp-2">{category.description}</p>
            )}

            <div className="flex items-center gap-2 mb-4">
              <div
                className="w-6 h-6 rounded-full border-2 border-gray-700"
                style={{ backgroundColor: category.color }}
              />
              <span className="text-xs text-gray-400">{category.color}</span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(category)}
                className="flex-1 px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Edit2 className="h-4 w-4" />
                <span className="text-sm">Editar</span>
              </button>
              <button
                onClick={() => handleDelete(category.id)}
                className="px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {categories.length === 0 && (
        <div className="text-center py-12">
          <Tag className="h-16 w-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Nenhuma categoria ainda</h3>
          <p className="text-gray-400 mb-6">Crie sua primeira categoria para começar</p>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="px-6 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg"
          >
            Criar Categoria
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
              </h2>
              <button
                onClick={resetForm}
                className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Nome */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Nome *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Eletricista"
                  className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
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
                  placeholder="Descrição da categoria..."
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                />
              </div>

              {/* Ícone */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Ícone
                </label>
                <div className="grid grid-cols-8 gap-2 mb-2">
                  {defaultIcons.map((icon) => (
                    <button
                      key={icon}
                      onClick={() => setFormData({ ...formData, icon })}
                      className={`p-3 rounded-lg text-2xl hover:bg-gray-700 transition-colors ${
                        formData.icon === icon ? 'bg-[var(--primary-orange)]/20 border-2 border-[var(--primary-orange)]' : 'bg-gray-700/50'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="Ou digite um emoji"
                  className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]"
                />
              </div>

              {/* Cor */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Cor
                </label>
                <div className="grid grid-cols-6 gap-2 mb-2">
                  {defaultColors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setFormData({ ...formData, color })}
                      className={`w-10 h-10 rounded-lg border-2 transition-all ${
                        formData.color === color ? 'border-white scale-110' : 'border-gray-600'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-full h-12 rounded-lg cursor-pointer"
                />
              </div>

              {/* Ativo */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-[var(--primary-orange)] focus:ring-[var(--primary-orange)]"
                />
                <label htmlFor="active" className="text-sm text-gray-300">
                  Categoria ativa
                </label>
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={resetForm}
                  className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSubmit}
                  className="flex-1 px-4 py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  <span>{editingCategory ? 'Salvar' : 'Criar'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




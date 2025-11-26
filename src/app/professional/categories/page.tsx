'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award, LogOut, Sun, Moon, Star, ArrowLeft, CheckCircle, X, Save
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

// Categorias disponíveis
const availableCategories = [
  { id: 'pedreiro', name: 'Pedreiro', icon: '🏗️' },
  { id: 'pintor', name: 'Pintor', icon: '🎨' },
  { id: 'eletricista', name: 'Eletricista', icon: '⚡' },
  { id: 'encanador', name: 'Encanador', icon: '🔧' },
  { id: 'marceneiro', name: 'Marceneiro', icon: '🪚' },
  { id: 'gesseiro', name: 'Gesseiro', icon: '🧱' },
  { id: 'azulejista', name: 'Azulejista', icon: '🔲' },
  { id: 'jardineiro', name: 'Jardineiro', icon: '🌱' },
  { id: 'faxineiro', name: 'Faxineiro', icon: '🧹' },
  { id: 'designer', name: 'Designer de Interiores', icon: '🏠' },
  { id: 'paisagista', name: 'Paisagista', icon: '🌳' },
  { id: 'arquiteto', name: 'Arquiteto', icon: '📐' },
  { id: 'mecanico', name: 'Mecânico', icon: '🔩' },
  { id: 'tecnico-informatica', name: 'Técnico em Informática', icon: '💻' },
  { id: 'cabeleireiro', name: 'Cabeleireiro', icon: '✂️' },
  { id: 'manicure', name: 'Manicure', icon: '💅' },
  { id: 'fotografo', name: 'Fotógrafo', icon: '📷' },
  { id: 'videomaker', name: 'Videomaker', icon: '🎥' },
  { id: 'personal-trainer', name: 'Personal Trainer', icon: '💪' },
  { id: 'nutricionista', name: 'Nutricionista', icon: '🥗' },
  { id: 'fisioterapeuta', name: 'Fisioterapeuta', icon: '🏥' },
  { id: 'enfermeiro', name: 'Enfermeiro', icon: '⚕️' },
  { id: 'cuidador', name: 'Cuidador', icon: '👨‍⚕️' },
  { id: 'dj', name: 'DJ', icon: '🎵' },
  { id: 'organizador-eventos', name: 'Organizador de Eventos', icon: '🎉' },
  { id: 'instalador-cameras', name: 'Instalador de Câmeras', icon: '📹' },
  { id: 'porteiro-eletronico', name: 'Porteiro Eletrônico', icon: '🚪' },
  { id: 'motorista', name: 'Motorista', icon: '🚗' },
  { id: 'frete', name: 'Frete', icon: '🚚' },
  { id: 'outros', name: 'Outros', icon: '🔨' }
];

export default function ProfessionalCategoriesPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [customCategory, setCustomCategory] = useState('');

  useEffect(() => {
    if (!user) {
      router.push('/professional/dashboard');
      return;
    }

    loadCategories();
  }, [user, router]);

  const loadCategories = async () => {
    if (!user) return;

    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        const specialties = data.specialties || [];
        setSelectedCategories(specialties);
      }
    } catch (error) {
      console.error('Erro ao carregar categorias:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => {
      if (prev.includes(categoryId)) {
        return prev.filter(id => id !== categoryId);
      } else {
        return [...prev, categoryId];
      }
    });
  };

  const addCustomCategory = () => {
    if (customCategory.trim() && !selectedCategories.includes(customCategory.trim())) {
      setSelectedCategories(prev => [...prev, customCategory.trim()]);
      setCustomCategory('');
    }
  };

  const removeCategory = (categoryId: string) => {
    setSelectedCategories(prev => prev.filter(id => id !== categoryId));
  };

  const handleSave = async () => {
    if (!user) return;

    if (selectedCategories.length === 0) {
      alert('⚠️ Selecione pelo menos uma categoria/especialidade');
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        specialties: selectedCategories
      });

      alert('✅ Categorias atualizadas com sucesso!');
      router.push('/professional/perfil');
    } catch (error) {
      console.error('Erro ao salvar categorias:', error);
      alert('Erro ao salvar categorias. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="layout-professional min-h-screen pb-24 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando categorias...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="layout-professional min-h-screen pb-24">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/perfil" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Award className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-white">AjeitaKi Pro</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Profissional</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-white">AjeitaKi Pro</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* Page Header */}
        <div className="mb-6 sm:mb-8">
          <Link 
            href="/professional/perfil"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-[var(--primary-orange)] mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">Voltar para Perfil</span>
          </Link>
          
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--primary-orange)]/10 rounded-full -translate-y-12 translate-x-12"></div>
            
            <div className="relative z-10 flex items-center gap-3">
              <div className="p-2 sm:p-2.5 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0">
                <Star className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--primary-orange)]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  Categorias e Especialidades
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  Selecione suas áreas de atuação
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Selected Categories Count */}
        <div className="mb-4 sm:mb-6">
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 sm:p-4">
            <p className="text-blue-400 text-sm sm:text-base">
              <span className="font-bold">{selectedCategories.length}</span> {selectedCategories.length === 1 ? 'categoria selecionada' : 'categorias selecionadas'}
            </p>
          </div>
        </div>

        {/* Categories Grid */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 mb-4 sm:mb-6">
          <h2 className="text-base sm:text-lg font-bold text-white mb-4">Categorias Disponíveis</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
            {availableCategories.map((category) => {
              const isSelected = selectedCategories.includes(category.id);
              return (
                <button
                  key={category.id}
                  onClick={() => toggleCategory(category.id)}
                  className={`p-3 sm:p-4 rounded-lg border-2 transition-all text-left ${
                    isSelected
                      ? 'border-[var(--primary-orange)] bg-[var(--primary-orange)]/20'
                      : 'border-gray-700 hover:border-[var(--primary-orange)]/50 bg-neutral-black/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{category.icon}</span>
                    {isSelected && (
                      <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
                    )}
                  </div>
                  <p className={`text-xs sm:text-sm font-medium ${
                    isSelected ? 'text-white' : 'text-gray-400'
                  }`}>
                    {category.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Category */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 mb-4 sm:mb-6">
          <h2 className="text-base sm:text-lg font-bold text-white mb-4">Adicionar Categoria Personalizada</h2>
          <div className="flex gap-2 sm:gap-3">
            <input
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addCustomCategory()}
              placeholder="Digite o nome da categoria..."
              className="flex-1 px-4 py-2 sm:py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
            />
            <button
              onClick={addCustomCategory}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
            >
              Adicionar
            </button>
          </div>
        </div>

        {/* Selected Categories List */}
        {selectedCategories.length > 0 && (
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 mb-4 sm:mb-6">
            <h2 className="text-base sm:text-lg font-bold text-white mb-4">Suas Especialidades</h2>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {selectedCategories.map((categoryId) => {
                const category = availableCategories.find(c => c.id === categoryId);
                return (
                  <div
                    key={categoryId}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-[var(--primary-orange)]/20 border border-[var(--primary-orange)]/50 rounded-lg"
                  >
                    <span className="text-lg">{category?.icon || '🔨'}</span>
                    <span className="text-white text-sm sm:text-base font-medium">
                      {category?.name || categoryId}
                    </span>
                    <button
                      onClick={() => removeCategory(categoryId)}
                      className="ml-1 text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => router.push('/professional/perfil')}
            className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving || selectedCategories.length === 0}
            className="flex-1 px-4 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Salvar Categorias</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Navigation */}
      <ProfessionalBottomNav />
    </div>
  );
}



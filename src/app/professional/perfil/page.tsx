'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User, Award, Settings, LogOut, Sun, Moon, Edit3, Save, X,
  Star, Briefcase, MapPin, Phone, Mail, Calendar, Shield, CheckCircle
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import { listenToUserReviews, Review } from '@/services/reviews';

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  profession: string;
  experience: string;
  description: string;
  address: string;
  rating: number;
  reviewsCount: number;
  completedJobs: number;
  verified: boolean;
  specialties: string[];
}

export default function ProfessionalProfilePage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [formData, setFormData] = useState<ProfileData>({
    name: '',
    email: '',
    phone: '',
    cpf: '',
    profession: '',
    experience: '',
    description: '',
    address: '',
    rating: 0,
    reviewsCount: 0,
    completedJobs: 0,
    verified: false,
    specialties: []
  });

  useEffect(() => {
    if (!user) return;

    const loadProfile = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          const profileData: ProfileData = {
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            cpf: data.cpf || '',
            profession: data.profession || '',
            experience: data.experience || '',
            description: data.description || '',
            address: data.address || '',
            rating: data.rating || 0,
            reviewsCount: data.reviewsCount || 0,
            completedJobs: data.completedJobs || 0,
            verified: data.verified || false,
            specialties: data.specialties || []
          };
          setProfile(profileData);
          setFormData(profileData);
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  // 🔥 OUVIR AVALIAÇÕES EM TEMPO REAL
  useEffect(() => {
    if (!user) return;

    const unsubscribe = listenToUserReviews(user.uid, (reviewsData) => {
      setReviews(reviewsData);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name: formData.name,
        phone: formData.phone,
        cpf: formData.cpf,
        profession: formData.profession,
        experience: formData.experience,
        description: formData.description,
        address: formData.address,
        specialties: formData.specialties
      });
      
      setProfile(formData);
      setEditing(false);
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(profile || formData);
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="layout-professional min-h-screen pb-24 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando perfil...</p>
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
            <Link href="/professional/dashboard" className="flex items-center space-x-2 sm:space-x-3">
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

              <Link href="/professional/settings" className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors">
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                    <User className="h-6 w-6 text-[var(--primary-orange)]" />
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-bold text-white">
                    Meu Perfil
                  </h1>
                </div>

                {!editing ? (
                  <button
                    onClick={() => setEditing(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg transition-all"
                  >
                    <Edit3 className="h-4 w-4" />
                    <span className="font-semibold">Editar</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCancel}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-all"
                    >
                      <X className="h-4 w-4" />
                      <span className="font-semibold">Cancelar</span>
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all disabled:opacity-50"
                    >
                      <Save className="h-4 w-4" />
                      <span className="font-semibold">{saving ? 'Salvando...' : 'Salvar'}</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm sm:text-base text-gray-400">
                Gerencie suas informações profissionais
              </p>
            </div>
          </div>
        </div>

        {/* Profile Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <Star className="h-5 w-5 text-[var(--primary-orange)] mr-2" />
              <span className="text-2xl font-black text-white">{profile?.rating || '0.0'}</span>
            </div>
            <p className="text-sm text-gray-400">Avaliação</p>
            <p className="text-xs text-gray-500">({profile?.reviewsCount || 0} avaliações)</p>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <Briefcase className="h-5 w-5 text-[var(--primary-orange)] mr-2" />
              <span className="text-2xl font-black text-white">{profile?.completedJobs || 0}</span>
            </div>
            <p className="text-sm text-gray-400">Trabalhos</p>
            <p className="text-xs text-gray-500">Concluídos</p>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center mb-2">
              <Shield className="h-5 w-5 text-[var(--primary-orange)] mr-2" />
              <span className="text-2xl font-black text-white">{profile?.verified ? '✓' : '✗'}</span>
            </div>
            <p className="text-sm text-gray-400">Verificado</p>
            <p className="text-xs text-gray-500">{profile?.verified ? 'Sim' : 'Não'}</p>
          </div>
        </div>

        {/* Profile Form */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Nome Completo</label>
                {editing ? (
                <input
                  type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Seu nome completo"
                  />
                ) : (
                  <p className="text-white font-semibold">{profile?.name || 'Não informado'}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                <p className="text-gray-400">{profile?.email || 'Não informado'}</p>
                  </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Telefone</label>
                {editing ? (
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="(11) 99999-9999"
                  />
                ) : (
                  <p className="text-white font-semibold">{profile?.phone || 'Não informado'}</p>
                )}
              </div>

                <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">CPF</label>
                {editing ? (
                  <input
                    type="text"
                    value={formData.cpf}
                    onChange={(e) => setFormData({...formData, cpf: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="000.000.000-00"
                  />
                ) : (
                  <p className="text-white font-semibold">{profile?.cpf || 'Não informado'}</p>
                )}
              </div>
                </div>

            {/* Right Column */}
            <div className="space-y-6">
                <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Profissão</label>
                {editing ? (
                  <input
                    type="text"
                    value={formData.profession}
                    onChange={(e) => setFormData({...formData, profession: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Ex: Eletricista, Encanador..."
                  />
                ) : (
                  <p className="text-white font-semibold">{profile?.profession || 'Não informado'}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Experiência</label>
                {editing ? (
                  <input
                    type="text"
                    value={formData.experience}
                    onChange={(e) => setFormData({...formData, experience: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Ex: 5 anos, Especialista..."
                  />
                ) : (
                  <p className="text-white font-semibold">{profile?.experience || 'Não informado'}</p>
                )}
                </div>

                <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Endereço</label>
                {editing ? (
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Rua, número, bairro, cidade"
                  />
                ) : (
                  <p className="text-white font-semibold">{profile?.address || 'Não informado'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">Descrição</label>
            {editing ? (
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows={4}
                className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                placeholder="Conte um pouco sobre você e seus serviços..."
              />
            ) : (
              <p className="text-white font-semibold">{profile?.description || 'Nenhuma descrição'}</p>
            )}
          </div>
        </div>

        {/* 🔥 SEÇÃO DE AVALIAÇÕES */}
        {reviews.length > 0 && (
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Star className="h-6 w-6 text-[var(--primary-orange)]" />
              Avaliações Recebidas ({reviews.length})
            </h2>
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="bg-neutral-black/50 border border-[var(--primary-orange)]/20 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{review.reviewer?.name || 'Cliente'}</h3>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= (review.rating || 0)
                                  ? 'text-yellow-400 fill-yellow-400'
                                  : 'text-gray-600'
                              }`}
                            />
                          ))}
                          <span className="text-sm text-gray-400 ml-2">{review.rating}/5</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-gray-500">
                      {review.createdAt?.toDate ? review.createdAt.toDate().toLocaleDateString('pt-BR') : 'N/A'}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="text-gray-300 text-sm mt-2">{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
            </div>
            
      {/* Bottom Navigation */}
      <ProfessionalBottomNav />
    </div>
  );
}
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { User } from '@/types/firebase';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import BottomNav from '@/components/BottomNav';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { FadeIn, ScaleOnHover } from '@/components/ui/Animations';
import { usersService } from '@/services/firebase';
import { auth } from '@/lib/firebase';
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  Settings,
  Sparkle,
  Star,
  Sun,
  Moon,
  TrendingUp,
  Zap,
  Heart,
} from 'lucide-react';

const specialtyOptions = [
  { id: 'limpeza', label: 'Limpeza', icon: '🧹' },
  { id: 'eletrica', label: 'Elétrica', icon: '⚡' },
  { id: 'encanamento', label: 'Encanamento', icon: '🔧' },
  { id: 'pintura', label: 'Pintura', icon: '🎨' },
  { id: 'jardinagem', label: 'Jardinagem', icon: '🌱' },
  { id: 'reforma', label: 'Reforma', icon: '🏗️' },
  { id: 'limpeza_piscina', label: 'Piscina', icon: '🏊' },
  { id: 'outros', label: 'Outros', icon: '✨' },
];

const ratingOptions = [
  { value: 4.5, label: 'Excelente (4.5+)' },
  { value: 4, label: 'Ótimo (4.0+)' },
  { value: 3.5, label: 'Bom (3.5+)' },
];

const getInitials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

export default function SearchPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [professionals, setProfessionals] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [premiumProfessionals, setPremiumProfessionals] = useState<Set<string>>(new Set());
  const [proProfessionals, setProProfessionals] = useState<Set<string>>(new Set());

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState('');
  const [minimumRating, setMinimumRating] = useState<number | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [favoritingId, setFavoritingId] = useState<string | null>(null);

  const isDark = theme === 'dark';
  const pageBackground = isDark
    ? 'bg-gradient-to-br from-neutral-black via-black to-neutral-black text-white'
    : 'bg-gradient-to-br from-orange-50 via-white to-white text-neutral-black';

  const mutedText = isDark ? 'text-gray-400' : 'text-gray-600';
  const cardBackground = isDark ? 'bg-neutral-black-light/60 border-[var(--primary-orange)]/20' : 'bg-white border-gray-200';
  const chipBase = isDark ? 'bg-neutral-black-light/60 text-gray-300' : 'bg-white text-gray-600 border border-gray-200';
  const chipActive =
    'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white shadow-lg shadow-orange-500/30 border border-orange-400/60';

  // Carregar favoritos do cliente
  useEffect(() => {
    if (!user) return;

    const loadFavorites = async () => {
      try {
        const { getClientFavorites } = await import('@/services/favorites');
        const clientFavorites = await getClientFavorites(user.uid);
        const favoriteIds = new Set(clientFavorites.map(f => f.professionalId));
        setFavorites(favoriteIds);
      } catch (error) {
        console.error('Erro ao carregar favoritos:', error);
      }
    };

    loadFavorites();
  }, [user]);

  useEffect(() => {
    const loadProfessionals = async () => {
      try {
        setLoading(true);
        setErrorMessage(null);

        const data = await usersService.getProfessionals({
          specialties: selectedSpecialty ? [selectedSpecialty] : undefined,
        });

        // 🔥 CARREGAR PLANOS DOS PROFISSIONAIS PARA ORDENAÇÃO
        const { hasPremiumPlan, hasProPlan } = await import('@/services/subscriptions');
        const premiumSet = new Set<string>();
        const proSet = new Set<string>();
        
        await Promise.all(
          data.map(async (prof) => {
            try {
              const isPro = await hasProPlan(prof.id);
              const isPremium = await hasPremiumPlan(prof.id);
              if (isPro) {
                proSet.add(prof.id);
              } else if (isPremium) {
                premiumSet.add(prof.id);
              }
            } catch (error) {
              // Ignorar erros individuais
            }
          })
        );
        
        setPremiumProfessionals(premiumSet);
        setProProfessionals(proSet);
        setProfessionals(data);
      } catch (error) {
        console.error('Erro ao carregar profissionais:', error);
        setErrorMessage('Não foi possível carregar os profissionais. Tente novamente.');
      } finally {
        setLoading(false);
      }
    };

    loadProfessionals();
  }, [selectedSpecialty, reloadToken]);

  const filteredProfessionals = useMemo(() => {
    return professionals
      .filter((professional) => {
        const { professionalData, clientData } = professional;

        if (selectedCity) {
          const city = clientData?.address.city || '';
          if (!city.toLowerCase().includes(selectedCity.toLowerCase())) {
            return false;
          }
        }

        if (minimumRating) {
          const rating = professionalData?.rating?.average ?? 0;
          if (rating < minimumRating) {
            return false;
          }
        }

        if (!searchTerm) {
          return true;
        }

        const term = searchTerm.toLowerCase();
        const matchesName = professional.name.toLowerCase().includes(term);
        const matchesExperience = professionalData?.experience?.toLowerCase().includes(term);
        const matchesSpecialty = professionalData?.specialties?.some((specialty) => specialty.toLowerCase().includes(term));

        return matchesName || matchesExperience || matchesSpecialty;
      })
      .sort((a, b) => {
        // 🔥 ORDENAR PREMIUM/PRO PRIMEIRO
        const aIsPro = proProfessionals.has(a.id);
        const bIsPro = proProfessionals.has(b.id);
        const aIsPremium = premiumProfessionals.has(a.id);
        const bIsPremium = premiumProfessionals.has(b.id);

        // Pro primeiro
        if (aIsPro && !bIsPro) return -1;
        if (!aIsPro && bIsPro) return 1;
        
        // Premium depois
        if (aIsPremium && !bIsPremium && !aIsPro && !bIsPro) return -1;
        if (!aIsPremium && bIsPremium && !aIsPro && !bIsPro) return 1;

        // Depois ordenar por rating
        const ratingA = a.professionalData?.rating?.average ?? 0;
        const ratingB = b.professionalData?.rating?.average ?? 0;

        if (ratingB !== ratingA) {
          return ratingB - ratingA;
        }

        // Por último, por jobs completados
        const jobsA = a.professionalData?.completedJobs ?? 0;
        const jobsB = b.professionalData?.completedJobs ?? 0;

        return jobsB - jobsA;
      });
  }, [professionals, searchTerm, selectedCity, minimumRating, premiumProfessionals, proProfessionals]);

  const handleSolicitarServico = (professionalId: string) => {
    router.push(`/request-service?professional=${professionalId}`);
  };

  const availableProfessionals = filteredProfessionals.filter(
    (professional) => (professional.professionalData?.availability?.days?.length ?? 0) > 0
  ).length;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="text-center space-y-6">
          <div className="w-20 h-20 bg-[var(--primary-orange)]/20 rounded-full flex items-center justify-center mx-auto">
            <Navigation className="h-10 w-10 text-[var(--primary-orange)]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Faça login para continuar</h1>
            <p className="text-gray-400 mb-6">Você precisa estar logado para buscar profissionais.</p>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
            >
              Ir para login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`layout-client min-h-screen pb-24 ${pageBackground}`}>
      <header
        className={`border-b sticky top-0 z-40 shadow-lg backdrop-blur-sm ${
          isDark ? 'border-[var(--primary-orange)]/30 bg-neutral-black/95' : 'border-[var(--primary-orange)]/30 bg-white/95'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/cliente" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className={`text-lg sm:text-xl font-bold ${isDark ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Clientes</p>
              </div>
              <div className="sm:hidden">
                <h1 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  isDark
                    ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20'
                    : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
                }`}
                title={isDark ? 'Tema claro' : 'Tema escuro'}
              >
                {isDark ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>

              <Link
                href="/settings"
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
                }`}
              >
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>

              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className={`p-2 rounded-lg transition-colors ${
                  isDark ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
                }`}
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <FadeIn>
          <div className="mb-8">
            <h1 className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-neutral-black'}`}>🔍 Buscar Profissionais</h1>
            <p className={mutedText}>Explore profissionais verificados e conecte-se com quem pode resolver seu serviço agora mesmo.</p>
          </div>
        </FadeIn>

        <FadeIn delay={0.1}>
          <div className="grid grid-cols-1 lg:grid-cols-6 gap-4 mb-6">
            <div className="lg:col-span-3 flex items-center relative">
              <Search className="absolute left-4 h-5 w-5 text-orange-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Pesquisar por nome, especialidade ou experiência..."
                className={`w-full pl-12 pr-4 py-3 rounded-xl border transition-all ${
                  isDark
                    ? 'bg-neutral-black-light/70 border-[var(--primary-orange)]/20 text-white focus:border-[var(--primary-orange)]/60'
                    : 'bg-white border-gray-200 text-neutral-black focus:border-[var(--primary-orange)]/60'
                } focus:ring-2 focus:ring-[var(--primary-orange)]/20`}
              />
            </div>

            <div className="lg:col-span-2">
              <input
                type="text"
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
                placeholder="Filtrar por cidade"
                className={`w-full px-4 py-3 rounded-xl border transition-all ${
                  isDark
                    ? 'bg-neutral-black-light/70 border-[var(--primary-orange)]/20 text-white focus:border-[var(--primary-orange)]/60'
                    : 'bg-white border-gray-200 text-neutral-black focus:border-[var(--primary-orange)]/60'
                } focus:ring-2 focus:ring-[var(--primary-orange)]/20`}
              />
            </div>

            <div className="lg:col-span-1">
              <select
                value={minimumRating ?? ''}
                onChange={(event) => setMinimumRating(event.target.value ? Number(event.target.value) : null)}
                className={`w-full px-4 py-3 rounded-xl border transition-all ${
                  isDark
                    ? 'bg-neutral-black-light/70 border-[var(--primary-orange)]/20 text-white focus:border-[var(--primary-orange)]/60'
                    : 'bg-white border-gray-200 text-neutral-black focus:border-[var(--primary-orange)]/60'
                } focus:ring-2 focus:ring-[var(--primary-orange)]/20`}
              >
                <option value="">Avaliação</option>
                {ratingOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    ⭐ {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={0.15}>
          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setSelectedSpecialty(null)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                selectedSpecialty ? chipBase : chipActive
              }`}
            >
              Todos
            </button>
            {specialtyOptions.map((option) => {
              const isActive = selectedSpecialty === option.id;
              return (
                <button
                  key={option.id}
                  onClick={() => setSelectedSpecialty(isActive ? null : option.id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    isActive ? chipActive : chipBase
                  }`}
                >
                  <span className="mr-2">{option.icon}</span>
                  {option.label}
                </button>
              );
            })}
          </div>
        </FadeIn>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
            <span className={`ml-3 ${isDark ? 'text-white' : 'text-neutral-black'}`}>Buscando profissionais...</span>
          </div>
        )}

        {!loading && errorMessage && (
          <FadeIn delay={0.2}>
            <div
              className={`rounded-xl p-8 text-center border ${
                isDark ? 'bg-red-500/10 border-red-500/40 text-red-200' : 'bg-red-50 border-red-200 text-red-600'
              }`}
            >
              <AlertCircle className="h-12 w-12 mx-auto mb-3" />
              <h3 className="text-xl font-semibold mb-2">Ops, algo deu errado</h3>
              <p>{errorMessage}</p>
              <button
                onClick={() => setReloadToken((prev) => prev + 1)}
                className="mt-4 inline-flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
              >
                Tentar novamente
              </button>
            </div>
          </FadeIn>
        )}

        {!loading && !errorMessage && filteredProfessionals.length === 0 && (
          <FadeIn delay={0.2}>
            <div
              className={`rounded-xl p-12 text-center border ${
                isDark ? 'bg-neutral-black-light/60 border-[var(--primary-orange)]/20' : 'bg-white border-gray-200 shadow-sm'
              }`}
            >
              <AlertCircle className={`h-16 w-16 mx-auto mb-4 ${isDark ? 'text-gray-400' : 'text-gray-400'}`} />
              <h3 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-neutral-black'}`}>
                Nenhum profissional encontrado
              </h3>
              <p className={`${mutedText} mb-6`}>Tente ajustar os filtros ou buscar por outro termo.</p>
            </div>
          </FadeIn>
        )}

        {!loading && !errorMessage && filteredProfessionals.length > 0 && (
          <FadeIn delay={0.2}>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProfessionals.slice(0, 10).map((professional) => {
                const rating = professional.professionalData?.rating?.average ?? 0;
                const ratingCount = professional.professionalData?.rating?.count ?? 0;
                const specialties = professional.professionalData?.specialties ?? [];
                const experience = professional.professionalData?.experience ?? 'Profissional qualificado';
                const completedJobs = professional.professionalData?.completedJobs ?? 0;
                const city = professional.clientData?.address.city ?? 'Cidade não informada';
                const phone = professional.phone ?? '';

                return (
                  <ScaleOnHover key={professional.id}>
                    <div className={`rounded-2xl border ${cardBackground} p-6 backdrop-blur`}>
                      <div className="flex items-start gap-4 mb-4">
                        <div
                          className={`w-16 h-16 rounded-xl flex items-center justify-center text-lg font-bold ${
                            isDark
                              ? 'bg-gradient-to-br from-orange-500/30 to-orange-600/30 text-orange-200'
                              : 'bg-gradient-to-br from-orange-100 to-orange-300 text-orange-700'
                          }`}
                        >
                          {professional.avatar ? (
                            <img src={professional.avatar} alt={professional.name} className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            getInitials(professional.name)
                          )}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-neutral-black'}`}>{professional.name}</h3>
                              {/* 🔥 BADGE PREMIUM/PRO */}
                              {proProfessionals.has(professional.id) && (
                                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-purple-500/20 to-purple-600/20 border border-purple-400/50">
                                  <Star className="h-3 w-3 text-purple-400 fill-purple-400" />
                                  <span className="text-xs font-bold text-purple-300">PRO</span>
                                </div>
                              )}
                              {premiumProfessionals.has(professional.id) && !proProfessionals.has(professional.id) && (
                                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[var(--primary-orange)]/20 to-orange-500/20 border border-[var(--primary-orange)]/50">
                                  <Star className="h-3 w-3 text-[var(--primary-orange)] fill-[var(--primary-orange)]" />
                                  <span className="text-xs font-bold text-orange-300">PREMIUM</span>
                                </div>
                              )}
                            </div>
                            <span className="flex items-center text-sm text-orange-400 gap-1">
                              <Star className="h-4 w-4 fill-current" />
                              {rating.toFixed(1)} <span className="text-xs">({ratingCount})</span>
                            </span>
                          </div>
                          <p className={`text-sm ${mutedText} line-clamp-2 mt-1`}>{experience}</p>
                          <div className="flex items-center gap-2 text-xs mt-2">
                            <MapPin className="h-4 w-4 text-blue-400" />
                            <span className="uppercase tracking-wide text-blue-400">{city}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 mb-4">
                        {specialties.slice(0, 4).map((specialty) => (
                          <span
                            key={specialty}
                            className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-500/15 border border-orange-500/30 text-orange-400"
                          >
                            {specialty}
                          </span>
                        ))}
                        {specialties.length > 4 && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-400">
                            +{specialties.length - 4}
                          </span>
                        )}
                      </div>

                      {/* Botão Favoritar */}
                      {user && (
                        <div className="flex items-center justify-end mb-4">
                          <button
                            onClick={async () => {
                              setFavoritingId(professional.id);
                              try {
                                const { addFavorite, removeFavorite, isFavorite } = await import('@/services/favorites');
                                const isFav = await isFavorite(user.uid, professional.id);
                                
                                if (isFav) {
                                  await removeFavorite(user.uid, professional.id);
                                  setFavorites(prev => {
                                    const newSet = new Set(prev);
                                    newSet.delete(professional.id);
                                    return newSet;
                                  });
                                } else {
                                  await addFavorite(user.uid, professional.id);
                                  setFavorites(prev => new Set(prev).add(professional.id));
                                }
                              } catch (error: any) {
                                console.error('Erro ao favoritar:', error);
                                alert(error.message || 'Erro ao favoritar profissional');
                              } finally {
                                setFavoritingId(null);
                              }
                            }}
                            disabled={favoritingId === professional.id}
                            className={`p-2 rounded-lg transition-all ${
                              favorites.has(professional.id)
                                ? 'text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20'
                                : 'text-gray-400 hover:text-red-400 hover:bg-red-500/10'
                            } disabled:opacity-50`}
                            title={favorites.has(professional.id) ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                          >
                            <Heart className={`h-5 w-5 ${favorites.has(professional.id) ? 'fill-current' : ''} ${favoritingId === professional.id ? 'animate-pulse' : ''}`} />
                          </button>
                        </div>
                      )}

                      <div
                        className={`grid grid-cols-2 gap-3 mb-5 rounded-xl p-4 ${
                          isDark ? 'bg-neutral-black/50 border border-[var(--primary-orange)]/20' : 'bg-orange-50 border border-orange-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-400" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-green-400">Serviços concluídos</p>
                            <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-neutral-black'}`}>{completedJobs}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Award className="h-4 w-4 text-blue-400" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-blue-400">Verificado</p>
                            <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-neutral-black'}`}>
                              {professional.professionalData?.verified ? 'Sim' : 'Em análise'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {phone && (
                          <a
                            href={`tel:${phone}`}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors"
                          >
                            <Phone className="h-4 w-4" />
                            Ligar
                          </a>
                        )}

                        <button
                          onClick={() => handleSolicitarServico(professional.id)}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white shadow-lg shadow-orange-500/30 hover:shadow-orange-500/40 transition-all"
                        >
                          <Briefcase className="h-4 w-4" />
                          Solicitar Serviço
                        </button>

                        <button
                          onClick={() => router.push(`/chats?start=${professional.id}`)}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border border-orange-500/40 text-orange-400 hover:bg-orange-500/10 transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Conversar
                        </button>
                      </div>
                    </div>
                  </ScaleOnHover>
                );
              })}
            </div>
            
            {/* 🔥 MENSAGEM DE LIMITE ATINGIDO (PLANO BÁSICO) */}
            {filteredProfessionals.length > 10 && (
              <div className={`mt-8 rounded-xl p-6 border ${
                isDark 
                  ? 'bg-gradient-to-r from-[var(--primary-orange)]/20 to-orange-600/20 border-[var(--primary-orange)]/50'
                  : 'bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200'
              }`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-neutral-black'}`}>
                      Você está vendo apenas 10 profissionais
                    </h3>
                    <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Faça upgrade para Premium e veja todos os {filteredProfessionals.length} profissionais disponíveis!
                    </p>
                  </div>
                  <Link
                    href="/premium"
                    className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                      isDark
                        ? 'bg-[var(--primary-orange)] hover:bg-orange-600 text-white'
                        : 'bg-orange-600 hover:bg-orange-700 text-white'
                    }`}
                  >
                    <Star className="h-5 w-5" />
                    Ver Planos
                  </Link>
                </div>
              </div>
            )}
          </FadeIn>
        )}

        {!loading && !errorMessage && filteredProfessionals.length > 0 && (
          <FadeIn delay={0.35}>
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              <ScaleOnHover>
                <div
                  className={`rounded-xl p-6 text-center border ${
                    isDark ? 'bg-gradient-to-br from-blue-600/20 to-blue-900/20 border-blue-500/30' : 'bg-blue-50 border-blue-200'
                  }`}
                >
                  <TrendingUp className={`h-8 w-8 mx-auto mb-3 ${isDark ? 'text-blue-300' : 'text-blue-600'}`} />
                  <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-blue-900'}`}>{filteredProfessionals.length}</p>
                  <p className={`${isDark ? 'text-blue-200' : 'text-blue-600'} text-sm`}>Profissionais disponíveis</p>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div
                  className={`rounded-xl p-6 text-center border ${
                    isDark ? 'bg-gradient-to-br from-orange-600/20 to-orange-900/20 border-orange-500/30' : 'bg-orange-50 border-orange-200'
                  }`}
                >
                  <Sparkle className={`h-8 w-8 mx-auto mb-3 ${isDark ? 'text-orange-300' : 'text-orange-600'}`} />
                  <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-orange-900'}`}>
                    {specialtyOptions.find((option) => option.id === selectedSpecialty)?.label ?? 'Todas as áreas'}
                  </p>
                  <p className={`${isDark ? 'text-orange-200' : 'text-orange-600'} text-sm`}>Especialidade filtrada</p>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div
                  className={`rounded-xl p-6 text-center border ${
                    isDark ? 'bg-gradient-to-br from-green-600/20 to-green-900/20 border-green-500/30' : 'bg-green-50 border-green-200'
                  }`}
                >
                  <Zap className={`h-8 w-8 mx-auto mb-3 ${isDark ? 'text-green-300' : 'text-green-600'}`} />
                  <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-green-900'}`}>{availableProfessionals}</p>
                  <p className={`${isDark ? 'text-green-200' : 'text-green-600'} text-sm`}>Disponíveis agora</p>
                </div>
              </ScaleOnHover>
            </div>
          </FadeIn>
        )}
      </div>

      <BottomNav />
    </div>
  );
}


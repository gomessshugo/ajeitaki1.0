'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Heart, Star, MapPin, Phone, Mail, MessageSquare,
  User, CheckCircle, Search, Filter, X
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import {
  listenToClientFavoritesWithDetails,
  removeFavorite,
  Favorite
} from '@/services/favorites';
import { createChat } from '@/services/chat';

export default function ClienteFavoritosPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

    // Listener em tempo real
    const unsubscribe = listenToClientFavoritesWithDetails(user.uid, (favs) => {
      setFavorites(favs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, router]);

  const handleRemoveFavorite = async (professionalId: string) => {
    if (!user) return;
    
    if (!confirm('Tem certeza que deseja remover este profissional dos favoritos?')) {
      return;
    }

    setRemovingId(professionalId);
    try {
      await removeFavorite(user.uid, professionalId);
    } catch (error: any) {
      console.error('Erro ao remover favorito:', error);
      alert(error.message || 'Erro ao remover favorito');
    } finally {
      setRemovingId(null);
    }
  };

  const handleStartChat = async (professional: any) => {
    if (!user) return;

    try {
      const chatId = await createChat({
        clientId: user.uid,
        clientName: user.displayName || 'Cliente',
        professionalId: professional.id,
        professionalName: professional.name
      });

      router.push(`/chat/${chatId}`);
    } catch (error: any) {
      console.error('Erro ao criar chat:', error);
      alert(error.message || 'Erro ao iniciar conversa');
    }
  };

  const filteredFavorites = favorites.filter(fav => {
    const professional = fav.professional || {};
    const searchLower = searchTerm.toLowerCase();
    return (
      professional.name?.toLowerCase().includes(searchLower) ||
      professional.profession?.toLowerCase().includes(searchLower) ||
      professional.specialties?.some((s: string) => s.toLowerCase().includes(searchLower))
    );
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center pb-20">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-black pb-20">
      {/* Header */}
      <div className="bg-neutral-black-light/50 border-b border-[var(--primary-orange)]/30 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <Heart className="h-6 w-6 text-[var(--primary-orange)] fill-current" />
                Meus Favoritos
              </h1>
              <p className="text-sm text-gray-400">
                Profissionais que você favoritou
              </p>
            </div>
          </div>

          {/* Busca */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar profissionais favoritos..."
              className="w-full pl-10 pr-4 py-2 bg-neutral-black border border-[var(--primary-orange)]/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {filteredFavorites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFavorites.map((favorite) => {
              const professional = favorite.professional || {};
              
              return (
                <div
                  key={favorite.id}
                  className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 hover:border-[var(--primary-orange)]/50 transition-all"
                >
                  {/* Header do Card */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        {professional.avatar ? (
                          <img
                            src={professional.avatar}
                            alt={professional.name}
                            className="w-14 h-14 rounded-full object-cover border-2 border-[var(--primary-orange)]/50"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-[var(--primary-orange)]/20 flex items-center justify-center border-2 border-[var(--primary-orange)]/50">
                            <User className="h-7 w-7 text-[var(--primary-orange)]" />
                          </div>
                        )}
                        {professional.verified && (
                          <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1">
                            <CheckCircle className="h-4 w-4 text-white" />
                          </div>
                        )}
                      </div>

                      {/* Nome e Profissão */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-white truncate">{professional.name}</h3>
                        <p className="text-sm text-gray-400 truncate">{professional.profession}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Star className="h-3 w-3 text-yellow-400 fill-current" />
                          <span className="text-xs text-gray-300">
                            {professional.rating?.toFixed(1) || '0.0'}
                          </span>
                          <span className="text-xs text-gray-500">
                            ({professional.reviewsCount || 0})
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Botão Remover */}
                    <button
                      onClick={() => handleRemoveFavorite(professional.id)}
                      disabled={removingId === professional.id}
                      className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
                      title="Remover dos favoritos"
                    >
                      <Heart className={`h-5 w-5 ${removingId === professional.id ? 'animate-pulse' : 'fill-current'}`} />
                    </button>
                  </div>

                  {/* Especialidades */}
                  {professional.specialties && professional.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {professional.specialties.slice(0, 3).map((specialty: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-[var(--primary-orange)]/20 text-[var(--primary-orange)] rounded-lg text-xs font-medium"
                        >
                          {specialty}
                        </span>
                      ))}
                      {professional.specialties.length > 3 && (
                        <span className="px-2 py-1 bg-gray-700 text-gray-400 rounded-lg text-xs">
                          +{professional.specialties.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Estatísticas */}
                  <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
                    <span>{professional.completedJobs || 0} trabalhos</span>
                    <span className={`${professional.available ? 'text-green-400' : 'text-gray-500'}`}>
                      {professional.available ? 'Disponível' : 'Indisponível'}
                    </span>
                  </div>

                  {/* Ações */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStartChat(professional)}
                      className="flex-1 px-4 py-2 bg-[var(--primary-orange)]/20 hover:bg-[var(--primary-orange)]/30 border border-[var(--primary-orange)]/30 text-[var(--primary-orange)] rounded-xl font-medium transition-all flex items-center justify-center gap-2"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Conversar
                    </button>
                    <Link
                      href={`/search?professional=${professional.id}`}
                      className="px-4 py-2 bg-neutral-black hover:bg-neutral-black-light border border-gray-700 text-white rounded-xl font-medium transition-all flex items-center justify-center"
                    >
                      <User className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Heart className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">
              {searchTerm ? 'Nenhum favorito encontrado' : 'Nenhum favorito ainda'}
            </h3>
            <p className="text-gray-400 mb-6">
              {searchTerm 
                ? 'Tente buscar com outros termos'
                : 'Adicione profissionais aos seus favoritos para acesso rápido'
              }
            </p>
            {!searchTerm && (
              <Link
                href="/search"
                className="inline-block px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all"
              >
                Buscar Profissionais
              </Link>
            )}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}




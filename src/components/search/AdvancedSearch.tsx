'use client';

import { useState, useEffect } from 'react';
import { SearchFilters, ServiceRequest, GeolocationData } from '@/types/firebase';
import { useGeolocation } from '@/hooks/useGeolocation';
import { serviceRequestsService } from '@/services/firebase';
import { 
  Search, MapPin, Filter, X, ChevronDown, 
  Target, Sliders, Calendar, DollarSign, 
  Star, Clock, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FadeIn, ScaleOnHover } from '@/components/ui/Animations';
import { useGlobalToast } from '@/context/ToastContext';

interface AdvancedSearchProps {
  onResults: (results: ServiceRequest[], filters: SearchFilters) => void;
  onLoading: (loading: boolean) => void;
  initialFilters?: Partial<SearchFilters>;
}

export default function AdvancedSearch({ 
  onResults, 
  onLoading, 
  initialFilters = {} 
}: AdvancedSearchProps) {
  const { success, error } = useGlobalToast();
  const { position, loading: locationLoading, getCurrentPosition } = useGeolocation();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    sortBy: 'date',
    sortOrder: 'desc',
    ...initialFilters
  });

  const [searching, setSearching] = useState(false);
  
  // Categories with icons
  const categories = [
    { id: 'limpeza', name: 'Limpeza', icon: '🧹' },
    { id: 'eletrica', name: 'Elétrica', icon: '⚡' },
    { id: 'encanamento', name: 'Encanamento', icon: '🔧' },
    { id: 'pintura', name: 'Pintura', icon: '🎨' },
    { id: 'jardinagem', name: 'Jardinagem', icon: '🌱' },
    { id: 'reforma', name: 'Reforma', icon: '🏗️' },
    { id: 'limpeza_piscina', name: 'Limpeza de Piscina', icon: '🏊' },
    { id: 'outros', name: 'Outros', icon: '⭐' }
  ];

  const urgencyLevels = [
    { value: 'low', label: 'Sem Pressa', color: 'text-green-400', icon: '🟢' },
    { value: 'medium', label: 'Normal', color: 'text-blue-400', icon: '🟡' },
    { value: 'high', label: 'Urgente', color: 'text-orange-400', icon: '🟠' },
    { value: 'urgent', label: 'Emergência', color: 'text-red-400', icon: '🔴' }
  ];

  const sortOptions = [
    { value: 'date', label: 'Data de Criação', icon: '📅' },
    { value: 'price', label: 'Preço', icon: '💰' },
    { value: 'distance', label: 'Distância', icon: '📍' },
    { value: 'rating', label: 'Avaliação', icon: '⭐' }
  ];

  useEffect(() => {
    // Busca inicial
    handleSearch();
  }, []);

  const handleSearch = async () => {
    setSearching(true);
    onLoading(true);

    try {
      // Construir filtros de busca
      const searchFilters: SearchFilters = {
        ...filters,
        location: position && filters.location ? {
          lat: position.lat,
          lng: position.lng,
          radius: filters.location.radius || 10
        } : undefined
      };

      // Fazer busca (implementar no serviço)
      const results = await searchServices(searchQuery, searchFilters);
      
      onResults(results, searchFilters);
      success('Busca Concluída', `${results.length} serviço(s) encontrado(s)`);
      
    } catch (err) {
      console.error('Erro na busca:', err);
      error('Erro na Busca', 'Não foi possível realizar a busca. Tente novamente.');
    } finally {
      setSearching(false);
      onLoading(false);
    }
  };

  const searchServices = async (query: string, searchFilters: SearchFilters): Promise<ServiceRequest[]> => {
    // Implementar busca real no Firebase
    // Por enquanto, retorna dados mock
    const allServices = await serviceRequestsService.getOpen({ limit: 100 });
    
    let filtered = allServices;

    // Filtrar por categoria
    if (searchFilters.category) {
      filtered = filtered.filter(service => service.category === searchFilters.category);
    }

    // Filtrar por query de texto
    if (query.trim()) {
      const queryLower = query.toLowerCase();
      filtered = filtered.filter(service => 
        service.title.toLowerCase().includes(queryLower) ||
        service.description.toLowerCase().includes(queryLower)
      );
    }

    // Filtrar por orçamento
    if (searchFilters.budget) {
      filtered = filtered.filter(service => 
        service.budget.max >= searchFilters.budget!.min &&
        service.budget.min <= searchFilters.budget!.max
      );
    }

    // Filtrar por urgência
    if (searchFilters.urgency) {
      filtered = filtered.filter(service => service.scheduling.urgency === searchFilters.urgency);
    }

    // Ordenar resultados
    if (searchFilters.sortBy) {
      filtered.sort((a, b) => {
        let comparison = 0;
        
        switch (searchFilters.sortBy) {
          case 'date':
            comparison = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            break;
          case 'price':
            comparison = a.budget.max - b.budget.max;
            break;
          case 'distance':
            // Implementar cálculo de distância se localização estiver disponível
            comparison = 0;
            break;
          default:
            comparison = 0;
        }

        return searchFilters.sortOrder === 'desc' ? comparison : -comparison;
      });
    }

    return filtered;
  };

  const handleLocationSearch = async () => {
    try {
      await getCurrentPosition();
      success('Localização Obtida', 'Agora você pode buscar serviços próximos a você');
    } catch (err) {
      error('Erro de Localização', 'Não foi possível obter sua localização');
    }
  };

  const clearFilters = () => {
    setFilters({
      sortBy: 'date',
      sortOrder: 'desc'
    });
    setSearchQuery('');
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.category) count++;
    if (filters.budget) count++;
    if (filters.urgency) count++;
    if (filters.location) count++;
    return count;
  };

  return (
    <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-8">
      <FadeIn>
        {/* Search Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Search className="h-6 w-6 text-orange-400" />
            <h2 className="text-xl font-semibold text-white">Busca Avançada</h2>
          </div>
          
          <div className="flex items-center space-x-2">
            {getActiveFiltersCount() > 0 && (
              <span className="px-2 py-1 bg-orange-500/20 text-orange-400 text-sm rounded-full">
                {getActiveFiltersCount()} filtro(s) ativo(s)
              </span>
            )}
            
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center space-x-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              <Sliders className="h-4 w-4" />
              <span className="hidden md:inline">Filtros Avançados</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Main Search Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">
          <div className="lg:col-span-6 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por serviço, descrição, palavras-chave..."
              className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={filters.category || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value || undefined }))}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
            >
              <option value="">📂 Todas as categorias</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              onClick={handleLocationSearch}
              disabled={locationLoading}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              {locationLoading ? (
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <Target className="h-4 w-4" />
              )}
              <span className="hidden md:inline">
                {position ? 'Localizado' : 'Localizar'}
              </span>
            </button>
          </div>

          <div className="lg:col-span-1">
            <button
              onClick={handleSearch}
              disabled={searching}
              className="w-full flex items-center justify-center px-4 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            >
              {searching ? (
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Advanced Filters */}
        <AnimatePresence>
          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-gray-700 pt-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Budget Filter */}
                <div>
                  <label className="block text-white font-medium mb-3 flex items-center space-x-2">
                    <DollarSign className="h-4 w-4" />
                    <span>Orçamento (R$)</span>
                  </label>
                  <div className="space-y-2">
                    <input
                      type="number"
                      placeholder="Mínimo"
                      value={filters.budget?.min || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        budget: { ...prev.budget, min: Number(e.target.value) || 0, max: prev.budget?.max || 10000 }
                      }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:border-orange-500"
                    />
                    <input
                      type="number"
                      placeholder="Máximo"
                      value={filters.budget?.max || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        budget: { min: prev.budget?.min || 0, max: Number(e.target.value) || 10000 }
                      }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:border-orange-500"
                    />
                  </div>
                </div>

                {/* Urgency Filter */}
                <div>
                  <label className="block text-white font-medium mb-3 flex items-center space-x-2">
                    <Clock className="h-4 w-4" />
                    <span>Urgência</span>
                  </label>
                  <select
                    value={filters.urgency || ''}
                    onChange={(e) => setFilters(prev => ({ 
                      ...prev, 
                      urgency: e.target.value as any || undefined 
                    }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:border-orange-500"
                  >
                    <option value="">Qualquer urgência</option>
                    {urgencyLevels.map(level => (
                      <option key={level.value} value={level.value}>
                        {level.icon} {level.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Distance Filter */}
                <div>
                  <label className="block text-white font-medium mb-3 flex items-center space-x-2">
                    <MapPin className="h-4 w-4" />
                    <span>Distância</span>
                  </label>
                  <select
                    value={filters.location?.radius || ''}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      location: position ? {
                        lat: position.lat,
                        lng: position.lng,
                        radius: Number(e.target.value) || 10
                      } : undefined
                    }))}
                    disabled={!position}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:border-orange-500 disabled:opacity-50"
                  >
                    <option value="">Qualquer distância</option>
                    <option value="1">1 km</option>
                    <option value="5">5 km</option>
                    <option value="10">10 km</option>
                    <option value="25">25 km</option>
                    <option value="50">50 km</option>
                  </select>
                  {!position && (
                    <p className="text-gray-400 text-xs mt-1">
                      Clique em "Localizar" para usar filtro de distância
                    </p>
                  )}
                </div>

                {/* Sort Options */}
                <div>
                  <label className="block text-white font-medium mb-3 flex items-center space-x-2">
                    <Star className="h-4 w-4" />
                    <span>Ordenar por</span>
                  </label>
                  <div className="space-y-2">
                    <select
                      value={filters.sortBy || 'date'}
                      onChange={(e) => setFilters(prev => ({ 
                        ...prev, 
                        sortBy: e.target.value as any 
                      }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:border-orange-500"
                    >
                      {sortOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                    
                    <select
                      value={filters.sortOrder || 'desc'}
                      onChange={(e) => setFilters(prev => ({ 
                        ...prev, 
                        sortOrder: e.target.value as 'asc' | 'desc'
                      }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:border-orange-500"
                    >
                      <option value="desc">Decrescente</option>
                      <option value="asc">Crescente</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Filter Actions */}
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-700">
                <div className="text-gray-400 text-sm">
                  {position && (
                    <span className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-green-400" />
                      <span>Localização: {position.lat.toFixed(4)}, {position.lng.toFixed(4)}</span>
                    </span>
                  )}
                </div>
                
                <div className="flex space-x-3">
                  <button
                    onClick={clearFilters}
                    className="flex items-center space-x-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                  >
                    <X className="h-4 w-4" />
                    <span>Limpar Filtros</span>
                  </button>
                  
                  <button
                    onClick={handleSearch}
                    disabled={searching}
                    className="flex items-center space-x-2 px-6 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    {searching ? (
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    <span>Buscar Agora</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </FadeIn>
    </div>
  );
}

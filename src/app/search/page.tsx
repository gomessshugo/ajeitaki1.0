'use client';

import { useState } from 'react';
import { ServiceRequest, SearchFilters } from '@/types/firebase';
import { useGeolocation } from '@/hooks/useGeolocation';
import AdvancedSearch from '@/components/search/AdvancedSearch';
import {
  MapPin, Clock, DollarSign, User, Calendar, Star,
  Grid, List, Filter, TrendingUp, AlertCircle,
  Navigation, Zap, Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FadeIn, AnimatedList, ScaleOnHover } from '@/components/ui/Animations';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import Link from 'next/link';

type ViewMode = 'grid' | 'list';

export default function SearchPage() {
  const { position, formatDistance, calculateDistance } = useGeolocation();
  
  const [results, setResults] = useState<ServiceRequest[]>([]);
  const [filters, setFilters] = useState<SearchFilters>({});
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showMap, setShowMap] = useState(false);

  const handleSearchResults = (searchResults: ServiceRequest[], searchFilters: SearchFilters) => {
    setResults(searchResults);
    setFilters(searchFilters);
  };

  const getUrgencyColor = (urgency: string) => {
    const colors = {
      'low': 'text-green-400 bg-green-400/20',
      'medium': 'text-blue-400 bg-blue-400/20',
      'high': 'text-orange-400 bg-orange-400/20',
      'urgent': 'text-red-400 bg-red-400/20'
    };
    return colors[urgency as keyof typeof colors] || 'text-gray-400 bg-gray-400/20';
  };

  const getUrgencyText = (urgency: string) => {
    const texts = {
      'low': 'Sem Pressa',
      'medium': 'Normal', 
      'high': 'Urgente',
      'urgent': 'Emergência'
    };
    return texts[urgency as keyof typeof texts] || urgency;
  };

  const calculateServiceDistance = (service: ServiceRequest): number | null => {
    if (!position || !service.location.coordinates) return null;
    
    return calculateDistance({
      lat: service.location.coordinates.lat,
      lng: service.location.coordinates.lng,
      timestamp: new Date()
    });
  };

  const renderGridView = () => (
    <AnimatedList className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {results.map((service) => {
        const distance = calculateServiceDistance(service);
        
        return (
          <ScaleOnHover key={service.id}>
            <Link href={`/service/${service.id}`}>
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-orange-500/50 transition-all cursor-pointer h-full">
                {/* Service Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2 line-clamp-2">
                      {service.title}
                    </h3>
                    <p className="text-gray-400 text-sm line-clamp-3 mb-3">
                      {service.description}
                    </p>
                  </div>
                  
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${getUrgencyColor(service.scheduling.urgency)}`}>
                    {getUrgencyText(service.scheduling.urgency)}
                  </div>
                </div>

                {/* Service Image/Category */}
                <div className="w-full h-32 bg-gradient-to-br from-orange-500/20 to-red-500/20 rounded-lg mb-4 flex items-center justify-center">
                  <div className="text-4xl">
                    {service.category === 'limpeza' ? '🧹' :
                     service.category === 'eletrica' ? '⚡' :
                     service.category === 'encanamento' ? '🔧' :
                     service.category === 'pintura' ? '🎨' : '⭐'}
                  </div>
                </div>

                {/* Service Info */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2 text-green-400">
                      <DollarSign className="h-4 w-4" />
                      <span>R$ {service.budget.min} - R$ {service.budget.max}</span>
                    </div>
                    {service.budget.negotiable && (
                      <span className="text-orange-400 text-xs">Negociável</span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 text-gray-300 text-sm">
                    <MapPin className="h-4 w-4" />
                    <span>{service.location.city}, {service.location.state}</span>
                    {distance && (
                      <span className="text-blue-400">• {formatDistance(distance)}</span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 text-gray-300 text-sm">
                    <User className="h-4 w-4" />
                    <span>{service.client.name}</span>
                    <span className="text-gray-500">•</span>
                    <Calendar className="h-4 w-4" />
                    <span>{new Date(service.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-700">
                    <div className="flex items-center space-x-4 text-xs text-gray-400">
                      <span className="capitalize">{service.category}</span>
                      <span>{service.proposals.length} proposta(s)</span>
                    </div>
                    
                    {service.scheduling.preferredDate && (
                      <div className="flex items-center space-x-1 text-xs text-blue-400">
                        <Clock className="h-3 w-3" />
                        <span>
                          {new Date(service.scheduling.preferredDate).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          </ScaleOnHover>
        );
      })}
    </AnimatedList>
  );

  const renderListView = () => (
    <AnimatedList className="space-y-4">
      {results.map((service) => {
        const distance = calculateServiceDistance(service);
        
        return (
          <ScaleOnHover key={service.id}>
            <Link href={`/service/${service.id}`}>
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-orange-500/50 transition-all cursor-pointer">
                <div className="flex items-start space-x-6">
                  {/* Service Icon */}
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-500/20 to-red-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <div className="text-2xl">
                      {service.category === 'limpeza' ? '🧹' :
                       service.category === 'eletrica' ? '⚡' :
                       service.category === 'encanamento' ? '🔧' :
                       service.category === 'pintura' ? '🎨' : '⭐'}
                    </div>
                  </div>

                  {/* Service Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-white mb-1">
                          {service.title}
                        </h3>
                        <p className="text-gray-400 text-sm line-clamp-2">
                          {service.description}
                        </p>
                      </div>
                      
                      <div className={`px-3 py-1 rounded-full text-xs font-medium ${getUrgencyColor(service.scheduling.urgency)}`}>
                        {getUrgencyText(service.scheduling.urgency)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div className="flex items-center space-x-2 text-green-400 text-sm">
                        <DollarSign className="h-4 w-4" />
                        <span>R$ {service.budget.min} - R$ {service.budget.max}</span>
                      </div>

                      <div className="flex items-center space-x-2 text-gray-300 text-sm">
                        <MapPin className="h-4 w-4" />
                        <span>{service.location.city}</span>
                        {distance && (
                          <span className="text-blue-400">({formatDistance(distance)})</span>
                        )}
                      </div>

                      <div className="flex items-center space-x-2 text-gray-300 text-sm">
                        <User className="h-4 w-4" />
                        <span>{service.client.name}</span>
                      </div>

                      <div className="flex items-center space-x-2 text-gray-300 text-sm">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(service.createdAt).toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-xs text-gray-400">
                        <span className="capitalize">{service.category}</span>
                        <span>{service.proposals.length} proposta(s)</span>
                        {service.budget.negotiable && (
                          <span className="text-orange-400">Negociável</span>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        {service.scheduling.preferredDate && (
                          <div className="flex items-center space-x-1 text-xs text-blue-400">
                            <Clock className="h-3 w-3" />
                            <span>
                              Prazo: {new Date(service.scheduling.preferredDate).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                        )}
                        
                        <button className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm rounded-lg transition-colors">
                          Ver Detalhes
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </ScaleOnHover>
        );
      })}
    </AnimatedList>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <FadeIn>
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">🔍 Buscar Serviços</h1>
            <p className="text-gray-400">
              Encontre o profissional perfeito para suas necessidades
            </p>
          </div>
        </FadeIn>

        {/* Search Component */}
        <AdvancedSearch 
          onResults={handleSearchResults}
          onLoading={setLoading}
        />

        {/* Results Header */}
        <FadeIn delay={0.1}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <h2 className="text-xl font-semibold text-white">
                Resultados da Busca
              </h2>
              
              {results.length > 0 && (
                <div className="flex items-center space-x-2 text-gray-400">
                  <span>{results.length} serviço(s) encontrado(s)</span>
                  {filters.location && (
                    <>
                      <span>•</span>
                      <div className="flex items-center space-x-1">
                        <Navigation className="h-4 w-4 text-blue-400" />
                        <span>Raio: {filters.location.radius}km</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {results.length > 0 && (
              <div className="flex items-center space-x-2">
                {/* View Mode Toggle */}
                <div className="flex bg-gray-700 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded transition-colors ${
                      viewMode === 'grid' 
                        ? 'bg-orange-600 text-white' 
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <Grid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded transition-colors ${
                      viewMode === 'list' 
                        ? 'bg-orange-600 text-white' 
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </FadeIn>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
            <span className="ml-3 text-white">Buscando serviços...</span>
          </div>
        )}

        {/* Results */}
        {!loading && results.length > 0 && (
          <FadeIn delay={0.2}>
            {viewMode === 'grid' ? renderGridView() : renderListView()}
          </FadeIn>
        )}

        {/* No Results */}
        {!loading && results.length === 0 && (
          <FadeIn delay={0.2}>
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-12 text-center">
              <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                Nenhum serviço encontrado
              </h3>
              <p className="text-gray-400 mb-6">
                Tente ajustar seus filtros de busca ou realizar uma nova pesquisa
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Link
                  href="/request-service"
                  className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors"
                >
                  Solicitar Novo Serviço
                </Link>
                
                <Link
                  href="/professional/opportunities"
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Ver Oportunidades
                </Link>
              </div>
            </div>
          </FadeIn>
        )}

        {/* Quick Stats */}
        {results.length > 0 && (
          <FadeIn delay={0.3}>
            <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6">
              <ScaleOnHover>
                <div className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 border border-blue-500/30 rounded-xl p-6 text-center">
                  <TrendingUp className="h-8 w-8 text-blue-400 mx-auto mb-3" />
                  <p className="text-2xl font-bold text-white">
                    {results.length}
                  </p>
                  <p className="text-blue-400 text-sm">Serviços Disponíveis</p>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div className="bg-gradient-to-br from-green-600/20 to-green-800/20 border border-green-500/30 rounded-xl p-6 text-center">
                  <Zap className="h-8 w-8 text-green-400 mx-auto mb-3" />
                  <p className="text-2xl font-bold text-white">
                    {results.filter(r => r.scheduling.urgency === 'urgent').length}
                  </p>
                  <p className="text-green-400 text-sm">Emergências</p>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 border border-purple-500/30 rounded-xl p-6 text-center">
                  <DollarSign className="h-8 w-8 text-purple-400 mx-auto mb-3" />
                  <p className="text-2xl font-bold text-white">
                    R$ {Math.round(results.reduce((sum, r) => sum + r.budget.max, 0) / results.length)}
                  </p>
                  <p className="text-purple-400 text-sm">Orçamento Médio</p>
                </div>
              </ScaleOnHover>

              <ScaleOnHover>
                <div className="bg-gradient-to-br from-orange-600/20 to-orange-800/20 border border-orange-500/30 rounded-xl p-6 text-center">
                  <Award className="h-8 w-8 text-orange-400 mx-auto mb-3" />
                  <p className="text-2xl font-bold text-white">
                    {position ? results.filter(r => calculateServiceDistance(r) && calculateServiceDistance(r)! <= 10).length : '—'}
                  </p>
                  <p className="text-orange-400 text-sm">Próximos (10km)</p>
                </div>
              </ScaleOnHover>
            </div>
          </FadeIn>
        )}
      </div>
    </div>
  );
}

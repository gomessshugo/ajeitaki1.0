'use client';

import { useState, useEffect } from 'react';
import { listenToActiveSponsors, incrementSponsorView, incrementSponsorClick, Sponsor } from '@/services/sponsors';
import { ExternalLink } from 'lucide-react';

interface SponsorsBannerProps {
  userType?: 'client' | 'professional';
  className?: string;
  height?: string;
}

export default function SponsorsBanner({ userType, className = '', height }: SponsorsBannerProps) {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!userType) {
      // Para landing page, buscar todos os patrocinadores ativos
      const loadSponsors = async () => {
        try {
          const { getActiveSponsors } = await import('@/services/sponsors');
          const allSponsors = await getActiveSponsors(); // Sem userType = busca todos
          setSponsors(allSponsors);
          // Incrementar visualização apenas uma vez quando carregar
          if (allSponsors.length > 0) {
            incrementSponsorView(allSponsors[0].id);
          }
        } catch (error) {
          console.error('Erro ao carregar patrocinadores:', error);
        }
      };
      loadSponsors();
      
      // Atualizar a cada 30 segundos para pegar novos banners
      const interval = setInterval(loadSponsors, 30000);
      return () => clearInterval(interval);
    }

    const unsubscribe = listenToActiveSponsors(userType, (sponsorsData) => {
      setSponsors(sponsorsData);
      // Incrementar visualização apenas para o banner atual quando mudar
      if (sponsorsData.length > 0) {
        incrementSponsorView(sponsorsData[0].id);
      }
    });

    return () => unsubscribe();
  }, [userType]);

  // Auto-rotate banners a cada 5 segundos
  useEffect(() => {
    if (sponsors.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % sponsors.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [sponsors.length]);

  // Incrementar visualização quando o banner mudar
  useEffect(() => {
    if (sponsors.length > 0 && sponsors[currentIndex]) {
      incrementSponsorView(sponsors[currentIndex].id);
    }
  }, [currentIndex, sponsors]);

  if (sponsors.length === 0) return null;

  const currentSponsor = sponsors[currentIndex];

  const handleClick = () => {
    if (currentSponsor.linkUrl) {
      incrementSponsorClick(currentSponsor.id);
      window.open(currentSponsor.linkUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div
        onClick={handleClick}
        className={`relative overflow-hidden rounded-xl transition-transform hover:scale-[1.02] ${
          currentSponsor.linkUrl ? 'cursor-pointer hover:shadow-lg' : 'cursor-default'
        }`}
        style={height ? { height } : { minHeight: '200px' }}
      >
        <img
          src={currentSponsor.imageUrl}
          alt={currentSponsor.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            // Fallback se a imagem não carregar
            (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="400"%3E%3Crect fill="%23f97316" width="800" height="400"/%3E%3Ctext x="50%25" y="50%25" font-size="24" fill="white" text-anchor="middle" dy=".3em"%3E' + currentSponsor.name + '%3C/text%3E%3C/svg%3E';
          }}
        />
        {currentSponsor.linkUrl && (
          <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1">
            <ExternalLink className="h-4 w-4 text-white" />
            <span className="text-xs text-white font-medium">Clique para visitar</span>
          </div>
        )}
        {/* Badge "Patrocinado" */}
        <div className="absolute top-2 left-2 bg-[var(--primary-orange)]/90 backdrop-blur-sm px-3 py-1 rounded-lg">
          <span className="text-xs text-white font-bold">✨ Patrocinado</span>
        </div>
      </div>

      {/* Dots indicator */}
      {sponsors.length > 1 && (
        <div className="flex justify-center gap-2 mt-3">
          {sponsors.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`h-2 rounded-full transition-all ${
                index === currentIndex
                  ? 'w-6 bg-[var(--primary-orange)]'
                  : 'w-2 bg-gray-400/50 hover:bg-gray-400'
              }`}
              aria-label={`Banner ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}


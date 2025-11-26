'use client';

import { useState } from 'react';
import { Image as ImageIcon, X, Star, Tag, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { PortfolioItem } from '@/services/portfolio';
import { Timestamp } from 'firebase/firestore';

interface PortfolioGalleryProps {
  items: PortfolioItem[];
  professionalId: string;
  maxItems?: number;
  showFeaturedOnly?: boolean;
}

export default function PortfolioGallery({ 
  items, 
  professionalId, 
  maxItems,
  showFeaturedOnly = false 
}: PortfolioGalleryProps) {
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const displayItems = showFeaturedOnly
    ? items.filter(item => item.featured)
    : items;

  const limitedItems = maxItems
    ? displayItems.slice(0, maxItems)
    : displayItems;

  const formatDate = (date: Timestamp | Date | any) => {
    if (!date) return '';
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('pt-BR');
  };

  const openLightbox = (item: PortfolioItem, imageIndex: number = 0) => {
    setSelectedItem(item);
    setCurrentImageIndex(imageIndex);
  };

  const closeLightbox = () => {
    setSelectedItem(null);
    setCurrentImageIndex(0);
  };

  const nextImage = () => {
    if (!selectedItem) return;
    const nextIndex = (currentImageIndex + 1) % selectedItem.images.length;
    setCurrentImageIndex(nextIndex);
  };

  const prevImage = () => {
    if (!selectedItem) return;
    const prevIndex = currentImageIndex === 0 
      ? selectedItem.images.length - 1 
      : currentImageIndex - 1;
    setCurrentImageIndex(prevIndex);
  };

  if (limitedItems.length === 0) {
    return (
      <div className="text-center py-12">
        <ImageIcon className="h-16 w-16 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">Nenhum trabalho no portfólio ainda</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {limitedItems.map((item) => (
          <div
            key={item.id}
            className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl overflow-hidden hover:border-[var(--primary-orange)]/50 transition-all cursor-pointer group"
            onClick={() => openLightbox(item, 0)}
          >
            {/* Imagem Principal */}
            <div className="relative aspect-video bg-neutral-black">
              {item.images.length > 0 ? (
                <>
                  <img
                    src={item.images[0]}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {item.images.length > 1 && (
                    <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                      +{item.images.length - 1}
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

              {/* Overlay no hover */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                <p className="text-white opacity-0 group-hover:opacity-100 transition-opacity text-sm font-medium">
                  Ver detalhes
                </p>
              </div>
            </div>

            {/* Informações */}
            <div className="p-4">
              <h3 className="font-bold text-white mb-1 line-clamp-1">{item.title}</h3>
              {item.description && (
                <p className="text-sm text-gray-400 mb-2 line-clamp-2">{item.description}</p>
              )}
              
              <div className="flex items-center gap-2 text-xs text-gray-500">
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
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedItem && (
        <div 
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={closeLightbox}
        >
          <div 
            className="max-w-4xl w-full max-h-[90vh] relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Botão Fechar */}
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 z-10 bg-black/70 hover:bg-black/90 text-white rounded-full p-2 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>

            {/* Navegação de Imagens */}
            {selectedItem.images.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 bg-black/70 hover:bg-black/90 text-white rounded-full p-2 transition-colors"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 bg-black/70 hover:bg-black/90 text-white rounded-full p-2 transition-colors"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            {/* Imagem Atual */}
            <div className="bg-neutral-black-light rounded-xl overflow-hidden">
              <img
                src={selectedItem.images[currentImageIndex]}
                alt={selectedItem.title}
                className="w-full h-auto max-h-[70vh] object-contain mx-auto"
              />
            </div>

            {/* Informações do Trabalho */}
            <div className="bg-neutral-black-light/95 backdrop-blur-sm rounded-xl p-6 mt-4">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-xl font-bold text-white">{selectedItem.title}</h3>
                    {selectedItem.featured && (
                      <Star className="h-5 w-5 text-yellow-400 fill-current" />
                    )}
                  </div>
                  {selectedItem.description && (
                    <p className="text-gray-300 mb-3">{selectedItem.description}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">Categoria:</span>
                  <span className="text-white ml-2 capitalize">{selectedItem.category}</span>
                </div>
                {selectedItem.location && (
                  <div>
                    <span className="text-gray-400">Localização:</span>
                    <span className="text-white ml-2">{selectedItem.location}</span>
                  </div>
                )}
                {selectedItem.completedAt && (
                  <div>
                    <span className="text-gray-400">Concluído em:</span>
                    <span className="text-white ml-2">{formatDate(selectedItem.completedAt)}</span>
                  </div>
                )}
                {selectedItem.tags && selectedItem.tags.length > 0 && (
                  <div className="col-span-2">
                    <span className="text-gray-400">Tags:</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {selectedItem.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-[var(--primary-orange)]/20 text-[var(--primary-orange)] rounded text-xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Indicador de Imagens */}
              {selectedItem.images.length > 1 && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  {selectedItem.images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentImageIndex(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === currentImageIndex
                          ? 'w-8 bg-[var(--primary-orange)]'
                          : 'w-2 bg-gray-600 hover:bg-gray-500'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}




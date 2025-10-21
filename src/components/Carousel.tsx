'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Star } from 'lucide-react';

interface CarouselItem {
  id: string;
  name: string;
  logo: string;
  description: string;
  url: string;
  tier: 'premium' | 'gold' | 'silver';
  category: string;
  discount?: string;
}

interface CarouselProps {
  items: CarouselItem[];
  autoPlay?: boolean;
  autoPlayInterval?: number;
  userType?: 'client' | 'professional';
}

export const Carousel: React.FC<CarouselProps> = ({ 
  items, 
  autoPlay = true, 
  autoPlayInterval = 4000,
  userType = 'client'
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Auto-play functionality
  useEffect(() => {
    if (!autoPlay || isPaused || items.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % items.length);
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [autoPlay, autoPlayInterval, isPaused, items.length]);

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + items.length) % items.length);
  };

  const goToNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % items.length);
  };

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  if (items.length === 0) return null;

  const currentItem = items[currentIndex];

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'premium': return userType === 'client' ? 'from-purple-100 to-pink-100 border-purple-200' : 'from-white to-gray-50 border-purple-300';
      case 'gold': return userType === 'client' ? 'from-yellow-100 to-orange-100 border-yellow-200' : 'from-white to-gray-50 border-yellow-300';
      case 'silver': return userType === 'client' ? 'from-gray-100 to-slate-100 border-gray-200' : 'from-white to-gray-50 border-gray-300';
      default: return userType === 'client' ? 'from-white to-gray-50 border-gray-200' : 'from-white to-gray-50 border-gray-300';
    }
  };

  const textColor = userType === 'client' ? 'text-gray-900' : 'text-gray-900';
  const subtextColor = userType === 'client' ? 'text-gray-600' : 'text-gray-700';

  return (
    <div 
      className="relative w-full"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Main carousel item */}
      <div className={`bg-gradient-to-br ${getTierColor(currentItem.tier)} border-2 rounded-2xl p-6 shadow-lg transition-all duration-500 hover:scale-[1.02]`}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-4">
            <div className={`w-16 h-16 ${userType === 'client' ? 'bg-white shadow-md' : 'bg-gray-100 shadow-md'} rounded-2xl flex items-center justify-center text-3xl`}>
              {currentItem.logo}
            </div>
            <div>
              <h3 className={`text-xl font-bold ${textColor}`}>{currentItem.name}</h3>
              <div className="flex items-center space-x-2 mt-1">
                <Star className={`w-4 h-4 ${
                  currentItem.tier === 'premium' ? 'text-purple-500' : 
                  currentItem.tier === 'gold' ? 'text-yellow-500' : 'text-gray-500'
                }`} />
                <span className={`text-sm font-medium ${subtextColor} capitalize`}>
                  {currentItem.tier}
                </span>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => window.open(currentItem.url, '_blank')}
            className={`p-2 rounded-xl ${
              userType === 'client' ? 'bg-white/80 hover:bg-white' : 'bg-gray-100 hover:bg-gray-200'
            } transition-colors group`}
          >
            <ExternalLink className={`w-5 h-5 ${subtextColor} group-hover:text-[var(--primary-orange)]`} />
          </button>
        </div>

        <p className={`${subtextColor} text-sm mb-4 leading-relaxed`}>
          {currentItem.description}
        </p>

        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold px-3 py-2 rounded-lg ${
            userType === 'client' ? 'bg-white/80' : 'bg-gray-100'
          } ${subtextColor}`}>
            {currentItem.category}
          </span>
          
          {currentItem.discount && (
            <span className="text-sm font-bold text-[var(--primary-orange)] bg-[var(--primary-orange)]/10 px-3 py-1 rounded-full">
              {currentItem.discount}
            </span>
          )}
        </div>

        {/* Premium badge */}
        {currentItem.tier === 'premium' && (
          <div className="absolute -top-3 -right-3">
            <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
              ⭐ Premium
            </div>
          </div>
        )}
      </div>

      {/* Navigation arrows */}
      {items.length > 1 && (
        <>
          <button
            onClick={goToPrevious}
            className={`absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full ${
              userType === 'client' ? 'bg-white shadow-md' : 'bg-white shadow-lg'
            } ${textColor} hover:scale-110 transition-transform z-10`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <button
            onClick={goToNext}
            className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full ${
              userType === 'client' ? 'bg-white shadow-md' : 'bg-white shadow-lg'
            } ${textColor} hover:scale-110 transition-transform z-10`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Dots indicator */}
      {items.length > 1 && (
        <div className="flex justify-center space-x-2 mt-4">
          {items.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentIndex 
                  ? 'bg-[var(--primary-orange)] w-6' 
                  : userType === 'client' ? 'bg-gray-300 hover:bg-gray-400' : 'bg-gray-600 hover:bg-gray-500'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Carousel;

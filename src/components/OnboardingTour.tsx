'use client';

import { useState, useEffect, useRef } from 'react';
import { X, ChevronRight, ChevronLeft, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface TourStep {
  id: string;
  target: string; // Seletor CSS do elemento alvo
  title: string;
  description: string;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center' | 'auto';
  action?: () => void; // Ação a ser executada antes de mostrar o step
}

interface OnboardingTourProps {
  steps: TourStep[];
  tourId: string; // ID único para identificar o tour (ex: 'professional-dashboard', 'client-dashboard')
  onComplete?: () => void;
  onSkip?: () => void;
  theme?: 'dark' | 'light';
}

export default function OnboardingTour({
  steps,
  tourId,
  onComplete,
  onSkip,
  theme = 'dark'
}: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0, height: 0 });
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});
  const overlayRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Detectar se é mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    // Verificar se o tour já foi completado
    const tourCompleted = localStorage.getItem(`tour_${tourId}_completed`);
    if (tourCompleted === 'true') {
      return;
    }

    // Verificar se o tour foi iniciado
    const tourStarted = localStorage.getItem(`tour_${tourId}_started`);
    if (tourStarted === 'true') {
      startTour();
    } else {
      // Aguardar um pouco antes de iniciar automaticamente
      const timer = setTimeout(() => {
        startTour();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [tourId]);

  useEffect(() => {
    if (isVisible && steps.length > 0) {
      updateTargetPosition();
      const resizeHandler = () => updateTargetPosition();
      const scrollHandler = () => updateTargetPosition();
      
      window.addEventListener('resize', resizeHandler);
      window.addEventListener('scroll', scrollHandler, true);
      
      return () => {
        window.removeEventListener('resize', resizeHandler);
        window.removeEventListener('scroll', scrollHandler, true);
      };
    }
  }, [currentStep, isVisible, steps]);

  const startTour = () => {
    localStorage.setItem(`tour_${tourId}_started`, 'true');
    setIsVisible(true);
    setCurrentStep(0);
  };

  const calculateTooltipPosition = (rect: DOMRect, preferredPosition: string): React.CSSProperties => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const tooltipWidth = isMobile ? Math.min(viewportWidth - 32, 320) : 400;
    const tooltipHeight = 200; // Estimativa
    const spacing = isMobile ? 12 : 20;
    const padding = isMobile ? 16 : 24;

    // Em mobile, sempre usar bottom ou top, nunca left/right
    if (isMobile) {
      const spaceBelow = viewportHeight - rect.bottom;
      const spaceAbove = rect.top;
      
      if (spaceBelow >= tooltipHeight + spacing + padding) {
        // Colocar abaixo
        return {
          position: 'fixed',
          top: `${rect.bottom + spacing}px`,
          left: '50%',
          transform: 'translateX(-50%)',
          width: `${tooltipWidth}px`,
          maxWidth: `calc(100vw - ${padding * 2}px)`,
          zIndex: 10000
        };
      } else if (spaceAbove >= tooltipHeight + spacing + padding) {
        // Colocar acima
        return {
          position: 'fixed',
          bottom: `${viewportHeight - rect.top + spacing}px`,
          left: '50%',
          transform: 'translateX(-50%)',
          width: `${tooltipWidth}px`,
          maxWidth: `calc(100vw - ${padding * 2}px)`,
          zIndex: 10000
        };
      } else {
        // Não cabe, colocar no centro da tela
        return {
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: `${tooltipWidth}px`,
          maxWidth: `calc(100vw - ${padding * 2}px)`,
          zIndex: 10000
        };
      }
    } else {
      // Desktop: usar posição preferida se possível
      const style: React.CSSProperties = {
        position: 'fixed',
        zIndex: 10000,
        width: `${tooltipWidth}px`
      };

      switch (preferredPosition) {
        case 'top':
          if (rect.top >= tooltipHeight + spacing) {
            style.bottom = `${viewportHeight - rect.top + spacing}px`;
            style.left = `${Math.max(padding, Math.min(rect.left + rect.width / 2 - tooltipWidth / 2, viewportWidth - tooltipWidth - padding))}px`;
          } else {
            // Não cabe acima, colocar abaixo
            style.top = `${rect.bottom + spacing}px`;
            style.left = `${Math.max(padding, Math.min(rect.left + rect.width / 2 - tooltipWidth / 2, viewportWidth - tooltipWidth - padding))}px`;
          }
          break;
        case 'bottom':
          if (viewportHeight - rect.bottom >= tooltipHeight + spacing) {
            style.top = `${rect.bottom + spacing}px`;
            style.left = `${Math.max(padding, Math.min(rect.left + rect.width / 2 - tooltipWidth / 2, viewportWidth - tooltipWidth - padding))}px`;
          } else {
            // Não cabe abaixo, colocar acima
            style.bottom = `${viewportHeight - rect.top + spacing}px`;
            style.left = `${Math.max(padding, Math.min(rect.left + rect.width / 2 - tooltipWidth / 2, viewportWidth - tooltipWidth - padding))}px`;
          }
          break;
        case 'left':
          if (rect.left >= tooltipWidth + spacing) {
            style.right = `${viewportWidth - rect.left + spacing}px`;
            style.top = `${Math.max(padding, Math.min(rect.top + rect.height / 2 - tooltipHeight / 2, viewportHeight - tooltipHeight - padding))}px`;
          } else {
            // Não cabe à esquerda, colocar à direita
            style.left = `${rect.right + spacing}px`;
            style.top = `${Math.max(padding, Math.min(rect.top + rect.height / 2 - tooltipHeight / 2, viewportHeight - tooltipHeight - padding))}px`;
          }
          break;
        case 'right':
          if (viewportWidth - rect.right >= tooltipWidth + spacing) {
            style.left = `${rect.right + spacing}px`;
            style.top = `${Math.max(padding, Math.min(rect.top + rect.height / 2 - tooltipHeight / 2, viewportHeight - tooltipHeight - padding))}px`;
          } else {
            // Não cabe à direita, colocar à esquerda
            style.right = `${viewportWidth - rect.left + spacing}px`;
            style.top = `${Math.max(padding, Math.min(rect.top + rect.height / 2 - tooltipHeight / 2, viewportHeight - tooltipHeight - padding))}px`;
          }
          break;
        case 'center':
        default:
          style.top = '50%';
          style.left = '50%';
          style.transform = 'translate(-50%, -50%)';
          break;
      }

      return style;
    }
  };

  const updateTargetPosition = () => {
    if (currentStep >= steps.length) return;

    const step = steps[currentStep];
    const element = document.querySelector(step.target) as HTMLElement;

    if (element) {
      setTargetElement(element);
      const rect = element.getBoundingClientRect();
      setPosition({
        top: rect.top + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
        height: rect.height
      });

      // Calcular posição do tooltip
      const preferredPosition = step.position || 'auto';
      // Se for 'auto', calcular a melhor posição baseada no espaço disponível
      let calculatedPosition = preferredPosition;
      
      if (preferredPosition === 'auto') {
        const viewportHeight = window.innerHeight;
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;
        
        // Escolher a posição com mais espaço disponível
        if (spaceBelow >= spaceAbove && spaceBelow >= 200) {
          calculatedPosition = 'bottom';
        } else if (spaceAbove >= 200) {
          calculatedPosition = 'top';
        } else {
          // Se não há espaço suficiente, centralizar
          calculatedPosition = 'center';
        }
      }
      
      const newTooltipStyle = calculateTooltipPosition(rect, calculatedPosition);
      setTooltipStyle(newTooltipStyle);

      // Scroll suave para o elemento (apenas se não for body)
      if (step.target !== 'body') {
        setTimeout(() => {
          element.scrollIntoView({ 
            behavior: 'smooth', 
            block: isMobile ? 'center' : 'center',
            inline: 'center'
          });
        }, 100);
      }

      // Executar ação se houver
      if (step.action) {
        setTimeout(() => step.action?.(), 300);
      }
    } else if (step.target === 'body') {
      // Para body, centralizar tooltip
      setTooltipStyle({
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: isMobile ? 'calc(100vw - 32px)' : '400px',
        maxWidth: '90vw',
        zIndex: 10000
      });
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTour();
    }
  };

  const previousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const skipTour = () => {
    localStorage.setItem(`tour_${tourId}_completed`, 'true');
    setIsVisible(false);
    onSkip?.();
  };

  const completeTour = () => {
    localStorage.setItem(`tour_${tourId}_completed`, 'true');
    setIsVisible(false);
    onComplete?.();
  };

  if (!isVisible || steps.length === 0) return null;

  const step = steps[currentStep];
  const isDark = theme === 'dark';
  const cardBg = isDark ? 'bg-neutral-black-light' : 'bg-white';
  const textPrimary = isDark ? 'text-white' : 'text-neutral-black';
  const textSecondary = isDark ? 'text-gray-300' : 'text-gray-600';
  const borderColor = isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-300';

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Overlay */}
          <motion.div
            ref={overlayRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-[9998] touch-none"
            onClick={skipTour}
            style={{ WebkitTapHighlightColor: 'transparent' }}
          >
            {/* Highlight do elemento alvo */}
            {targetElement && step.target !== 'body' && (
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="absolute border-4 border-[var(--primary-orange)] rounded-xl pointer-events-none"
                style={{
                  top: `${position.top - 4}px`,
                  left: `${position.left - 4}px`,
                  width: `${position.width + 8}px`,
                  height: `${position.height + 8}px`,
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.7)',
                  zIndex: 9999,
                  borderRadius: '12px'
                }}
              />
            )}
          </motion.div>

          {/* Tooltip */}
          <motion.div
            ref={tooltipRef}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`${cardBg} border-2 border-[var(--primary-orange)] rounded-2xl shadow-2xl ${textPrimary} touch-auto`}
            style={{
              ...tooltipStyle,
              padding: isMobile ? '20px' : '24px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4 gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`${isMobile ? 'w-7 h-7' : 'w-8 h-8'} bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`} style={{ fontSize: isMobile ? '12px' : '14px' }}>
                    {currentStep + 1}
                  </div>
                  <h3 className={`${isMobile ? 'text-base' : 'text-lg'} font-bold ${textPrimary} leading-tight`}>
                    {step.title}
                  </h3>
                </div>
                <p className={`${isMobile ? 'text-xs' : 'text-sm'} ${textSecondary} leading-relaxed`}>
                  {step.description}
                </p>
              </div>
              <button
                onClick={skipTour}
                className={`p-1.5 ${isDark ? 'hover:bg-neutral-black active:bg-neutral-black/80' : 'hover:bg-gray-100 active:bg-gray-200'} rounded-lg transition-colors flex-shrink-0 touch-manipulation`}
                style={{ WebkitTapHighlightColor: 'transparent' }}
                aria-label="Fechar"
              >
                <X className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'} ${textSecondary}`} />
              </button>
            </div>

            {/* Progress */}
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className={textSecondary}>
                  Passo {currentStep + 1} de {steps.length}
                </span>
                <span className={textSecondary}>
                  {Math.round(((currentStep + 1) / steps.length) * 100)}%
                </span>
              </div>
              <div className={`${isMobile ? 'h-1.5' : 'h-2'} ${isDark ? 'bg-gray-700' : 'bg-gray-200'} rounded-full overflow-hidden`}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                  transition={{ duration: 0.3 }}
                  className="h-full bg-gradient-to-r from-[var(--primary-orange)] to-orange-600"
                />
              </div>
            </div>

            {/* Actions */}
            <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-3'}`}>
              <button
                onClick={skipTour}
                className={`${isMobile ? 'px-3 py-2 text-sm' : 'px-4 py-2'} ${isDark ? 'bg-gray-700 hover:bg-gray-600 active:bg-gray-500' : 'bg-gray-200 hover:bg-gray-300 active:bg-gray-400'} ${textPrimary} rounded-lg font-medium transition-colors touch-manipulation flex-1`}
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                Pular
              </button>

              <div className={`flex ${isMobile ? 'gap-2' : 'gap-2'}`}>
                {currentStep > 0 && (
                  <button
                    onClick={previousStep}
                    className={`${isMobile ? 'px-3 py-2 text-sm' : 'px-4 py-2'} ${isDark ? 'bg-gray-700 hover:bg-gray-600 active:bg-gray-500' : 'bg-gray-200 hover:bg-gray-300 active:bg-gray-400'} ${textPrimary} rounded-lg font-medium transition-colors flex items-center gap-1.5 touch-manipulation`}
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                  >
                    <ChevronLeft className={isMobile ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                    {!isMobile && 'Anterior'}
                  </button>
                )}
                <button
                  onClick={nextStep}
                  className={`${isMobile ? 'px-3 py-2 text-sm' : 'px-4 py-2'} bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 active:from-orange-700 active:to-orange-800 text-white rounded-lg font-medium transition-all flex items-center gap-1.5 touch-manipulation`}
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  {currentStep === steps.length - 1 ? (
                    <>
                      <CheckCircle className={isMobile ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                      {!isMobile && 'Concluir'}
                    </>
                  ) : (
                    <>
                      {!isMobile && 'Próximo'}
                      <ChevronRight className={isMobile ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/**
 * Hook para verificar se um tour foi completado
 */
export function useTourCompleted(tourId: string): boolean {
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const tourCompleted = localStorage.getItem(`tour_${tourId}_completed`);
    setCompleted(tourCompleted === 'true');
  }, [tourId]);

  return completed;
}

/**
 * Função para reiniciar um tour
 */
export function restartTour(tourId: string) {
  localStorage.removeItem(`tour_${tourId}_completed`);
  localStorage.removeItem(`tour_${tourId}_started`);
}



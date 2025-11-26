'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

interface CalendarProps {
  selectedDate?: Date;
  onDateSelect: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  availableDates?: Date[];
  theme?: 'dark' | 'light';
}

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export default function Calendar({
  selectedDate,
  onDateSelect,
  minDate,
  maxDate,
  availableDates = [],
  theme = 'dark'
}: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const isDark = theme === 'dark';
  const cardBg = isDark ? 'bg-neutral-black-light/50' : 'bg-white';
  const textPrimary = isDark ? 'text-white' : 'text-neutral-black';
  const textSecondary = isDark ? 'text-gray-300' : 'text-gray-600';
  const borderColor = isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-300';
  const hoverBg = isDark ? 'hover:bg-neutral-black' : 'hover:bg-gray-50';

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: (Date | null)[] = [];

    // Adicionar dias vazios do início
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Adicionar dias do mês
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const isDateAvailable = (date: Date | null): boolean => {
    if (!date) return false;

    // Verificar se está dentro do range permitido
    if (minDate && date < minDate) return false;
    if (maxDate && date > maxDate) return false;

    // Verificar se está na lista de datas disponíveis
    if (availableDates.length > 0) {
      return availableDates.some(availDate => 
        availDate.toDateString() === date.toDateString()
      );
    }

    // Se não há lista de disponíveis, permitir qualquer data futura
    return date >= new Date(new Date().setHours(0, 0, 0, 0));
  };

  const isDateSelected = (date: Date | null): boolean => {
    if (!date || !selectedDate) return false;
    return date.toDateString() === selectedDate.toDateString();
  };

  const isToday = (date: Date | null): boolean => {
    if (!date) return false;
    return date.toDateString() === new Date().toDateString();
  };

  const handleDateClick = (date: Date | null) => {
    if (date && isDateAvailable(date)) {
      onDateSelect(date);
    }
  };

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const days = getDaysInMonth(currentMonth);

  return (
    <div className={`${cardBg} border ${borderColor} rounded-2xl p-6`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={goToPreviousMonth}
          className={`p-2 ${hoverBg} rounded-lg transition-colors`}
        >
          <ChevronLeft className={`h-5 w-5 ${textPrimary}`} />
        </button>
        
        <div className="flex items-center gap-2">
          <CalendarIcon className={`h-5 w-5 ${textPrimary}`} />
          <h3 className={`text-lg font-bold ${textPrimary}`}>
            {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </h3>
        </div>

        <button
          onClick={goToNextMonth}
          className={`p-2 ${hoverBg} rounded-lg transition-colors`}
        >
          <ChevronRight className={`h-5 w-5 ${textPrimary}`} />
        </button>
      </div>

      {/* Days of week */}
      <div className="grid grid-cols-7 gap-2 mb-2">
        {DAYS.map(day => (
          <div
            key={day}
            className={`text-center text-sm font-semibold ${textSecondary} py-2`}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-2">
        {days.map((date, index) => {
          if (!date) {
            return <div key={`empty-${index}`} className="aspect-square" />;
          }

          const available = isDateAvailable(date);
          const selected = isDateSelected(date);
          const today = isToday(date);

          return (
            <button
              key={date.toISOString()}
              onClick={() => handleDateClick(date)}
              disabled={!available}
              className={`
                aspect-square rounded-lg transition-all
                ${available 
                  ? `cursor-pointer ${hoverBg}` 
                  : 'cursor-not-allowed opacity-30'
                }
                ${selected 
                  ? 'bg-[var(--primary-orange)] text-white font-bold' 
                  : today
                  ? `border-2 border-[var(--primary-orange)] ${textPrimary}`
                  : `${textPrimary}`
                }
                ${!selected && !today ? `${cardBg} border ${borderColor}` : ''}
              `}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}




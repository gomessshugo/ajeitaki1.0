'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import { 
  Calendar, Clock, Save, ArrowLeft, CheckCircle, XCircle,
  Sun, Moon
} from 'lucide-react';
import Link from 'next/link';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import { 
  getOrCreateAvailability, 
  updateAvailability,
  AvailabilitySlot 
} from '@/services/scheduling';

const DAYS_OF_WEEK = [
  { value: 0, label: 'Domingo', short: 'Dom' },
  { value: 1, label: 'Segunda-feira', short: 'Seg' },
  { value: 2, label: 'Terça-feira', short: 'Ter' },
  { value: 3, label: 'Quarta-feira', short: 'Qua' },
  { value: 4, label: 'Quinta-feira', short: 'Qui' },
  { value: 5, label: 'Sexta-feira', short: 'Sex' },
  { value: 6, label: 'Sábado', short: 'Sáb' },
];

export default function AvailabilitySettingsPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);

  useEffect(() => {
    if (!user) {
      router.push('/professional/login');
      return;
    }

    loadAvailability();
  }, [user]);

  const loadAvailability = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const availability = await getOrCreateAvailability(user.uid);
      setSlots(availability.slots);
    } catch (error) {
      console.error('❌ Erro ao carregar disponibilidade:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDay = (dayOfWeek: number) => {
    setSlots(prev => prev.map(slot => 
      slot.dayOfWeek === dayOfWeek 
        ? { ...slot, enabled: !slot.enabled }
        : slot
    ));
  };

  const handleTimeChange = (dayOfWeek: number, field: 'startTime' | 'endTime', value: string) => {
    setSlots(prev => prev.map(slot => 
      slot.dayOfWeek === dayOfWeek 
        ? { ...slot, [field]: value }
        : slot
    ));
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      setSaving(true);
      await updateAvailability(user.uid, slots);
      alert('✅ Disponibilidade atualizada com sucesso!');
    } catch (error: any) {
      console.error('❌ Erro ao salvar disponibilidade:', error);
      alert(error.message || 'Erro ao salvar disponibilidade. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const isDark = theme === 'dark';
  const bgMain = isDark ? 'bg-neutral-black' : 'bg-gray-50';
  const cardBg = isDark ? 'bg-neutral-black-light/50' : 'bg-white';
  const textPrimary = isDark ? 'text-white' : 'text-neutral-black';
  const textSecondary = isDark ? 'text-gray-300' : 'text-gray-600';
  const borderColor = isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-300';
  const hoverBg = isDark ? 'hover:bg-neutral-black' : 'hover:bg-gray-50';

  if (loading) {
    return (
      <div className={`min-h-screen ${bgMain} flex items-center justify-center`}>
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${bgMain}`}>
      {/* Header */}
      <div className={`${cardBg} border-b ${borderColor} sticky top-0 z-10`}>
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/professional/settings"
              className={`p-2 ${hoverBg} rounded-lg transition-colors`}
            >
              <ArrowLeft className={`h-5 w-5 ${textPrimary}`} />
            </Link>
            <div className="flex-1">
              <h1 className={`text-xl font-bold ${textPrimary}`}>Disponibilidade</h1>
              <p className={`text-sm ${textSecondary}`}>
                Defina seus horários de atendimento
              </p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Salvar
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className={`${cardBg} border ${borderColor} rounded-2xl p-6 mb-6`}>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
              <Calendar className="h-6 w-6 text-[var(--primary-orange)]" />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${textPrimary}`}>
                Horários de Atendimento
              </h2>
              <p className={`text-sm ${textSecondary}`}>
                Configure em quais dias e horários você está disponível
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {DAYS_OF_WEEK.map(day => {
              const slot = slots.find(s => s.dayOfWeek === day.value);
              if (!slot) return null;

              return (
                <div
                  key={day.value}
                  className={`${cardBg} border ${borderColor} rounded-xl p-4`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleDay(day.value)}
                        className={`w-12 h-6 rounded-full transition-colors flex items-center ${
                          slot.enabled
                            ? 'bg-[var(--primary-orange)] justify-end'
                            : 'bg-gray-600 justify-start'
                        }`}
                      >
                        <div className="w-5 h-5 bg-white rounded-full m-0.5"></div>
                      </button>
                      <span className={`font-semibold ${textPrimary}`}>
                        {day.label}
                      </span>
                      {slot.enabled ? (
                        <CheckCircle className="h-5 w-5 text-green-400" />
                      ) : (
                        <XCircle className="h-5 w-5 text-gray-500" />
                      )}
                    </div>
                  </div>

                  {slot.enabled && (
                    <div className="flex items-center gap-4 pl-16">
                      <div className="flex-1">
                        <label className={`block text-sm font-medium ${textSecondary} mb-2`}>
                          Horário Inicial
                        </label>
                        <div className="relative">
                          <Clock className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${textSecondary}`} />
                          <input
                            type="time"
                            value={slot.startTime}
                            onChange={(e) => handleTimeChange(day.value, 'startTime', e.target.value)}
                            className={`w-full pl-10 pr-4 py-2 rounded-lg border ${borderColor} ${cardBg} ${textPrimary} focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50`}
                          />
                        </div>
                      </div>
                      <div className="flex-1">
                        <label className={`block text-sm font-medium ${textSecondary} mb-2`}>
                          Horário Final
                        </label>
                        <div className="relative">
                          <Clock className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${textSecondary}`} />
                          <input
                            type="time"
                            value={slot.endTime}
                            onChange={(e) => handleTimeChange(day.value, 'endTime', e.target.value)}
                            className={`w-full pl-10 pr-4 py-2 rounded-lg border ${borderColor} ${cardBg} ${textPrimary} focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50`}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${cardBg} border ${borderColor} rounded-2xl p-6`}>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Sun className="h-5 w-5 text-blue-400" />
            </div>
            <div className="flex-1">
              <h3 className={`font-semibold ${textPrimary} mb-1`}>
                Dica
              </h3>
              <p className={`text-sm ${textSecondary}`}>
                Configure seus horários de acordo com sua disponibilidade real. 
                Clientes só poderão agendar serviços nos horários que você definir aqui.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ProfessionalBottomNav />
    </div>
  );
}


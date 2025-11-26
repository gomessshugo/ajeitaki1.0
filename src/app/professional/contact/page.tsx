'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award, LogOut, Sun, Moon, Mail, ArrowLeft, Send, MessageSquare, Phone, MapPin
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

export default function ContactPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    type: 'support' as 'support' | 'bug' | 'suggestion' | 'other'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!formData.subject.trim() || !formData.message.trim()) {
      alert('Por favor, preencha todos os campos');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'support_tickets'), {
        userId: user.uid,
        userType: 'professional',
        userName: user.displayName || 'Profissional',
        userEmail: user.email,
        subject: formData.subject,
        message: formData.message,
        type: formData.type,
        status: 'open',
        createdAt: serverTimestamp()
      });

      alert('✅ Mensagem enviada com sucesso! Entraremos em contato em breve.');
      setFormData({
        subject: '',
        message: '',
        type: 'support'
      });
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      alert('Erro ao enviar mensagem. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="layout-professional min-h-screen pb-24">
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/perfil" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Award className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-white">AjeitaKi Pro</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Profissional</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-white">AjeitaKi Pro</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="mb-6 sm:mb-8">
          <Link 
            href="/professional/perfil"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-[var(--primary-orange)] mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">Voltar para Perfil</span>
          </Link>
          
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--primary-orange)]/10 rounded-full -translate-y-12 translate-x-12"></div>
            
            <div className="relative z-10 flex items-center gap-3">
              <div className="p-2 sm:p-2.5 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0">
                <Mail className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--primary-orange)]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  Fale Conosco
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  Envie sua dúvida, sugestão ou problema
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 mb-6">
          <h2 className="text-base sm:text-lg font-bold text-white mb-4">Informações de Contato</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-gray-400 text-xs">Email</p>
                <p className="text-white text-sm sm:text-base">suporte@ajeitaki.com.br</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-gray-400 text-xs">Telefone</p>
                <p className="text-white text-sm sm:text-base">(11) 99999-9999</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-[var(--primary-orange)]" />
              <div>
                <p className="text-gray-400 text-xs">Horário de Atendimento</p>
                <p className="text-white text-sm sm:text-base">Segunda a Sexta, 9h às 18h</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Tipo de Contato
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
              >
                <option value="support">Suporte</option>
                <option value="bug">Reportar Bug</option>
                <option value="suggestion">Sugestão</option>
                <option value="other">Outro</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Assunto
              </label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({...formData, subject: e.target.value})}
                className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                placeholder="Digite o assunto..."
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Mensagem
              </label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({...formData, message: e.target.value})}
                rows={6}
                className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 resize-none"
                placeholder="Descreva sua dúvida, problema ou sugestão..."
                required
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-3 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Enviar Mensagem</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <ProfessionalBottomNav />
    </div>
  );
}



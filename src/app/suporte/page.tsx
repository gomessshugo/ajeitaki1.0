'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  HelpCircle, Mail, Phone, MessageCircle, Send, Zap,
  Settings, LogOut, Sun, Moon, AlertCircle, CheckCircle
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';

export default function SuportePage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    email: user?.email || ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simular envio
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      setFormData({ subject: '', message: '', email: user?.email || '' });
    }, 1500);
  };

  return (
    <div className="layout-client min-h-screen pb-24">
      {/* Header */}
      <header className={`border-b sticky top-0 z-40 shadow-lg ${
        theme === 'dark' 
          ? 'border-[var(--primary-orange)]/30 bg-neutral-black/95' 
          : 'border-[var(--primary-orange)]/30 bg-white/98'
      } backdrop-blur-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/cliente" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className={`text-lg sm:text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Cliente</p>
              </div>
              <div className="sm:hidden">
                <h1 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20' 
                    : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
                }`}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>

              <Link href="/settings" className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
              }`}>
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                  theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
                }`}
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className={`rounded-2xl p-6 sm:p-8 relative overflow-hidden border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-[var(--primary-orange)]/20'
          }`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                  <HelpCircle className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <h1 className={`text-2xl sm:text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  Central de Ajuda
                </h1>
              </div>
              <p className={`text-sm sm:text-base ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                Estamos aqui para ajudar você
              </p>
            </div>
          </div>
        </div>

        {/* Contact Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {[
            { icon: Mail, title: 'Email', info: 'suporte@ajeitaki.com', color: 'blue' },
            { icon: Phone, title: 'Telefone', info: '(11) 9999-9999', color: 'green' },
            { icon: MessageCircle, title: 'WhatsApp', info: 'Chat rápido', color: 'green' }
          ].map((contact, index) => {
            const Icon = contact.icon;
            return (
              <div
                key={index}
                className={`rounded-xl p-6 border text-center transition-all hover:shadow-lg ${
                  theme === 'dark'
                    ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60'
                    : 'bg-white border-gray-200 hover:border-[var(--primary-orange)]/40'
                }`}
              >
                <div className={`inline-flex p-3 rounded-xl mb-3 ${
                  contact.color === 'blue' ? 'bg-blue-500/20' : 'bg-green-500/20'
                }`}>
                  <Icon className={`h-6 w-6 ${
                    contact.color === 'blue' ? 'text-blue-500' : 'text-green-500'
                  }`} />
                </div>
                <h3 className={`font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  {contact.title}
                </h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  {contact.info}
                </p>
              </div>
            );
          })}
        </div>

        {/* Success Message */}
        {submitted && (
          <div className="mb-6 p-4 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
            <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
              Mensagem enviada com sucesso! Retornaremos em breve.
            </p>
          </div>
        )}

        {/* Contact Form */}
        <div className={`rounded-xl p-6 border ${
          theme === 'dark'
            ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
            : 'bg-white border-gray-200'
        }`}>
          <h2 className={`text-xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
            Envie sua Mensagem
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 transition-all ${
                  theme === 'dark'
                    ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                    : 'bg-white border-gray-300 text-neutral-black'
                }`}
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                Assunto
              </label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                required
                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 transition-all ${
                  theme === 'dark'
                    ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                    : 'bg-white border-gray-300 text-neutral-black'
                }`}
                placeholder="Como podemos ajudar?"
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                Mensagem
              </label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                required
                rows={5}
                className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 transition-all resize-none ${
                  theme === 'dark'
                    ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                    : 'bg-white border-gray-300 text-neutral-black'
                }`}
                placeholder="Descreva sua dúvida ou problema..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                  Enviando...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  Enviar Mensagem
                </>
              )}
            </button>
          </form>
        </div>

        {/* FAQ Section */}
        <div className={`mt-8 rounded-xl p-6 border ${
          theme === 'dark'
            ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
            : 'bg-white border-gray-200'
        }`}>
          <h2 className={`text-xl font-bold mb-4 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
            Perguntas Frequentes
          </h2>
          
          <div className="space-y-4">
            {[
              { q: 'Como solicitar um serviço?', a: 'Clique em "Solicitar Serviço" e preencha os detalhes do que precisa.' },
              { q: 'Como avaliar um profissional?', a: 'Após o serviço concluído, você receberá uma notificação para avaliar.' },
              { q: 'Como funciona o pagamento?', a: 'O pagamento é combinado diretamente com o profissional escolhido.' }
            ].map((faq, index) => (
              <div key={index} className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-neutral-black/50' : 'bg-gray-50'
              }`}>
                <h3 className={`font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  {faq.q}
                </h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}

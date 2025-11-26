'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award, LogOut, Sun, Moon, HelpCircle, ArrowLeft, ChevronDown, ChevronUp, Search
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

const faqs = [
  {
    category: 'Conta e Perfil',
    questions: [
      {
        q: 'Como atualizar meu perfil?',
        a: 'Acesse "Perfil" > "Dados Pessoais" e clique em "Editar". Você pode atualizar nome, telefone, profissão, experiência e descrição.'
      },
      {
        q: 'Como verificar minha conta?',
        a: 'Envie seus documentos (CPF, CNPJ, RG e Comprovante de Endereço) na seção "Documentos para Verificação". O admin revisará e aprovará sua verificação.'
      },
      {
        q: 'Como alterar minha senha?',
        a: 'Acesse "Perfil" > "Senha e Segurança" e preencha sua senha atual e a nova senha desejada.'
      }
    ]
  },
  {
    category: 'Trabalhos e Propostas',
    questions: [
      {
        q: 'Como recebo pedidos de serviços?',
        a: 'Os pedidos aparecem automaticamente no seu dashboard e na página "Trabalhos" quando correspondem às suas categorias e localização.'
      },
      {
        q: 'Como enviar uma proposta?',
        a: 'Clique em "Ver Detalhes" no pedido desejado e depois em "Enviar Proposta". Preencha o valor e descrição da sua proposta.'
      },
      {
        q: 'O que acontece quando minha proposta é aceita?',
        a: 'Você receberá uma notificação e poderá iniciar o chat com o cliente para combinar os detalhes do serviço.'
      }
    ]
  },
  {
    category: 'Pagamentos',
    questions: [
      {
        q: 'Como recebo pagamentos?',
        a: 'Após o cliente confirmar a conclusão do serviço e o admin aprovar, o valor ficará disponível na sua carteira para saque.'
      },
      {
        q: 'Quais são as taxas?',
        a: 'A plataforma cobra uma taxa sobre os pagamentos. Consulte a seção "Carteira" para mais detalhes sobre taxas e valores.'
      },
      {
        q: 'Como sacar meu dinheiro?',
        a: 'Acesse "Carteira" e clique em "Sacar". Você precisará cadastrar uma conta bancária para receber os valores.'
      }
    ]
  },
  {
    category: 'Chat e Comunicação',
    questions: [
      {
        q: 'Como iniciar uma conversa com um cliente?',
        a: 'Após sua proposta ser aceita, você pode iniciar o chat diretamente pela página "Trabalhos" ou "Chat".'
      },
      {
        q: 'Posso enviar fotos no chat?',
        a: 'Sim! Usuários com plano Premium podem enviar imagens e arquivos no chat. Considere fazer upgrade para ter acesso a essa funcionalidade.'
      }
    ]
  },
  {
    category: 'Categorias e Especialidades',
    questions: [
      {
        q: 'Como adicionar categorias?',
        a: 'Acesse "Perfil" > "Categorias" e selecione suas áreas de atuação. Você também pode adicionar categorias personalizadas.'
      },
      {
        q: 'Quantas categorias posso ter?',
        a: 'Não há limite de categorias. Selecione todas as áreas em que você atua para aparecer em mais buscas.'
      }
    ]
  },
  {
    category: 'Problemas Técnicos',
    questions: [
      {
        q: 'Não consigo fazer login',
        a: 'Verifique se está usando o email e senha corretos. Se esqueceu a senha, use a opção "Esqueci minha senha" na tela de login.'
      },
      {
        q: 'O app está lento',
        a: 'Tente limpar o cache do navegador ou atualizar a página. Se o problema persistir, entre em contato com o suporte.'
      }
    ]
  }
];

export default function HelpPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);

  const filteredFAQs = faqs.map(category => ({
    ...category,
    questions: category.questions.filter(q => 
      q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.a.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(category => category.questions.length > 0);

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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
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
                <HelpCircle className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--primary-orange)]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  Central de Ajuda
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  Encontre respostas para suas dúvidas
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar perguntas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
            />
          </div>
        </div>

        {/* FAQs */}
        <div className="space-y-4">
          {filteredFAQs.map((category, categoryIndex) => (
            <div key={categoryIndex} className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenCategory(openCategory === category.category ? null : category.category)}
                className="w-full flex items-center justify-between p-4 sm:p-5 hover:bg-neutral-black/30 transition-colors"
              >
                <h2 className="text-base sm:text-lg font-bold text-white">{category.category}</h2>
                {openCategory === category.category ? (
                  <ChevronUp className="h-5 w-5 text-[var(--primary-orange)]" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-400" />
                )}
              </button>

              {openCategory === category.category && (
                <div className="border-t border-[var(--primary-orange)]/30">
                  {category.questions.map((faq, questionIndex) => {
                    const questionId = `${categoryIndex}-${questionIndex}`;
                    return (
                      <div key={questionIndex} className="border-b border-neutral-black/50 last:border-b-0">
                        <button
                          onClick={() => setOpenQuestion(openQuestion === questionId ? null : questionId)}
                          className="w-full flex items-center justify-between p-4 hover:bg-neutral-black/20 transition-colors text-left"
                        >
                          <p className="text-sm sm:text-base font-medium text-white pr-4">{faq.q}</p>
                          {openQuestion === questionId ? (
                            <ChevronUp className="h-4 w-4 text-[var(--primary-orange)] flex-shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
                          )}
                        </button>
                        {openQuestion === questionId && (
                          <div className="p-4 pt-0 bg-neutral-black/20">
                            <p className="text-sm text-gray-300 leading-relaxed">{faq.a}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {filteredFAQs.length === 0 && (
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-8 text-center">
            <HelpCircle className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">Nenhum resultado encontrado</h3>
            <p className="text-gray-400">Tente buscar com outras palavras-chave</p>
          </div>
        )}
      </div>

      <ProfessionalBottomNav />
    </div>
  );
}



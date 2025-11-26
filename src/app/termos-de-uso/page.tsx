'use client';

import { useTheme } from '@/context/ThemeContext';
import Link from 'next/link';
import { ArrowLeft, FileText, Shield, AlertTriangle } from 'lucide-react';
import BottomNav from '@/components/BottomNav';

export default function TermosDeUsoPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen ${isDark ? 'bg-neutral-black' : 'bg-gray-50'} pb-24`}>
      {/* Header */}
      <header className={`${isDark ? 'bg-neutral-black-light/95 border-b border-[var(--primary-orange)]/30' : 'bg-white border-b border-gray-200'} backdrop-blur-sm sticky top-0 z-40 shadow-lg`}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 py-4">
            <Link 
              href="/"
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-neutral-black-light/50' : 'hover:bg-gray-100'}`}
            >
              <ArrowLeft className={`h-5 w-5 ${isDark ? 'text-white' : 'text-gray-900'}`} />
            </Link>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${isDark ? 'bg-[var(--primary-orange)]/20' : 'bg-orange-100'}`}>
                <FileText className={`h-5 w-5 ${isDark ? 'text-[var(--primary-orange)]' : 'text-orange-600'}`} />
              </div>
              <div>
                <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Termos de Uso
                </h1>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Última atualização: {new Date().toLocaleDateString('pt-BR')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className={`${isDark ? 'bg-neutral-black-light/50 border border-[var(--primary-orange)]/30' : 'bg-white border border-gray-200'} rounded-2xl p-6 sm:p-8 space-y-6`}>
          
          {/* Aviso Legal */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className={`h-6 w-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
              <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Aviso Legal
              </h2>
            </div>
            <div className={`space-y-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                A <strong className={isDark ? 'text-white' : 'text-gray-900'}>AjeitaKi</strong> atua exclusivamente como plataforma de intermediação entre clientes e profissionais autônomos. 
                Não há vínculo empregatício entre a AjeitaKi e os profissionais cadastrados.
              </p>
              <p>
                O serviço é de inteira responsabilidade do profissional contratado e do cliente que o contrata. 
                A AjeitaKi não se responsabiliza por danos, prejuízos, execução ou qualidade dos serviços prestados pelos profissionais.
              </p>
            </div>
          </section>

          {/* 1. Aceitação dos Termos */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              1. Aceitação dos Termos
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Ao acessar e utilizar a plataforma AjeitaKi, você concorda em cumprir e estar vinculado aos seguintes Termos de Uso. 
                Se você não concorda com qualquer parte destes termos, não deve utilizar nossos serviços.
              </p>
              <p>
                Estes termos se aplicam a todos os usuários da plataforma, incluindo clientes, profissionais e visitantes.
              </p>
            </div>
          </section>

          {/* 2. Descrição do Serviço */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              2. Descrição do Serviço
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                A AjeitaKi é uma plataforma digital que conecta clientes que necessitam de serviços diversos 
                com profissionais autônomos qualificados para prestar tais serviços.
              </p>
              <p>
                Nossa plataforma facilita a comunicação, negociação e pagamento entre clientes e profissionais, 
                mas não é parte do contrato de prestação de serviços estabelecido entre eles.
              </p>
            </div>
          </section>

          {/* 3. Responsabilidades */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              3. Responsabilidades
            </h2>
            <div className={`space-y-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <div>
                <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  3.1. Responsabilidades da AjeitaKi
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Fornecer uma plataforma segura e funcional para intermediação de serviços</li>
                  <li>Facilitar a comunicação entre clientes e profissionais</li>
                  <li>Processar pagamentos de forma segura através de gateway de pagamento externo</li>
                  <li>Manter a confidencialidade dos dados dos usuários conforme a Política de Privacidade</li>
                </ul>
              </div>
              <div>
                <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  3.2. Responsabilidades dos Clientes
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Fornecer informações verdadeiras e atualizadas</li>
                  <li>Pagar pelos serviços contratados conforme acordado</li>
                  <li>Avaliar o profissional após a conclusão do serviço</li>
                  <li>Confirmar a conclusão do serviço para liberar o pagamento</li>
                </ul>
              </div>
              <div>
                <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  3.3. Responsabilidades dos Profissionais
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Prestar serviços com qualidade e dentro do prazo acordado</li>
                  <li>Fornecer informações verdadeiras sobre qualificações e experiência</li>
                  <li>Manter documentos atualizados e válidos</li>
                  <li>Respeitar os prazos e valores acordados nas propostas</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 4. Taxas e Pagamentos */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              4. Taxas e Pagamentos
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                A AjeitaKi cobra taxas sobre as transações realizadas na plataforma:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Pagamento via Cartão de Crédito:</strong> Taxa de 5% (taxa do MercadoPago) + 2% (taxa da plataforma) = 7% total</li>
                <li><strong>Pagamento via PIX:</strong> Taxa de 0,99% (taxa do MercadoPago) + 2% (taxa da plataforma) = 2,99% total</li>
              </ul>
              <p>
                As taxas são calculadas sobre o valor total do serviço e são deduzidas automaticamente no momento do pagamento.
              </p>
              <p>
                O pagamento é retido em conta garantia (escrow) até a confirmação do cliente e aprovação do administrador, 
                garantindo segurança para ambas as partes.
              </p>
            </div>
          </section>

          {/* 5. Sistema de Escrow */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              5. Sistema de Conta Garantia (Escrow)
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Para garantir a segurança das transações, utilizamos um sistema de conta garantia (escrow):
              </p>
              <ol className="list-decimal list-inside space-y-2 ml-4">
                <li>Cliente aceita a proposta do profissional</li>
                <li>Valor é debitado da carteira do cliente e retido na plataforma</li>
                <li>Profissional inicia e conclui o serviço</li>
                <li>Cliente confirma a conclusão do serviço</li>
                <li>Administrador aprova a liberação do pagamento</li>
                <li>Valor é creditado na carteira do profissional</li>
              </ol>
              <p>
                Este sistema protege tanto o cliente quanto o profissional, garantindo que o pagamento só seja liberado 
                após a confirmação de que o serviço foi concluído conforme esperado.
              </p>
            </div>
          </section>

          {/* 6. Cancelamentos e Reembolsos */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              6. Cancelamentos e Reembolsos
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Cancelamentos podem ser solicitados antes do início do serviço. Após o início, 
                o cancelamento está sujeito à análise do administrador.
              </p>
              <p>
                Reembolsos serão processados conforme a política de reembolso da plataforma e podem estar sujeitos a taxas.
              </p>
            </div>
          </section>

          {/* 7. Disputas */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              7. Disputas
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Em caso de disputas entre cliente e profissional, a AjeitaKi atuará como mediadora. 
                A decisão final sobre disputas será tomada pelo administrador da plataforma.
              </p>
              <p>
                Ambas as partes devem fornecer evidências e informações necessárias para a resolução da disputa.
              </p>
            </div>
          </section>

          {/* 8. Limitação de Responsabilidade */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              8. Limitação de Responsabilidade
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                A AjeitaKi não se responsabiliza por:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Qualidade, segurança ou legalidade dos serviços prestados pelos profissionais</li>
                <li>Danos materiais ou pessoais decorrentes da prestação de serviços</li>
                <li>Descumprimento de prazos ou valores acordados entre cliente e profissional</li>
                <li>Problemas de comunicação ou falhas técnicas que possam ocorrer</li>
              </ul>
            </div>
          </section>

          {/* 9. Modificações dos Termos */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              9. Modificações dos Termos
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                A AjeitaKi se reserva o direito de modificar estes Termos de Uso a qualquer momento. 
                As alterações entrarão em vigor imediatamente após a publicação na plataforma.
              </p>
              <p>
                É responsabilidade do usuário revisar periodicamente estes termos. 
                O uso continuado da plataforma após alterações constitui aceitação dos novos termos.
              </p>
            </div>
          </section>

          {/* 10. Contato */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              10. Contato
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Para questões relacionadas a estes Termos de Uso, entre em contato conosco através:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Email: suporte@ajeitaki.com.br</li>
                <li>Página de Suporte: <Link href="/suporte" className={`underline ${isDark ? 'text-[var(--primary-orange)]' : 'text-orange-600'}`}>/suporte</Link></li>
              </ul>
            </div>
          </section>

          {/* Footer */}
          <div className={`pt-6 border-t ${isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-200'} mt-8`}>
            <p className={`text-sm text-center ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Ao utilizar a plataforma AjeitaKi, você concorda com estes Termos de Uso.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}



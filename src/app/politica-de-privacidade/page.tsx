'use client';

import { useTheme } from '@/context/ThemeContext';
import Link from 'next/link';
import { ArrowLeft, Shield, Lock, Eye, Database, UserCheck } from 'lucide-react';
import BottomNav from '@/components/BottomNav';

export default function PoliticaDePrivacidadePage() {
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
                <Shield className={`h-5 w-5 ${isDark ? 'text-[var(--primary-orange)]' : 'text-orange-600'}`} />
              </div>
              <div>
                <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Política de Privacidade
                </h1>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Conforme a Lei Geral de Proteção de Dados (LGPD) - Última atualização: {new Date().toLocaleDateString('pt-BR')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className={`${isDark ? 'bg-neutral-black-light/50 border border-[var(--primary-orange)]/30' : 'bg-white border border-gray-200'} rounded-2xl p-6 sm:p-8 space-y-6`}>
          
          {/* Introdução */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <Lock className={`h-6 w-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
              <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Introdução
              </h2>
            </div>
            <div className={`space-y-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                A <strong className={isDark ? 'text-white' : 'text-gray-900'}>AjeitaKi</strong> está comprometida com a proteção da privacidade e dos dados pessoais de seus usuários, 
                em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018).
              </p>
              <p>
                Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e protegemos suas informações pessoais 
                quando você utiliza nossa plataforma.
              </p>
            </div>
          </section>

          {/* 1. Dados Coletados */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              1. Dados Coletados
            </h2>
            <div className={`space-y-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <div>
                <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  1.1. Dados Pessoais
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Nome completo</li>
                  <li>Email</li>
                  <li>Telefone</li>
                  <li>CPF ou CNPJ (para profissionais)</li>
                  <li>Endereço e localização</li>
                  <li>Foto de perfil (opcional)</li>
                </ul>
              </div>
              <div>
                <h3 className={`font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  1.2. Dados de Uso
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Histórico de serviços solicitados ou prestados</li>
                  <li>Mensagens trocadas na plataforma</li>
                  <li>Avaliações e comentários</li>
                  <li>Dados de pagamento e transações</li>
                  <li>Informações de dispositivo e navegador</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 2. Finalidade do Uso */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              2. Finalidade do Uso dos Dados
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>Utilizamos seus dados pessoais para:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Fornecer e melhorar nossos serviços</li>
                <li>Facilitar a comunicação entre clientes e profissionais</li>
                <li>Processar pagamentos e transações</li>
                <li>Enviar notificações sobre serviços e atualizações</li>
                <li>Cumprir obrigações legais e regulatórias</li>
                <li>Prevenir fraudes e garantir a segurança da plataforma</li>
                <li>Realizar análises e melhorias na experiência do usuário</li>
              </ul>
            </div>
          </section>

          {/* 3. Compartilhamento de Dados */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              3. Compartilhamento de Dados
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Compartilhamos seus dados apenas nas seguintes situações:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Com outros usuários:</strong> Informações básicas (nome, foto, avaliações) são compartilhadas para facilitar a intermediação de serviços</li>
                <li><strong>Com provedores de serviços:</strong> Utilizamos serviços de terceiros (Firebase, MercadoPago) que processam dados em nosso nome</li>
                <li><strong>Por exigência legal:</strong> Quando necessário para cumprir leis, regulamentos ou processos legais</li>
                <li><strong>Com seu consentimento:</strong> Em outras situações, apenas com seu consentimento explícito</li>
              </ul>
            </div>
          </section>

          {/* 4. Segurança dos Dados */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              4. Segurança dos Dados
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Implementamos medidas técnicas e organizacionais para proteger seus dados pessoais:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Criptografia de dados em trânsito e em repouso</li>
                <li>Autenticação segura e controle de acesso</li>
                <li>Monitoramento contínuo de segurança</li>
                <li>Backups regulares dos dados</li>
                <li>Conformidade com padrões de segurança da indústria</li>
              </ul>
            </div>
          </section>

          {/* 5. Retenção de Dados */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              5. Retenção de Dados
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Mantemos seus dados pessoais apenas pelo tempo necessário para cumprir as finalidades descritas nesta política, 
                ou conforme exigido por lei.
              </p>
              <p>
                Dados de transações financeiras são mantidos por pelo menos 5 anos, conforme exigência legal.
              </p>
            </div>
          </section>

          {/* 6. Seus Direitos (LGPD) */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              6. Seus Direitos sob a LGPD
            </h2>
            <div className={`space-y-4 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>Você tem os seguintes direitos em relação aos seus dados pessoais:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Confirmação e acesso:</strong> Saber se tratamos seus dados e acessá-los</li>
                <li><strong>Correção:</strong> Solicitar correção de dados incompletos ou desatualizados</li>
                <li><strong>Anonimização, bloqueio ou eliminação:</strong> Solicitar a remoção de dados desnecessários</li>
                <li><strong>Portabilidade:</strong> Solicitar a transferência de seus dados para outro fornecedor</li>
                <li><strong>Eliminação:</strong> Solicitar a exclusão de dados tratados com seu consentimento</li>
                <li><strong>Revogação do consentimento:</strong> Retirar seu consentimento a qualquer momento</li>
                <li><strong>Informação sobre compartilhamento:</strong> Saber com quem compartilhamos seus dados</li>
              </ul>
              <p>
                Para exercer seus direitos, entre em contato conosco através do email: <strong className={isDark ? 'text-white' : 'text-gray-900'}>privacidade@ajeitaki.com.br</strong>
              </p>
            </div>
          </section>

          {/* 7. Cookies e Tecnologias Similares */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              7. Cookies e Tecnologias Similares
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Utilizamos cookies e tecnologias similares para melhorar sua experiência na plataforma, 
                analisar o uso e personalizar conteúdo.
              </p>
              <p>
                Você pode gerenciar suas preferências de cookies através das configurações do seu navegador.
              </p>
            </div>
          </section>

          {/* 8. Menores de Idade */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              8. Menores de Idade
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Nossos serviços são destinados a pessoas maiores de 18 anos. 
                Não coletamos intencionalmente dados pessoais de menores de idade.
              </p>
              <p>
                Se tomarmos conhecimento de que coletamos dados de um menor sem o consentimento dos pais ou responsáveis, 
                tomaremos medidas para excluir essas informações.
              </p>
            </div>
          </section>

          {/* 9. Alterações na Política */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              9. Alterações nesta Política
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Podemos atualizar esta Política de Privacidade periodicamente. 
                Notificaremos sobre alterações significativas através da plataforma ou por email.
              </p>
              <p>
                Recomendamos que você revise esta política regularmente para se manter informado sobre como protegemos seus dados.
              </p>
            </div>
          </section>

          {/* 10. Contato */}
          <section>
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              10. Contato e Encarregado de Dados (DPO)
            </h2>
            <div className={`space-y-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <p>
                Para questões relacionadas à proteção de dados pessoais, entre em contato:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Email:</strong> privacidade@ajeitaki.com.br</li>
                <li><strong>Suporte:</strong> <Link href="/suporte" className={`underline ${isDark ? 'text-[var(--primary-orange)]' : 'text-orange-600'}`}>/suporte</Link></li>
              </ul>
            </div>
          </section>

          {/* Footer */}
          <div className={`pt-6 border-t ${isDark ? 'border-[var(--primary-orange)]/30' : 'border-gray-200'} mt-8`}>
            <p className={`text-sm text-center ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Esta Política de Privacidade está em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018).
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}



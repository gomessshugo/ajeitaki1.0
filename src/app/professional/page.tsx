"use client";

import Link from 'next/link';
import { ArrowRight, Briefcase, Calendar, CheckCircle, MessageSquare, Star, Target, Trophy, Wallet, Wrench } from 'lucide-react';

export default function ProfessionalLandingPage() {
  const stats = [
    { number: '3.2k+', label: 'Trabalhos diários', icon: Briefcase },
    { number: 'R$ 4.500+', label: 'Ganhos mensais médios', icon: Wallet },
    { number: '4.8', label: 'Avaliação média', icon: Star },
    { number: '15min', label: 'Tempo médio para 1º job', icon: Target }
  ];

  const benefits = [
    { title: 'Agenda Inteligente', desc: 'Organize sua rotina e evite conflitos com a agenda integrada.', icon: Calendar },
    { title: 'Mensagens em Tempo Real', desc: 'Converse com clientes, negocie e feche serviços rapidamente.', icon: MessageSquare },
    { title: 'Pagamentos Seguros', desc: 'Receba com segurança e acompanhe seu saldo na carteira.', icon: Wallet },
    { title: 'Destaque e Reputação', desc: 'Ganhe visibilidade com avaliações e selos de qualidade.', icon: Trophy },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white layout-professional">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-black/40 backdrop-blur border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
              <Wrench className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-xs text-white/90 leading-none">AjeitaKi</p>
              <h1 className="text-lg font-bold leading-none">Profissionais</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden sm:block px-4 py-2 rounded-lg text-sm text-white/80 hover:text-white hover:bg-white/10 transition"
            >
              Voltar ao Início
            </Link>
            <Link
              href="/professional/login"
              className="px-4 py-2 rounded-lg text-sm text-white/90 hover:text-white hover:bg-white/10 transition"
            >
              Entrar
            </Link>
            <Link
              href="/auth/register?type=professional"
              className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] rounded-lg font-semibold shadow-md transition"
            >
              Começar como Profissional
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-[32rem] h-[32rem] bg-[var(--primary-orange)]/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-[36rem] h-[36rem] bg-orange-500/10 rounded-full blur-3xl" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-7">
            <div className="inline-flex items-center px-4 py-2 rounded-full border border-white/10 bg-white/5 text-[var(--primary-orange)] text-sm font-semibold">
              Para Profissionais 🚀
            </div>
            <h2 className="text-4xl md:text-6xl font-extrabold leading-tight">
              Mais clientes. Mais ganhos. Menos burocracia.
            </h2>
            <p className="text-white/90 text-lg leading-relaxed">
              Receba oportunidades em tempo real, converse com clientes e gerencie sua agenda e pagamentos em um só lugar.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/auth/register?type=professional"
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] font-bold shadow-lg transition"
              >
                Criar conta de Profissional
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                href="/professional/login"
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-white/15 hover:bg-white/10 text-white/90 hover:text-white transition"
              >
                Já sou Profissional
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {stats.map((s) => (
              <div key={s.label} className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 transition">
                <div className="w-10 h-10 rounded-xl bg-[var(--primary-orange)]/20 flex items-center justify-center mb-3">
                  <s.icon className="h-5 w-5 text-[var(--primary-orange)]" />
                </div>
                <div className="text-3xl font-extrabold">{s.number}</div>
                <div className="text-sm text-white/90">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16 lg:py-20 bg-white/5 border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h3 className="text-3xl md:text-4xl font-bold mb-10">Tudo que você precisa para crescer</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((b) => (
              <div key={b.title} className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition">
                <div className="w-12 h-12 rounded-xl bg-[var(--primary-orange)]/20 flex items-center justify-center mb-4">
                  <b.icon className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <h4 className="font-semibold mb-1">{b.title}</h4>
                <p className="text-sm text-white/90">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h3 className="text-3xl md:text-4xl font-bold mb-10">Como funciona</h3>
          <div className="grid md:grid-cols-3 gap-6">
            {["Crie sua conta de profissional", "Complete seu perfil", "Comece a receber trabalhos"].map((t, i) => (
              <div key={t} className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-8 h-8 rounded-lg bg-[var(--primary-orange)]/20 text-[var(--primary-orange)] font-bold flex items-center justify-center">{i+1}</span>
                  <span className="font-semibold">{t}</span>
                </div>
                <p className="text-sm text-white/90">
                  {i === 0 && 'Leva menos de 2 minutos e é gratuito.'}
                  {i === 1 && 'Adicione suas especialidades, foto e área de atuação.'}
                  {i === 2 && 'Receba pedidos próximos e aceite os que preferir.'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA - Parceiros Profissionais com Degradê Laranja/Branco PERMANENTE */}
      <section className="py-16 lg:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="p-10 rounded-3xl bg-gradient-to-br from-[var(--primary-orange)] via-orange-400 to-white border-2 border-orange-300 shadow-2xl">
            <h3 className="text-3xl md:text-4xl font-extrabold mb-4 text-gray-900">Pronto para começar como profissional?</h3>
            <p className="text-gray-800 text-lg font-medium mb-8">Cadastre-se gratuitamente e tenha acesso a centenas de oportunidades por dia.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register?type=professional" className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-gray-900 text-white font-bold hover:bg-black shadow-lg transition">
                Criar conta de Profissional
                <CheckCircle className="ml-2 h-5 w-5" />
              </Link>
              <Link href="/professional/login" className="inline-flex items-center justify-center px-8 py-4 rounded-xl border-2 border-gray-900 bg-white text-gray-900 font-semibold hover:bg-gray-100 shadow-md transition">
                Entrar
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-white/10 bg-black/40 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid md:grid-cols-4 gap-10">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <Wrench className="h-7 w-7 text-white" />
                </div>
                <span className="text-2xl font-bold text-white">AjeitaKi <span className="text-primary-orange">Profissionais</span></span>
              </div>
              <p className="text-white/90 max-w-lg">
                A plataforma que conecta você a clientes reais, com ferramentas para organizar seu trabalho e aumentar sua renda.
              </p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Recursos</h4>
              <ul className="space-y-2 text-white/90 text-sm">
                <li><a href="#" className="hover:text-white transition">Agenda</a></li>
                <li><a href="#" className="hover:text-white transition">Mensagens</a></li>
                <li><a href="#" className="hover:text-white transition">Carteira</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Suporte</h4>
              <ul className="space-y-2 text-white/90 text-sm">
                <li><Link href="/suporte" className="hover:text-white transition">Central de Ajuda</Link></li>
                <li><Link href="/termos-de-uso" className="hover:text-white transition">Termos de Uso</Link></li>
                <li><Link href="/politica-de-privacidade" className="hover:text-white transition">Política de Privacidade</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 mt-10 pt-6 flex flex-col md:flex-row justify-between items-center">
            <p className="text-white/80 text-sm">© 2024 AjeitaKi. Todos os direitos reservados.</p>
            <div className="text-white/80 text-sm mt-4 md:mt-0">Feito com ❤️ no Brasil</div>
          </div>
        </div>
      </footer>
    </div>
  );
}


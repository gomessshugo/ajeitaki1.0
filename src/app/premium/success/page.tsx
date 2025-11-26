'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, ArrowLeft, Crown, Star } from 'lucide-react';
import { PLAN_PRICES } from '@/services/subscriptions';

export default function PremiumSuccessPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan = searchParams.get('plan') as 'premium' | 'pro' | null;
  const cycle = searchParams.get('cycle') as 'monthly' | 'annual' | null;

  useEffect(() => {
    if (!user) {
      router.push('/auth/login');
      return;
    }

    if (!plan || !cycle) {
      router.push('/premium');
      return;
    }
  }, [user, plan, cycle, router]);

  if (!plan || !cycle) {
    return null;
  }

  const price = plan === 'premium' 
    ? PLAN_PRICES.premium[cycle]
    : PLAN_PRICES.pro[cycle];

  const planName = plan === 'premium' ? 'Premium' : 'Pro';
  const planIcon = plan === 'premium' ? Star : Crown;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-gray-800/50 border border-gray-700 rounded-2xl p-8 text-center">
        <div className="mb-6">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-12 w-12 text-green-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Assinatura Confirmada!</h1>
          <p className="text-gray-400">
            Sua assinatura {planName} foi ativada com sucesso
          </p>
        </div>

        <div className="bg-gray-900/50 border border-gray-700 rounded-xl p-6 mb-6">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
              {planIcon === Star ? (
                <Star className="h-8 w-8 text-[var(--primary-orange)]" />
              ) : (
                <Crown className="h-8 w-8 text-[var(--primary-orange)]" />
              )}
            </div>
            <div className="text-left">
              <h2 className="text-xl font-bold text-white">{planName}</h2>
              <p className="text-sm text-gray-400">
                {cycle === 'monthly' ? 'Mensal' : 'Anual'}
              </p>
            </div>
          </div>
          
          <div className="pt-4 border-t border-gray-700">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-400">Valor pago</span>
              <span className="text-2xl font-bold text-[var(--primary-orange)]">
                R$ {price.toFixed(2).replace('.', ',')}
              </span>
            </div>
            {cycle === 'annual' && (
              <p className="text-sm text-green-400 mt-2">
                ✓ Você economiza R$ {(
                  (plan === 'premium'
                    ? PLAN_PRICES.premium.monthly * 12 
                    : PLAN_PRICES.pro.monthly * 12) - price
                ).toFixed(2).replace('.', ',')} por ano
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <Link
            href={user?.email?.includes('prof') ? '/professional/dashboard' : '/cliente'}
            className="block w-full px-6 py-4 bg-[var(--primary-orange)] hover:bg-orange-600 text-white font-bold rounded-xl transition-all"
          >
            Ir para o Dashboard
          </Link>
          
          <Link
            href="/premium"
            className="block w-full px-6 py-4 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar aos Planos
          </Link>
        </div>
      </div>
    </div>
  );
}




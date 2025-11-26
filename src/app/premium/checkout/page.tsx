'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, Check, CreditCard, Smartphone } from 'lucide-react';
import { PLAN_PRICES, createSubscription } from '@/services/subscriptions';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function PremiumCheckoutPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan = searchParams.get('plan') as 'premium' | 'pro' | null;
  const cycle = searchParams.get('cycle') as 'monthly' | 'annual' | null;

  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'credit_card' | 'pix'>('credit_card');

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

  const price = plan === 'premium' 
    ? PLAN_PRICES.premium[cycle || 'monthly']
    : PLAN_PRICES.pro[cycle || 'monthly'];

  const handleCheckout = async () => {
    if (!user || !plan || !cycle) return;

    setLoading(true);
    try {
      // Determinar tipo de usuário
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      let userData = null;
      let userType: 'client' | 'professional' = 'client';
      
      if (userDoc.exists()) {
        userData = userDoc.data();
        userType = userData?.type === 'professional' ? 'professional' : 'client';
      } else {
        // Tentar buscar na coleção de profissionais
        const profDoc = await getDoc(doc(db, 'professionals', user.uid));
        if (profDoc.exists()) {
          userData = profDoc.data();
          userType = 'professional';
        }
      }
      
      // Criar assinatura no Firestore
      // NOTA: Em produção, você deve integrar com MercadoPago Assinaturas primeiro
      // e só criar no Firestore após confirmação do pagamento
      
      await createSubscription({
        userId: user.uid,
        userType: userType,
        plan,
        billingCycle: cycle,
        paymentMethod
      });
      
      // Redirecionar para página de sucesso
      router.push(`/premium/success?plan=${plan}&cycle=${cycle}`);
    } catch (error: any) {
      console.error('Erro no checkout:', error);
      alert('Erro ao processar pagamento: ' + (error.message || 'Erro desconhecido'));
    } finally {
      setLoading(false);
    }
  };

  if (!plan || !cycle) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <Link href="/premium" className="inline-flex items-center text-gray-400 hover:text-white mb-6">
          <ArrowLeft className="h-5 w-5 mr-2" />
          Voltar
        </Link>

        <h1 className="text-3xl font-bold text-white mb-2">Finalizar Assinatura</h1>
        <p className="text-gray-400 mb-8">Confirme seus dados e escolha a forma de pagamento</p>

        {/* Resumo do Plano */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4">Resumo do Plano</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-400">Plano</span>
              <span className="text-white font-semibold capitalize">{plan}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Período</span>
              <span className="text-white font-semibold capitalize">
                {cycle === 'monthly' ? 'Mensal' : 'Anual'}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-gray-700">
              <span className="text-xl font-bold text-white">Total</span>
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

        {/* Método de Pagamento */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4">Método de Pagamento</h2>
          <div className="space-y-3">
            <button
              onClick={() => setPaymentMethod('credit_card')}
              className={`w-full p-4 rounded-xl border-2 transition-all flex items-center gap-4 ${
                paymentMethod === 'credit_card'
                  ? 'border-[var(--primary-orange)] bg-orange-500/10'
                  : 'border-gray-700 bg-gray-900/50 hover:border-gray-600'
              }`}
            >
              <CreditCard className={`h-6 w-6 ${paymentMethod === 'credit_card' ? 'text-[var(--primary-orange)]' : 'text-gray-400'}`} />
              <div className="flex-1 text-left">
                <div className="font-semibold text-white">Cartão de Crédito</div>
                <div className="text-sm text-gray-400">Parcelamento em até 12x</div>
              </div>
              {paymentMethod === 'credit_card' && (
                <Check className="h-5 w-5 text-[var(--primary-orange)]" />
              )}
            </button>

            <button
              onClick={() => setPaymentMethod('pix')}
              className={`w-full p-4 rounded-xl border-2 transition-all flex items-center gap-4 ${
                paymentMethod === 'pix'
                  ? 'border-[var(--primary-orange)] bg-orange-500/10'
                  : 'border-gray-700 bg-gray-900/50 hover:border-gray-600'
              }`}
            >
              <Smartphone className={`h-6 w-6 ${paymentMethod === 'pix' ? 'text-[var(--primary-orange)]' : 'text-gray-400'}`} />
              <div className="flex-1 text-left">
                <div className="font-semibold text-white">PIX</div>
                <div className="text-sm text-gray-400">Aprovação instantânea</div>
              </div>
              {paymentMethod === 'pix' && (
                <Check className="h-5 w-5 text-[var(--primary-orange)]" />
              )}
            </button>
          </div>
        </div>

        {/* Botão de Finalizar */}
        <button
          onClick={handleCheckout}
          disabled={loading}
          className="w-full px-6 py-4 bg-[var(--primary-orange)] hover:bg-orange-600 text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Processando...
            </>
          ) : (
            <>
              Finalizar Assinatura
              <ArrowLeft className="h-5 w-5 rotate-180" />
            </>
          )}
        </button>

        <p className="text-center text-sm text-gray-500 mt-4">
          Ao continuar, você concorda com nossos{' '}
          <Link href="/terms" className="text-[var(--primary-orange)] hover:underline">
            Termos de Uso
          </Link>
          {' '}e{' '}
          <Link href="/privacy" className="text-[var(--primary-orange)] hover:underline">
            Política de Privacidade
          </Link>
        </p>
      </div>
    </div>
  );
}


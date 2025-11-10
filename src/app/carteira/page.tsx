'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, onSnapshot, addDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Wallet, TrendingUp, TrendingDown, Zap, Settings, LogOut, Sun, Moon,
  Plus, ArrowUpRight, ArrowDownRight, DollarSign, CreditCard, Eye, EyeOff,
  Calendar, CheckCircle, Clock, XCircle, X, Copy, Check
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { motion } from 'framer-motion';
import { walletService } from '@/services/wallet';
import { createPaymentIntent, checkPaymentStatus, confirmPayment, PaymentIntent } from '@/services/paymentGateway';
import { QRCodeSVG } from 'qrcode.react';

interface Transaction {
  id: string;
  type: 'entrada' | 'saida';
  amount: number;
  description: string;
  status: 'concluida' | 'pendente' | 'cancelada';
  date: Date;
  category: string;
}

export default function CarteiraPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [balance, setBalance] = useState(0);
  const [showBalance, setShowBalance] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'todas' | 'entrada' | 'saida'>('todas');
  const [showAddFundsModal, setShowAddFundsModal] = useState(false);
  const [addFundsAmount, setAddFundsAmount] = useState('');
  const [addFundsMethod, setAddFundsMethod] = useState<'pix' | 'cartao'>('pix');
  const [addingFunds, setAddingFunds] = useState(false);
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntent | null>(null);
  const [showPaymentQR, setShowPaymentQR] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [copiedPixCode, setCopiedPixCode] = useState(false);

  useEffect(() => {
    if (user) {
      loadWalletData();
      loadTransactions();
    }
  }, [user]);

  // 🔥 VERIFICAR PARÂMETROS DE RETORNO DO CHECKOUT (MercadoPago)
  useEffect(() => {
    if (typeof window === 'undefined' || !user) return;

    const searchParams = new URLSearchParams(window.location.search);
    const paymentStatus = searchParams.get('payment');

    if (paymentStatus) {
      // Remover parâmetros da URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);

      const handlePaymentReturn = async () => {
        try {
          // Buscar payment intent mais recente do usuário
          const { collection, query, where, orderBy, limit, getDocs } = await import('firebase/firestore');
          
          // Tentar buscar com orderBy primeiro
          let paymentIntentsQuery;
          try {
            paymentIntentsQuery = query(
              collection(db, 'payment_intents'),
              where('userId', '==', user.uid),
              orderBy('createdAt', 'desc'),
              limit(1)
            );
          } catch (error) {
            // Se falhar (índice não existe), buscar sem orderBy e ordenar no cliente
            console.warn('⚠️ Índice composto não encontrado, buscando sem orderBy');
            paymentIntentsQuery = query(
              collection(db, 'payment_intents'),
              where('userId', '==', user.uid),
              limit(10) // Buscar mais para ordenar no cliente
            );
          }
          
          const snapshot = await getDocs(paymentIntentsQuery);
          
          if (!snapshot.empty) {
            // Se não usou orderBy, ordenar no cliente
            let latestIntent = snapshot.docs[0];
            if (snapshot.docs.length > 1) {
              latestIntent = snapshot.docs.sort((a, b) => {
                const aTime = a.data().createdAt?.toMillis?.() || 0;
                const bTime = b.data().createdAt?.toMillis?.() || 0;
                return bTime - aTime;
              })[0];
            }
            
            if (paymentStatus === 'success') {
              // Verificar status do pagamento
              startPaymentStatusCheck(latestIntent.id, 'mercadopago');
              alert('✅ Pagamento realizado com sucesso! Aguardando confirmação...');
            } else if (paymentStatus === 'failure') {
              alert('❌ Pagamento não foi concluído. Tente novamente.');
            } else if (paymentStatus === 'pending') {
              alert('⏳ Pagamento está sendo processado. Aguarde a confirmação.');
              startPaymentStatusCheck(latestIntent.id, 'mercadopago');
            }
          } else {
            // Se não encontrar payment intent, apenas atualizar carteira
            if (paymentStatus === 'success') {
              await loadWalletData();
              alert('✅ Pagamento realizado com sucesso!');
            } else if (paymentStatus === 'failure') {
              alert('❌ Pagamento não foi concluído. Tente novamente.');
            }
          }
        } catch (error: any) {
          console.error('❌ Erro ao verificar retorno do pagamento:', error);
          // Se o erro for de índice, apenas atualizar carteira
          if (error.code === 'failed-precondition' || error.message?.includes('index')) {
            console.warn('⚠️ Índice composto necessário. Atualizando carteira...');
            if (paymentStatus === 'success') {
              await loadWalletData();
              alert('✅ Pagamento realizado! Verificando confirmação...');
            }
          } else if (paymentStatus === 'success') {
            await loadWalletData();
            alert('✅ Pagamento realizado! Verificando confirmação...');
          }
        }
      };

      handlePaymentReturn();
    }
  }, [user]);

  // 🔥 FUNÇÃO PARA VERIFICAR STATUS DO PAGAMENTO PERIODICAMENTE
  const startPaymentStatusCheck = async (paymentIntentId: string, gateway: 'stripe' | 'mercadopago' | 'internal') => {
    setCheckingPayment(true);
    
    let checkCount = 0;
    const maxChecks = 100; // Verificar por até 5 minutos (100 * 3s = 300s)
    
    const checkInterval = setInterval(async () => {
      try {
        checkCount++;
        console.log(`🔍 Verificando status do pagamento (tentativa ${checkCount}/${maxChecks})...`);
        
        const status = await checkPaymentStatus(paymentIntentId, gateway);
        
        console.log('📊 Status retornado:', {
          paymentIntentId,
          status: status.status,
          amount: status.amount,
        });
        
        if (status.status === 'succeeded') {
          clearInterval(checkInterval);
          setCheckingPayment(false);
          
          console.log('✅ Pagamento confirmado! Creditando na carteira...');
          
          // 🔥 CREDITAR DIRETAMENTE NO CLIENTE (não usar API route)
          try {
            if (!user) {
              throw new Error('Usuário não autenticado');
            }

            // Buscar payment intent para verificar se já foi creditado
            const { doc, getDoc, updateDoc, serverTimestamp } = await import('firebase/firestore');
            const paymentIntentDoc = await getDoc(doc(db, 'payment_intents', paymentIntentId));
            
            if (!paymentIntentDoc.exists()) {
              throw new Error('Payment intent não encontrado');
            }
            
            const paymentIntentData = paymentIntentDoc.data();
            
            // Verificar se já foi creditado
            const jaFoiCreditado = paymentIntentData.confirmedAt != null;
            
            if (!jaFoiCreditado) {
              // Buscar valor base do metadata
              const valorBase = paymentIntentData.metadata?.valorBase || paymentIntentData.amount;
              const taxaPercentual = paymentIntentData.metadata?.taxaPercentual || 0;
              
              console.log('💰 Creditando fundos diretamente no cliente:', {
                userId: user.uid,
                valorBase,
                paymentIntentId,
              });
              
              // 🔥 CREDITAR DIRETAMENTE NO CLIENTE
              // Garantir que a carteira existe antes de creditar
              const walletDoc = await getDoc(doc(db, 'wallets', user.uid));
              if (!walletDoc.exists()) {
                console.log('📝 Carteira não existe, criando...');
                await setDoc(doc(db, 'wallets', user.uid), {
                  userId: user.uid,
                  balance: 0,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
              
              console.log('💰 Chamando walletService.addFunds...');
              await walletService.addFunds(
                user.uid,
                valorBase,
                paymentIntentData.description || `Depósito via ${gateway} - R$ ${valorBase.toFixed(2)}${taxaPercentual > 0 ? ` (Taxa: ${taxaPercentual}%)` : ''}`,
                paymentIntentData.method === 'pix' ? 'pix' : 'cartao'
              );
              console.log('✅ walletService.addFunds concluído');
              
              // Atualizar payment intent com confirmedAt
              await updateDoc(doc(db, 'payment_intents', paymentIntentId), {
                confirmedAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              
              console.log('✅ Fundos creditados com sucesso!');
            } else {
              console.log('ℹ️ Pagamento já foi creditado anteriormente');
            }
            
            // Atualizar saldo
            await loadWalletData();
            
            // Buscar valor base para mostrar
            const valorCreditado = paymentIntentData.metadata?.valorBase || status.amount;
            
            alert(`✅ Pagamento confirmado! R$ ${valorCreditado.toFixed(2)} adicionados à sua carteira.`);
            
            // Fechar modais
            setShowPaymentQR(false);
            setShowAddFundsModal(false);
            setPaymentIntent(null);
            setAddFundsAmount('');
            setAddFundsMethod('pix');
          } catch (creditError: any) {
            console.error('❌ Erro ao creditar fundos:', creditError);
            console.error('❌ Detalhes do erro:', {
              message: creditError.message,
              stack: creditError.stack,
              code: creditError.code,
            });
            alert(`❌ Erro ao creditar fundos: ${creditError.message || 'Erro desconhecido'}. Por favor, entre em contato com o suporte.`);
          }
        } else if (status.status === 'failed' || status.status === 'canceled') {
          clearInterval(checkInterval);
          setCheckingPayment(false);
          alert('❌ Pagamento cancelado ou falhou. Tente novamente.');
          setShowPaymentQR(false);
          setPaymentIntent(null);
        } else if (checkCount >= maxChecks) {
          // Parar após muitas tentativas
          clearInterval(checkInterval);
          setCheckingPayment(false);
          console.warn('⚠️ Verificação de pagamento expirou após 5 minutos');
          alert('⏳ Pagamento ainda está sendo processado. Verifique sua carteira em alguns instantes ou entre em contato com o suporte.');
        }
      } catch (error: any) {
        console.error('❌ Erro ao verificar status:', error);
        console.error('❌ Detalhes do erro:', {
          message: error.message,
          stack: error.stack,
          paymentIntentId,
          gateway,
        });
        
        // Se exceder o limite de tentativas, parar
        if (checkCount >= maxChecks) {
          clearInterval(checkInterval);
          setCheckingPayment(false);
        }
      }
    }, 3000); // Verificar a cada 3 segundos

    // Parar após 5 minutos (backup)
    setTimeout(() => {
      clearInterval(checkInterval);
      setCheckingPayment(false);
      console.log('⏰ Verificação de pagamento encerrada (timeout de 5 minutos)');
    }, 5 * 60 * 1000);
  };

  const loadWalletData = async () => {
    if (!user) return;
    
    try {
      const walletDoc = await getDoc(doc(db, 'wallets', user.uid));
      if (walletDoc.exists()) {
        setBalance(walletDoc.data().balance || 0);
      } else {
        // Carteira não existe, criar uma com saldo zero usando o userId como ID
        console.log('📝 Carteira não existe, criando...');
        try {
          await setDoc(doc(db, 'wallets', user.uid), {
            userId: user.uid,
            balance: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setBalance(0);
        } catch (createError: any) {
          console.error('❌ Erro ao criar carteira:', createError);
          console.error('❌ Código do erro:', createError.code);
          console.error('❌ Mensagem do erro:', createError.message);
          // Se falhar ao criar, apenas definir saldo como 0
          setBalance(0);
        }
      }
    } catch (error: any) {
      console.error('❌ Erro ao carregar carteira:', error);
      console.error('❌ Código do erro:', error.code);
      console.error('❌ Mensagem do erro:', error.message);
      // Se houver erro de permissões, definir saldo como 0
      if (error.code === 'permission-denied') {
        console.warn('⚠️ Permissão negada ao carregar carteira. Verifique as regras do Firestore.');
        setBalance(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = () => {
    if (!user) return;

    // Remover orderBy para evitar necessidade de índice composto
    // Ordenar no cliente após receber os dados
    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const txs: Transaction[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        txs.push({ 
          id: doc.id, 
          ...data,
          date: data.createdAt?.toDate ? data.createdAt.toDate() : 
                (data.date?.toDate ? data.date.toDate() : 
                 (data.date instanceof Date ? data.date : new Date()))
        } as Transaction);
      });
      // Ordenar no cliente por data (mais recente primeiro)
      txs.sort((a, b) => {
        const dateA = a.date instanceof Date ? a.date.getTime() : new Date(a.date).getTime();
        const dateB = b.date instanceof Date ? b.date.getTime() : new Date(b.date).getTime();
        return dateB - dateA;
      });
      setTransactions(txs);
    });

    return unsubscribe;
  };

  // 🔥 FUNÇÃO PARA VERIFICAR PAGAMENTOS PENDENTES E CREDITAR
  const checkPendingPayments = async () => {
    if (!user) return;
    
    try {
      console.log('🔍 Verificando pagamentos pendentes...');
      
      // Buscar todos os payment intents pendentes do usuário
      const { collection, query, where, getDocs } = await import('firebase/firestore');
      const paymentIntentsQuery = query(
        collection(db, 'payment_intents'),
        where('userId', '==', user.uid),
        where('status', '==', 'pending')
      );
      
      const snapshot = await getDocs(paymentIntentsQuery);
      
      if (snapshot.empty) {
        alert('✅ Nenhum pagamento pendente encontrado.');
        return;
      }
      
      let creditedCount = 0;
      let failedCount = 0;
      
      for (const paymentDoc of snapshot.docs) {
        const paymentData = paymentDoc.data();
        const paymentIntentId = paymentDoc.id;
        
        try {
          // Verificar status no MercadoPago
          if (paymentData.gateway === 'mercadopago' && paymentData.mercadoPagoPaymentId) {
            const status = await checkPaymentStatus(paymentIntentId, 'mercadopago');
            
            if (status.status === 'succeeded') {
              // Confirmar e creditar
              await confirmPayment(paymentIntentId, 'mercadopago');
              creditedCount++;
              console.log(`✅ Pagamento ${paymentIntentId} creditado`);
            }
          }
        } catch (error: any) {
          console.error(`❌ Erro ao verificar pagamento ${paymentIntentId}:`, error);
          failedCount++;
        }
      }
      
      // Atualizar saldo
      await loadWalletData();
      
      if (creditedCount > 0) {
        alert(`✅ ${creditedCount} pagamento(s) confirmado(s) e creditado(s) na sua carteira!`);
      } else if (failedCount > 0) {
        alert(`⚠️ Alguns pagamentos não puderam ser verificados. Tente novamente ou entre em contato com o suporte.`);
      } else {
        alert('⏳ Nenhum pagamento foi confirmado ainda. Continue aguardando.');
      }
    } catch (error: any) {
      console.error('❌ Erro ao verificar pagamentos pendentes:', error);
      alert('Erro ao verificar pagamentos. Tente novamente ou entre em contato com o suporte.');
    }
  };

  const filteredTransactions = transactions.filter(tx => 
    filter === 'todas' || tx.type === filter
  );

  const totalEntrada = transactions
    .filter(tx => tx.type === 'entrada' && tx.status === 'concluida')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalSaida = transactions
    .filter(tx => tx.type === 'saida' && tx.status === 'concluida')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const getTransactionIcon = (type: string, status: string) => {
    if (status === 'cancelada') return <XCircle className="h-5 w-5 text-red-500" />;
    if (status === 'pendente') return <Clock className="h-5 w-5 text-yellow-500" />;
    return type === 'entrada' 
      ? <ArrowDownRight className="h-5 w-5 text-green-500" />
      : <ArrowUpRight className="h-5 w-5 text-red-500" />;
  };

  if (loading) {
    return (
      <div className="layout-client min-h-screen flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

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

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Balance Card */}
        <div className={`rounded-2xl p-6 sm:p-8 mb-8 relative overflow-hidden border ${
          theme === 'dark'
            ? 'bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 border-[var(--primary-orange)]'
            : 'bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 border-[var(--primary-orange)]'
        }`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white/20 rounded-xl backdrop-blur">
                  <Wallet className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-white/80 text-sm">Saldo Disponível</p>
                  <div className="flex items-center gap-3">
                    {showBalance ? (
                      <h2 className="text-3xl sm:text-4xl font-black text-white">
                        R$ {balance.toFixed(2)}
                      </h2>
                    ) : (
                      <h2 className="text-3xl sm:text-4xl font-black text-white">
                        R$ ••••
                      </h2>
                    )}
                    <button
                      onClick={() => setShowBalance(!showBalance)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      {showBalance ? (
                        <EyeOff className="h-5 w-5 text-white" />
                      ) : (
                        <Eye className="h-5 w-5 text-white" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => setShowAddFundsModal(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-white text-[var(--primary-orange)] font-bold rounded-xl hover:bg-white/90 transition-all shadow-md"
                >
                  <Plus className="h-5 w-5 flex-shrink-0" />
                  <span className="text-sm sm:text-base">Adicionar</span>
                </button>
                <button 
                  onClick={checkPendingPayments}
                  className="flex items-center justify-center gap-2 px-3 py-1.5 bg-white/20 text-white text-xs font-medium rounded-lg hover:bg-white/30 transition-all"
                  title="Verificar pagamentos pendentes"
                >
                  🔄 <span className="hidden sm:inline">Verificar Pagamentos</span><span className="sm:hidden">Verificar</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className={`rounded-xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Entradas
                </p>
                <p className={`text-xl font-black ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  R$ {totalEntrada.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className={`rounded-xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <TrendingDown className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Saídas
                </p>
                <p className={`text-xl font-black ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                  R$ {totalSaida.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {['todas', 'entrada', 'saida'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`px-4 py-2 rounded-lg font-semibold whitespace-nowrap transition-all ${
                filter === f
                  ? 'bg-[var(--primary-orange)] text-white'
                  : theme === 'dark'
                    ? 'bg-neutral-black-light/50 text-gray-400 hover:text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Transactions */}
        <div className={`rounded-xl p-6 border ${
          theme === 'dark'
            ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
            : 'bg-white border-gray-200'
        }`}>
          <h3 className={`text-xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
            Transações
          </h3>

          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <Wallet className={`h-16 w-16 mx-auto mb-4 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
              <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                Nenhuma transação ainda
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-neutral-black-lighter'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg ${
                      tx.type === 'entrada' ? 'bg-green-500/20' : 'bg-red-500/20'
                    }`}>
                      {getTransactionIcon(tx.type, tx.status)}
                    </div>
                    <div>
                      <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                        {tx.description}
                      </p>
                      <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {tx.date.toLocaleDateString('pt-BR')} • {tx.category}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className={`font-black ${
                      tx.type === 'entrada' ? 'text-green-500' : 'text-red-500'
                    }`}>
                      {tx.type === 'entrada' ? '+' : '-'} R$ {tx.amount.toFixed(2)}
                    </p>
                    <p className={`text-xs ${
                      tx.status === 'concluida' ? 'text-green-500' :
                      tx.status === 'pendente' ? 'text-yellow-500' : 'text-red-500'
                    }`}>
                      {tx.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Adicionar Fundos */}
      {showAddFundsModal && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-2xl p-6 w-full max-w-md border shadow-2xl ${
              theme === 'dark'
                ? 'bg-neutral-black-light/95 backdrop-blur-sm border-[var(--primary-orange)]/30'
                : 'bg-white/95 backdrop-blur-sm border-gray-200'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                💰 Adicionar Fundos
              </h3>
              <button
                onClick={() => {
                  setShowAddFundsModal(false);
                  setAddFundsAmount('');
                  setAddFundsMethod('pix');
                }}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' ? 'hover:bg-neutral-black/50' : 'hover:bg-gray-100'
                }`}
              >
                <X className={`h-5 w-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Valor */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-neutral-black'}`}>
                  Valor a adicionar na carteira (R$)
                </label>
                <div className="relative">
                  <span className={`absolute left-4 top-1/2 -translate-y-1/2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    R$
                  </span>
                  <input
                    type="number"
                    value={addFundsAmount}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9.,]/g, '');
                      setAddFundsAmount(value);
                    }}
                    placeholder="0,00"
                    min="1"
                    step="0.01"
                    className={`w-full pl-12 pr-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                      theme === 'dark'
                        ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white placeholder-gray-500'
                        : 'bg-white border-gray-300 text-neutral-black placeholder-gray-400'
                    }`}
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  {[50, 100, 200, 500].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setAddFundsAmount(amount.toString())}
                      className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                        theme === 'dark'
                          ? 'bg-neutral-black/50 hover:bg-neutral-black text-gray-300 border border-[var(--primary-orange)]/30'
                          : 'bg-gray-100 hover:bg-gray-200 text-neutral-black border border-gray-300'
                      }`}
                    >
                      R$ {amount}
                    </button>
                  ))}
                </div>
              </div>

              {/* Método de Pagamento */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-neutral-black'}`}>
                  Método de Pagamento
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAddFundsMethod('pix')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      addFundsMethod === 'pix'
                        ? 'border-[var(--primary-orange)] bg-[var(--primary-orange)]/10'
                        : theme === 'dark'
                        ? 'border-gray-700 hover:border-gray-600'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="text-center">
                      <div className={`text-2xl mb-2 ${addFundsMethod === 'pix' ? 'text-[var(--primary-orange)]' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        📱
                      </div>
                      <div className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                        PIX
                      </div>
                      <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        Instantâneo
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAddFundsMethod('cartao')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      addFundsMethod === 'cartao'
                        ? 'border-[var(--primary-orange)] bg-[var(--primary-orange)]/10'
                        : theme === 'dark'
                        ? 'border-gray-700 hover:border-gray-600'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="text-center">
                      <CreditCard className={`h-8 w-8 mx-auto mb-2 ${
                        addFundsMethod === 'cartao' ? 'text-[var(--primary-orange)]' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`} />
                      <div className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                        Cartão
                      </div>
                      <div className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        Crédito/Débito
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Cálculo de Taxas e Valores */}
              {addFundsAmount && parseFloat(addFundsAmount.replace(',', '.')) > 0 && (() => {
                const valorBase = parseFloat(addFundsAmount.replace(',', '.')); // Valor que será creditado na carteira
                
                // Taxa do MercadoPago (sobre o valor pago)
                const taxaMercadoPagoPercentual = addFundsMethod === 'pix' ? 0.99 : 5.00;
                const taxaMercadoPagoDecimal = taxaMercadoPagoPercentual / 100;
                
                // Lucro desejado (sobre o valor creditado)
                const lucroPercentual = addFundsMethod === 'pix' ? 2 : 2; // Ambos com 2% de lucro
                const lucroDecimal = lucroPercentual / 100;
                
                // Valor que precisamos receber (valorBase + lucro)
                const valorReceber = valorBase * (1 + lucroDecimal);
                
                // Valor que o cliente deve pagar (considerando taxa do MercadoPago)
                let valorTotal = valorReceber / (1 - taxaMercadoPagoDecimal);
                
                // 🔥 ARREDONDAR PARA 2 CASAS DECIMAIS (MercadoPago exige isso)
                valorTotal = Math.round(valorTotal * 100) / 100;
                
                // Taxa total que será cobrada do cliente
                const taxaTotal = valorTotal - valorBase;
                const taxaTotalPercentual = (taxaTotal / valorBase) * 100;
                
                const valorLiquido = valorBase; // Valor que será creditado na carteira

                return (
                  <div className={`p-4 rounded-lg border ${
                    theme === 'dark' 
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30' 
                      : 'bg-orange-50 border-orange-200'
                  }`}>
                    <h4 className={`font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                      💳 Resumo do Pagamento
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center">
                        <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                          Valor a adicionar:
                        </span>
                        <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                          R$ {valorBase.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                          Taxa de processamento ({taxaTotalPercentual.toFixed(2)}%):
                        </span>
                        <span className={`font-semibold ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`}>
                          + R$ {taxaTotal.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                      <div className={`border-t pt-2 mt-2 ${theme === 'dark' ? 'border-gray-700' : 'border-gray-300'}`}>
                        <div className="flex justify-between items-center">
                          <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                            Total a pagar:
                          </span>
                          <span className={`font-black text-lg ${theme === 'dark' ? 'text-[var(--primary-orange)]' : 'text-orange-600'}`}>
                            R$ {valorTotal.toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      </div>
                      <div className={`mt-3 pt-3 border-t ${theme === 'dark' ? 'border-green-500/30' : 'border-green-200'}`}>
                        <div className="flex justify-between items-center">
                          <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                            💰 Valor líquido creditado:
                          </span>
                          <span className={`font-bold text-green-500`}>
                            R$ {valorLiquido.toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Informações do Método */}
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-neutral-black/50 border border-[var(--primary-orange)]/20' : 'bg-gray-50 border border-gray-200'
              }`}>
                {addFundsMethod === 'pix' ? (
                  <>
                    <p className="font-semibold mb-1">📱 Pagamento via PIX</p>
                    <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      O valor será creditado instantaneamente na sua carteira após a confirmação do pagamento.
                    </p>
                    <p className={`text-xs mt-2 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                      ⚡ Taxa aproximada: ~1% | Crédito: Imediato
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold mb-1">💳 Pagamento via Cartão</p>
                    <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      Você será redirecionado para o checkout seguro do MercadoPago. É possível dividir em até 12x com juros.
                    </p>
                    <p className={`text-xs mt-2 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                      💳 Taxa aproximada: ~7% | Parcelamento: Até 12x com juros
                    </p>
                  </>
                )}
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowAddFundsModal(false);
                    setAddFundsAmount('');
                    setAddFundsMethod('pix');
                  }}
                  disabled={addingFunds}
                  className={`flex-1 px-4 py-3 rounded-xl font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-neutral-black'
                  } disabled:opacity-50`}
                >
                  Cancelar
                </button>
                <button
                  onClick={async () => {
                    if (!addFundsAmount || parseFloat(addFundsAmount.replace(',', '.')) <= 0) {
                      alert('Por favor, informe um valor válido');
                      return;
                    }

                    if (!user) {
                      alert('Você precisa estar logado');
                      return;
                    }

                    setAddingFunds(true);
                    try {
                      // Verificar se o usuário está autenticado
                      if (!user || !user.uid) {
                        throw new Error('Usuário não autenticado. Por favor, faça login novamente.');
                      }

                      // 🔥 CÁLCULO CORRETO: Se queremos creditar X na carteira e ter lucro de Y%, quanto o cliente deve pagar?
                      // O MercadoPago cobra taxa sobre o valor PAGO, não sobre o valor creditado
                      // Taxa do MercadoPago: PIX 0,99%, Cartão 4,98% (sobre o valor pago)
                      // Lucro desejado: PIX 2%, Cartão 6% (sobre o valor creditado)
                      // 
                      // Exemplo PIX: Cliente quer adicionar R$ 100,00
                      // - Queremos lucro de 2% = R$ 2,00
                      // - Precisamos receber: R$ 100,00 + R$ 2,00 = R$ 102,00
                      // - MercadoPago cobra 0,99% sobre o valor pago
                      // - Se cliente paga X, recebemos: X * (1 - 0,0099) = X * 0,9901
                      // - Queremos receber R$ 102,00
                      // - Então: X * 0,9901 = 102
                      // - X = 102 / 0,9901 = R$ 103,01
                      // - Cliente paga: R$ 103,01
                      // - MercadoPago cobra: R$ 103,01 * 0,99% = R$ 1,02
                      // - Recebemos: R$ 103,01 - R$ 1,02 = R$ 101,99 ≈ R$ 102,00 ✅
                      // - Creditamos: R$ 100,00
                      // - Lucro: R$ 2,00 ✅
                      // 
                      // Fórmula geral:
                      // valorReceber = valorBase * (1 + lucroPercentual)
                      // valorPagar = valorReceber / (1 - taxaMercadoPago)
                      
                      const valorBase = parseFloat(addFundsAmount.replace(',', '.')); // Valor que será creditado na carteira
                      
                      // Taxa do MercadoPago (sobre o valor pago)
                      const taxaMercadoPagoPercentual = addFundsMethod === 'pix' ? 0.99 : 5.00;
                      const taxaMercadoPagoDecimal = taxaMercadoPagoPercentual / 100;
                      
                      // Lucro desejado (sobre o valor creditado)
                      const lucroPercentual = addFundsMethod === 'pix' ? 2 : 2; // Ambos com 2% de lucro
                      const lucroDecimal = lucroPercentual / 100;
                      
                      // Valor que precisamos receber (valorBase + lucro)
                      const valorReceber = valorBase * (1 + lucroDecimal);
                      
                      // Valor que o cliente deve pagar (considerando taxa do MercadoPago)
                      let amount = valorReceber / (1 - taxaMercadoPagoDecimal);
                      
                      // 🔥 ARREDONDAR PARA 2 CASAS DECIMAIS (MercadoPago exige isso)
                      amount = Math.round(amount * 100) / 100;
                      
                      // Taxa total que será cobrada do cliente
                      const taxaTotal = amount - valorBase;
                      const taxaTotalPercentual = (taxaTotal / valorBase) * 100;
                      
                      // Valor que receberemos após a taxa do MercadoPago
                      const valorRecebido = amount * (1 - taxaMercadoPagoDecimal);
                      // Creditamos valorBase (o que o cliente informou)
                      // Lucro = valorRecebido - valorBase

                      // 🔥 1. CRIAR UM PAYMENT INTENT INICIAL NO FIRESTORE (CLIENT-SIDE)
                      const gateway = 'mercadopago'; // Ambos PIX e Cartão via MercadoPago
                      const method = addFundsMethod === 'pix' ? 'pix' : 'credit_card';

                      // Verificar se o auth.currentUser está sincronizado
                      const currentUser = auth.currentUser;
                      if (!currentUser || currentUser.uid !== user.uid) {
                        console.error('❌ Usuário não está autenticado no Firebase Auth');
                        throw new Error('Sessão expirada. Por favor, faça login novamente.');
                      }

                      console.log('🔥 Criando payment intent para userId:', user.uid);
                      console.log('🔥 Usuário autenticado:', !!user);
                      console.log('🔥 Auth current user:', currentUser.uid);

                      // Preparar dados do payment intent
                      const paymentIntentData = {
                        userId: user.uid,
                        amount, // Valor total a pagar (incluindo taxa)
                        currency: 'BRL',
                        method,
                        gateway,
                        description: `Depósito via ${addFundsMethod === 'pix' ? 'PIX' : 'Cartão'} - R$ ${valorBase.toFixed(2)} (Taxa: ${taxaTotalPercentual.toFixed(2)}%)`,
                        status: 'pending',
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp(),
                        metadata: {
                          type: 'wallet_deposit',
                          valorBase, // Valor que será creditado na carteira
                          taxa: taxaTotal,
                          taxaPercentual: taxaTotalPercentual,
                          taxaMercadoPago: amount * taxaMercadoPagoDecimal,
                          taxaMercadoPagoPercentual,
                          valorTotal: amount, // Valor total pago
                        },
                      };

                      console.log('🔥 Dados do payment intent:', {
                        userId: paymentIntentData.userId,
                        amount: paymentIntentData.amount,
                        method: paymentIntentData.method,
                        gateway: paymentIntentData.gateway,
                        userIdMatchesAuth: paymentIntentData.userId === currentUser.uid,
                      });

                      const initialPaymentIntentRef = await addDoc(collection(db, 'payment_intents'), paymentIntentData);

                      const initialPaymentIntentId = initialPaymentIntentRef.id;
                      console.log('✅ Payment Intent inicial criado no Firestore:', initialPaymentIntentId);

                      // 🔥 2. CHAMAR A API ROUTE PARA OBTER DETALHES DO GATEWAY (MERCADOPAGO)
                      const intent = await createPaymentIntent({
                        paymentIntentId: initialPaymentIntentId, // Passar o ID do intent recém-criado
                        userId: user.uid,
                        amount, // Valor total a pagar (incluindo taxa)
                        currency: 'BRL',
                        method,
                        gateway,
                        description: `Depósito via ${addFundsMethod === 'pix' ? 'PIX' : 'Cartão'} - R$ ${valorBase.toFixed(2)} (Taxa: ${taxaTotalPercentual.toFixed(2)}%)`,
                        metadata: {
                          type: 'wallet_deposit',
                          userEmail: user.email || 'cliente@ajeitaki.com', // Enviar email do usuário
                          email: user.email || 'cliente@ajeitaki.com', // Fallback
                          valorBase, // Valor que será creditado na carteira
                          taxa: taxaTotal,
                          taxaPercentual: taxaTotalPercentual,
                          taxaMercadoPago: amount * taxaMercadoPagoDecimal,
                          taxaMercadoPagoPercentual,
                          valorTotal: amount, // Valor total pago
                        },
                      });

                      // 🔥 3. ATUALIZAR O PAYMENT INTENT NO FIRESTORE COM OS DADOS DO GATEWAY
                      // Preparar apenas os campos válidos para o Firestore
                      const updateData: any = {
                        status: intent.status || 'pending',
                        updatedAt: serverTimestamp(),
                      };

                      // Adicionar campos opcionais apenas se existirem
                      if (intent.transactionId) updateData.transactionId = intent.transactionId;
                      if (intent.mercadoPagoPaymentId) updateData.mercadoPagoPaymentId = intent.mercadoPagoPaymentId;
                      if (intent.mercadoPagoPreferenceId) updateData.mercadoPagoPreferenceId = intent.mercadoPagoPreferenceId;
                      if (intent.qrCode) updateData.qrCode = intent.qrCode;
                      if (intent.qrCodeBase64) updateData.qrCodeBase64 = intent.qrCodeBase64;
                      if (intent.ticketUrl) updateData.ticketUrl = intent.ticketUrl;
                      if (intent.paymentUrl) updateData.paymentUrl = intent.paymentUrl;
                      if (intent.metadata) updateData.metadata = intent.metadata;

                      await updateDoc(doc(db, 'payment_intents', initialPaymentIntentId), updateData);

                      const finalIntent = { ...intent, id: initialPaymentIntentId }; // Usar o ID original
                      setPaymentIntent(finalIntent);

                      console.log('✅ Payment Intent atualizado com dados do MercadoPago:', {
                        id: finalIntent.id,
                        status: finalIntent.status,
                        hasQrCode: !!finalIntent.qrCode,
                        hasPaymentUrl: !!finalIntent.paymentUrl,
                        method: addFundsMethod,
                      });

                      // Se for PIX, mostrar QR Code
                      if (addFundsMethod === 'pix') {
                        if (finalIntent.qrCode) {
                          console.log('📱 Mostrando QR Code PIX');
                          setShowPaymentQR(true);
                          // Iniciar verificação periódica do status
                          startPaymentStatusCheck(finalIntent.id, gateway);
                        } else {
                          console.error('❌ QR Code não encontrado no payment intent');
                          alert('Erro: QR Code não foi gerado. Verifique os logs do servidor.');
                        }
                      } else if (addFundsMethod === 'cartao') {
                        if (finalIntent.paymentUrl) {
                          console.log('💳 Redirecionando para checkout do cartão');
                          // Abrir URL de pagamento em nova aba
                          window.open(finalIntent.paymentUrl, '_blank');
                          // Iniciar verificação periódica do status
                          startPaymentStatusCheck(finalIntent.id, gateway);
                          // Fechar modal de adicionar fundos
                          setShowAddFundsModal(false);
                        } else {
                          console.error('❌ URL de pagamento não encontrada');
                          alert('Erro: URL de checkout não foi gerada. Verifique os logs do servidor.');
                        }
                      } else if (finalIntent.status === 'succeeded') {
                        // Pagamento já confirmado (interno)
                        console.log('✅ Pagamento já confirmado');
                        await loadWalletData();
                        alert(`✅ R$ ${amount.toFixed(2)} adicionados com sucesso!`);
                        setShowAddFundsModal(false);
                        setAddFundsAmount('');
                        setAddFundsMethod('pix');
                      }
                    } catch (error: any) {
                      console.error('❌ Erro ao criar pagamento:', error);
                      console.error('❌ Detalhes do erro:', {
                        message: error.message,
                        stack: error.stack,
                        response: error.response,
                      });
                      
                      // Mensagem de erro mais detalhada
                      let errorMessage = 'Erro ao processar pagamento. Tente novamente.';
                      
                      if (error.message) {
                        if (error.message.includes('Access Token')) {
                          errorMessage = 'Erro de configuração. Por favor, reinicie o servidor.';
                        } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
                          errorMessage = 'Credenciais inválidas. Verifique as configurações do MercadoPago.';
                        } else if (error.message.includes('400')) {
                          errorMessage = 'Dados inválidos. Verifique o valor e tente novamente.';
                        } else {
                          errorMessage = error.message;
                        }
                      }
                      
                      alert(`❌ ${errorMessage}`);
                    } finally {
                      setAddingFunds(false);
                    }
                  }}
                  disabled={addingFunds || !addFundsAmount || parseFloat(addFundsAmount.replace(',', '.')) <= 0}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {addingFunds ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Processando...
                    </>
                  ) : (
                    <>
                      {addFundsAmount && parseFloat(addFundsAmount.replace(',', '.')) > 0 ? (
                        <>
                          Pagar R$ {(() => {
                            const valorBase = parseFloat(addFundsAmount.replace(',', '.'));
                            const taxaMercadoPagoDecimal = addFundsMethod === 'pix' ? 0.0099 : 0.05;
                            const lucroDecimal = 0.02; // Ambos com 2% de lucro
                            const valorReceber = valorBase * (1 + lucroDecimal);
                            let valorTotal = valorReceber / (1 - taxaMercadoPagoDecimal);
                            // Arredondar para 2 casas decimais
                            valorTotal = Math.round(valorTotal * 100) / 100;
                            return valorTotal.toFixed(2).replace('.', ',');
                          })()}
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          Adicionar Fundos
                        </>
                      )}
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal de QR Code PIX */}
      {showPaymentQR && paymentIntent && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-2xl p-6 w-full max-w-md border shadow-2xl ${
              theme === 'dark'
                ? 'bg-neutral-black-light/95 backdrop-blur-sm border-[var(--primary-orange)]/30'
                : 'bg-white/95 backdrop-blur-sm border-gray-200'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                📱 Pagamento PIX
              </h3>
              <button
                onClick={() => {
                  setShowPaymentQR(false);
                  setPaymentIntent(null);
                }}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' ? 'hover:bg-neutral-black/50' : 'hover:bg-gray-100'
                }`}
              >
                <X className={`h-5 w-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
              </button>
            </div>

            <div className="space-y-4 text-center">
              <div className={`p-6 rounded-xl ${
                theme === 'dark' ? 'bg-white' : 'bg-gray-50'
              }`}>
                {paymentIntent.qrCode ? (
                  <div className="space-y-4">
                    {/* QR Code Real */}
                    <div className="mx-auto w-64 h-64 bg-white border-2 border-gray-300 rounded-lg flex items-center justify-center p-4">
                      <QRCodeSVG
                        value={paymentIntent.qrCode}
                        size={240}
                        level="H"
                        includeMargin={false}
                      />
                    </div>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-600' : 'text-gray-500'}`}>
                      Escaneie o QR Code com o app do seu banco
                    </p>
                    
                    {/* Código PIX Copiável */}
                    {paymentIntent.qrCode && (
                      <div className="mt-4 space-y-2">
                        <label className={`block text-xs font-medium text-left ${theme === 'dark' ? 'text-gray-700' : 'text-gray-600'}`}>
                          Código PIX:
                        </label>
                        <div className="flex items-center gap-2">
                          <div className={`flex-1 p-3 rounded-lg border text-xs font-mono break-all max-h-24 overflow-y-auto ${
                            theme === 'dark' 
                              ? 'bg-gray-50 border-gray-300 text-gray-800' 
                              : 'bg-white border-gray-300 text-gray-800'
                          }`}>
                            <span className="select-all">{paymentIntent.qrCode}</span>
                          </div>
                          <button
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(paymentIntent.qrCode || '');
                                setCopiedPixCode(true);
                                setTimeout(() => setCopiedPixCode(false), 2000);
                              } catch (error) {
                                console.error('Erro ao copiar código PIX:', error);
                                // Fallback para navegadores antigos
                                const textArea = document.createElement('textarea');
                                textArea.value = paymentIntent.qrCode || '';
                                document.body.appendChild(textArea);
                                textArea.select();
                                document.execCommand('copy');
                                document.body.removeChild(textArea);
                                setCopiedPixCode(true);
                                setTimeout(() => setCopiedPixCode(false), 2000);
                              }
                            }}
                            className={`p-3 rounded-lg transition-colors flex-shrink-0 ${
                              copiedPixCode
                                ? 'bg-green-500 text-white'
                                : theme === 'dark'
                                  ? 'bg-[var(--primary-orange)] hover:bg-orange-600 text-white'
                                  : 'bg-[var(--primary-orange)] hover:bg-orange-600 text-white'
                            }`}
                            title={copiedPixCode ? 'Código copiado!' : 'Copiar código PIX'}
                          >
                            {copiedPixCode ? (
                              <Check className="h-5 w-5" />
                            ) : (
                              <Copy className="h-5 w-5" />
                            )}
                          </button>
                        </div>
                        {copiedPixCode && (
                          <p className={`text-xs ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                            ✅ Código PIX copiado!
                          </p>
                        )}
                      </div>
                    )}
                    
                    {paymentIntent.ticketUrl && (
                      <a
                        href={paymentIntent.ticketUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`text-sm underline ${theme === 'dark' ? 'text-[var(--primary-orange)]' : 'text-orange-600'}`}
                      >
                        Ver comprovante
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="mx-auto w-64 h-64 bg-white border-2 border-gray-300 rounded-lg flex items-center justify-center">
                      <div className="text-center">
                        <div className="animate-spin h-8 w-8 border-2 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto mb-2" />
                        <p className={`text-sm ${theme === 'dark' ? 'text-gray-700' : 'text-gray-600'}`}>
                          Gerando QR Code...
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-neutral-black/50 border border-[var(--primary-orange)]/20' : 'bg-gray-50 border border-gray-200'
              }`}>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  <span className="font-semibold">Valor:</span> R$ {paymentIntent.amount.toFixed(2)}
                </p>
                {checkingPayment && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin h-4 w-4 border-2 border-[var(--primary-orange)] border-t-transparent rounded-full" />
                      <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        Aguardando confirmação do pagamento...
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        if (!paymentIntent) return;
                        try {
                          console.log('🔄 Verificando status manualmente...');
                          const status = await checkPaymentStatus(paymentIntent.id, 'mercadopago');
                          console.log('📊 Status manual:', status);
                          
                          if (status.status === 'succeeded') {
                            await confirmPayment(paymentIntent.id, 'mercadopago');
                            await loadWalletData();
                            alert('✅ Pagamento confirmado! Valor creditado na carteira.');
                            setShowPaymentQR(false);
                            setPaymentIntent(null);
                            setAddFundsAmount('');
                            setAddFundsMethod('pix');
                          } else {
                            alert(`Status atual: ${status.status === 'pending' ? 'Pendente' : status.status}. Continue aguardando ou tente novamente em alguns instantes.`);
                          }
                        } catch (error: any) {
                          console.error('❌ Erro ao verificar manualmente:', error);
                          alert('Erro ao verificar status. Tente novamente ou entre em contato com o suporte.');
                        }
                      }}
                      className={`w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        theme === 'dark'
                          ? 'bg-[var(--primary-orange)]/20 hover:bg-[var(--primary-orange)]/30 text-[var(--primary-orange)] border border-[var(--primary-orange)]/50'
                          : 'bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200'
                      }`}
                    >
                      🔄 Verificar Status Agora
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setShowPaymentQR(false);
                  setPaymentIntent(null);
                }}
                className={`w-full px-4 py-3 rounded-xl font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-700 hover:bg-gray-600 text-white'
                    : 'bg-gray-200 hover:bg-gray-300 text-neutral-black'
                }`}
              >
                Fechar
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}


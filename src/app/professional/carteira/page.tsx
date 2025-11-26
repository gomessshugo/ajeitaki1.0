'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Wallet, TrendingUp, TrendingDown, Award, Settings, LogOut, Sun, Moon,
  ArrowUpRight, ArrowDownRight, DollarSign, Eye, EyeOff,
  CheckCircle, Clock, XCircle, Download
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

interface Transaction {
  id: string;
  type: 'entrada' | 'saida' | 'saque';
  amount: number;
  description: string;
  status: 'concluida' | 'pendente' | 'cancelada';
  date: Date;
  category: string;
}

export default function ProfessionalCarteiraPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [balance, setBalance] = useState(0);
  const [showBalance, setShowBalance] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'pix' | 'bank_transfer'>('pix');
  const [pixKey, setPixKey] = useState('');
  const [bankData, setBankData] = useState({
    bank: '',
    agency: '',
    account: '',
    accountType: 'checking' as 'checking' | 'savings'
  });
  const [processingWithdraw, setProcessingWithdraw] = useState(false);

  useEffect(() => {
    if (user) {
      loadWalletData();
      const unsubscribeTransactions = loadTransactions();
      return () => {
        if (unsubscribeTransactions) unsubscribeTransactions();
      };
    }
  }, [user]);

  const loadWalletData = async () => {
    if (!user) return;
    
    try {
      const walletDoc = await getDoc(doc(db, 'wallets', user.uid));
      if (walletDoc.exists()) {
        setBalance(walletDoc.data().balance || 0);
      }
    } catch (error) {
      console.error('Erro ao carregar carteira:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = () => {
    if (!user) return () => {};

    // Tentar usar createdAt primeiro (campo padrão)
    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    let unsubscribe: (() => void) | null = null;

    unsubscribe = onSnapshot(q, (querySnapshot) => {
      const txs: Transaction[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        // Converter createdAt para date se necessário
        const txData = {
          id: doc.id,
          ...data,
          date: data.date || (data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt || Date.now()))
        } as Transaction;
        txs.push(txData);
      });
      setTransactions(txs);
    }, (error) => {
      console.error('❌ Erro ao carregar transações (tentando sem orderBy):', error);
      // Se falhar, tentar sem orderBy e ordenar no cliente
      const q2 = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid)
      );
      
      if (unsubscribe) unsubscribe(); // Cancelar listener anterior
      
      unsubscribe = onSnapshot(q2, (querySnapshot) => {
        const txs: Transaction[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          const txData = {
            id: doc.id,
            ...data,
            date: data.date || (data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt || Date.now()))
          } as Transaction;
          txs.push(txData);
        });
        // Ordenar no cliente
        txs.sort((a, b) => {
          const dateA = a.date instanceof Date ? a.date.getTime() : new Date(a.date).getTime();
          const dateB = b.date instanceof Date ? b.date.getTime() : new Date(b.date).getTime();
          return dateB - dateA;
        });
        setTransactions(txs);
      });
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  };

  const totalRecebido = transactions
    .filter(tx => tx.type === 'entrada' && tx.status === 'concluida')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalSacado = transactions
    .filter(tx => tx.type === 'saque' && tx.status === 'concluida')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const getTransactionIcon = (type: string, status: string) => {
    if (status === 'cancelada') return <XCircle className="h-5 w-5 text-red-500" />;
    if (status === 'pendente') return <Clock className="h-5 w-5 text-yellow-500" />;
    return type === 'entrada' 
      ? <ArrowDownRight className="h-5 w-5 text-green-500" />
      : <ArrowUpRight className="h-5 w-5 text-orange-500" />;
  };

  if (loading) {
    return (
      <div className="layout-professional min-h-screen flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="layout-professional min-h-screen pb-24">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/dashboard" className="flex items-center space-x-2 sm:space-x-3">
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

              <Link href="/professional/settings" className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors">
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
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

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Balance Card */}
        <div className="rounded-2xl p-6 sm:p-8 mb-8 relative overflow-hidden bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 border border-[var(--primary-orange)]">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white/20 rounded-xl backdrop-blur">
                  <Wallet className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-white/80 text-sm">Saldo Disponível</p>
                  <div className="flex items-center gap-3">
                    {showBalance ? (
                      <h2 className="text-3xl sm:text-5xl font-black text-white">
                        R$ {balance.toFixed(2)}
                      </h2>
                    ) : (
                      <h2 className="text-3xl sm:text-5xl font-black text-white">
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
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  console.log('🔘 Botão Sacar clicado, balance:', balance);
                  if (balance >= 10) {
                    setShowWithdrawModal(true);
                  } else {
                    alert('Saldo insuficiente. Mínimo de R$ 10,00 para saque.');
                  }
                }}
                disabled={balance < 10}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-white text-[var(--primary-orange)] font-bold rounded-xl hover:bg-white/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="h-5 w-5" />
                Sacar
              </button>

              <button
                onClick={async () => {
                  if (!user) return;
                  
                  try {
                    const { getProfessionalMonthlyEarnings } = await import('@/services/payments');
                    const earnings = await getProfessionalMonthlyEarnings(user.uid);
                    
                    const now = new Date();
                    const monthName = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
                    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1);
                    const previousMonthName = previousMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
                    
                    const diff = earnings.total - earnings.previousMonth.total;
                    const diffPercent = earnings.previousMonth.total > 0 
                      ? ((diff / earnings.previousMonth.total) * 100).toFixed(1)
                      : '0';
                    
                    alert(`💰 Ganhos de ${monthName}\n\n` +
                      `✅ Recebido: R$ ${earnings.received.toFixed(2)}\n` +
                      `⏳ Pendente: R$ ${earnings.pending.toFixed(2)}\n` +
                      `📊 Total: R$ ${earnings.total.toFixed(2)}\n\n` +
                      `📈 Comparado com ${previousMonthName}:\n` +
                      `${diff >= 0 ? '+' : ''}R$ ${diff.toFixed(2)} (${diffPercent}%)`);
                  } catch (error: any) {
                    console.error('❌ Erro ao buscar ganhos:', error);
                    alert('Erro ao buscar ganhos: ' + (error.message || 'Erro desconhecido'));
                  }
                }}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-white/20 text-white font-bold rounded-xl hover:bg-white/30 transition-all border border-white/30"
              >
                Ver Ganhos
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Total Recebido</p>
                <p className="text-xl font-black text-white">R$ {totalRecebido.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-orange-500/20 rounded-lg">
                <TrendingDown className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Total Sacado</p>
                <p className="text-xl font-black text-white">R$ {totalSacado.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Transactions */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-6">
          <h3 className="text-xl font-bold text-white mb-6">Histórico de Transações</h3>

          {transactions.length === 0 ? (
            <div className="text-center py-12">
              <Wallet className="h-16 w-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">Nenhuma transação ainda</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-neutral-black/50 border border-neutral-black-lighter hover:border-[var(--primary-orange)]/50 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg ${
                      tx.type === 'entrada' ? 'bg-green-500/20' : 'bg-orange-500/20'
                    }`}>
                      {getTransactionIcon(tx.type, tx.status)}
                    </div>
                    <div>
                      <p className="font-semibold text-white">{tx.description}</p>
                      <p className="text-xs text-gray-400">
                        {tx.date.toLocaleDateString('pt-BR')} • {tx.category}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className={`font-black ${
                      tx.type === 'entrada' ? 'text-green-500' : 'text-orange-500'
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

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[9999] p-4" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowWithdrawModal(false);
          }
        }}>
          <div className="bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-2xl font-bold text-white mb-4">Solicitar Saque</h3>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Valor (mínimo R$ 10,00)
              </label>
              <input
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="0.00"
                min="10"
                max={balance}
                step="0.01"
                className="w-full px-4 py-3 rounded-lg bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Método de Saque
              </label>
              <div className="flex gap-3">
                <button
                  onClick={() => setWithdrawMethod('pix')}
                  className={`flex-1 px-4 py-3 rounded-lg border transition-all ${
                    withdrawMethod === 'pix'
                      ? 'bg-[var(--primary-orange)]/20 border-[var(--primary-orange)] text-white'
                      : 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-gray-400 hover:border-[var(--primary-orange)]/50'
                  }`}
                >
                  PIX
                </button>
                <button
                  onClick={() => setWithdrawMethod('bank_transfer')}
                  className={`flex-1 px-4 py-3 rounded-lg border transition-all ${
                    withdrawMethod === 'bank_transfer'
                      ? 'bg-[var(--primary-orange)]/20 border-[var(--primary-orange)] text-white'
                      : 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-gray-400 hover:border-[var(--primary-orange)]/50'
                  }`}
                >
                  Transferência
                </button>
              </div>
            </div>

            {withdrawMethod === 'pix' ? (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Chave PIX
                </label>
                <input
                  type="text"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="CPF, e-mail, telefone ou chave aleatória"
                  className="w-full px-4 py-3 rounded-lg bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                />
              </div>
            ) : (
              <div className="space-y-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Banco
                  </label>
                  <input
                    type="text"
                    value={bankData.bank}
                    onChange={(e) => setBankData({ ...bankData, bank: e.target.value })}
                    placeholder="Ex: Banco do Brasil"
                    className="w-full px-4 py-3 rounded-lg bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Agência
                    </label>
                    <input
                      type="text"
                      value={bankData.agency}
                      onChange={(e) => setBankData({ ...bankData, agency: e.target.value })}
                      placeholder="0000"
                      className="w-full px-4 py-3 rounded-lg bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Conta
                    </label>
                    <input
                      type="text"
                      value={bankData.account}
                      onChange={(e) => setBankData({ ...bankData, account: e.target.value })}
                      placeholder="00000-0"
                      className="w-full px-4 py-3 rounded-lg bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Tipo de Conta
                  </label>
                  <select
                    value={bankData.accountType}
                    onChange={(e) => setBankData({ ...bankData, accountType: e.target.value as 'checking' | 'savings' })}
                    className="w-full px-4 py-3 rounded-lg bg-neutral-black/50 border border-[var(--primary-orange)]/30 text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  >
                    <option value="checking">Conta Corrente</option>
                    <option value="savings">Conta Poupança</option>
                  </select>
                </div>
              </div>
            )}

            <p className="text-sm text-gray-400 mb-6">
              Saldo disponível: R$ {balance.toFixed(2)}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="flex-1 px-4 py-3 bg-neutral-black border border-[var(--primary-orange)]/50 text-white font-semibold rounded-xl hover:bg-neutral-black-light transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  if (!user) return;
                  
                  const amount = parseFloat(withdrawAmount);
                  if (!amount || amount < 10 || amount > balance) return;
                  
                  setProcessingWithdraw(true);
                  try {
                    const { requestWithdrawal } = await import('@/services/payments');
                    
                    await requestWithdrawal({
                      professionalId: user.uid,
                      amount,
                      method: withdrawMethod,
                      pixKey: withdrawMethod === 'pix' ? pixKey : undefined,
                      bankData: withdrawMethod === 'bank_transfer' ? bankData : undefined
                    });
                    
                    alert('✅ Saque solicitado com sucesso! Será processado em até 2 dias úteis.');
                    setShowWithdrawModal(false);
                    setWithdrawAmount('');
                    setPixKey('');
                    setBankData({ bank: '', agency: '', account: '', accountType: 'checking' });
                    
                    // Recarregar dados
                    loadWalletData();
                  } catch (error: any) {
                    console.error('❌ Erro ao solicitar saque:', error);
                    alert(error.message || 'Erro ao solicitar saque. Tente novamente.');
                  } finally {
                    setProcessingWithdraw(false);
                  }
                }}
                disabled={!withdrawAmount || parseFloat(withdrawAmount) < 10 || parseFloat(withdrawAmount) > balance || processingWithdraw || (withdrawMethod === 'pix' && !pixKey) || (withdrawMethod === 'bank_transfer' && (!bankData.bank || !bankData.agency || !bankData.account))}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processingWithdraw ? 'Processando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <ProfessionalBottomNav />
    </div>
  );
}


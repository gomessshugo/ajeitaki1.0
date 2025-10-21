'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Wallet, TrendingUp, TrendingDown, Zap, Settings, LogOut, Sun, Moon,
  Plus, ArrowUpRight, ArrowDownRight, DollarSign, CreditCard, Eye, EyeOff,
  Calendar, CheckCircle, Clock, XCircle
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';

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

  useEffect(() => {
    if (user) {
      loadWalletData();
      loadTransactions();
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
    if (!user) return;

    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('date', 'desc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const txs: Transaction[] = [];
      querySnapshot.forEach((doc) => {
        txs.push({ id: doc.id, ...doc.data() } as Transaction);
      });
      setTransactions(txs);
    });

    return unsubscribe;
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

              <button className="flex items-center gap-2 px-4 py-2 bg-white text-[var(--primary-orange)] font-bold rounded-xl hover:bg-white/90 transition-all">
                <Plus className="h-5 w-5" />
                <span className="hidden sm:inline">Adicionar</span>
              </button>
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

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}


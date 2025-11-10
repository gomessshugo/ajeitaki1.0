import { db } from '@/lib/firebase';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp,
  increment
} from 'firebase/firestore';

export interface Transaction {
  id?: string;
  userId: string;
  type: 'entrada' | 'saida' | 'saque' | 'deposito';
  amount: number;
  description: string;
  category: string;
  status: 'pendente' | 'concluida' | 'cancelada' | 'em_processamento';
  relatedServiceId?: string;
  paymentMethod?: 'pix' | 'cartao' | 'boleto' | 'dinheiro';
  date: Date;
  createdAt: any;
  updatedAt: any;
}

export interface Wallet {
  userId: string;
  balance: number;
  blockedBalance: number;
  totalReceived: number;
  totalSpent: number;
  lastTransaction?: Date;
  createdAt: any;
  updatedAt: any;
}

class WalletService {
  private walletsCollection = 'wallets';
  private transactionsCollection = 'transactions';

  /**
   * Cria ou obtém a carteira do usuário
   */
  async getOrCreateWallet(userId: string): Promise<Wallet> {
    const walletRef = doc(db, this.walletsCollection, userId);
    const walletDoc = await getDoc(walletRef);

    if (walletDoc.exists()) {
      return walletDoc.data() as Wallet;
    }

    // Criar nova carteira
    const newWallet: Wallet = {
      userId,
      balance: 0,
      blockedBalance: 0,
      totalReceived: 0,
      totalSpent: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(walletRef, newWallet);
    return newWallet;
  }

  /**
   * Obter saldo da carteira
   */
  async getBalance(userId: string): Promise<number> {
    const wallet = await this.getOrCreateWallet(userId);
    return wallet.balance;
  }

  /**
   * Adicionar fundos (entrada)
   */
  async addFunds(
    userId: string,
    amount: number,
    description: string,
    paymentMethod: 'pix' | 'cartao' | 'boleto' = 'pix'
  ): Promise<Transaction> {
    const walletRef = doc(db, this.walletsCollection, userId);

    // Criar transação
    const transaction: Omit<Transaction, 'id'> = {
      userId,
      type: 'entrada',
      amount,
      description,
      category: 'deposito',
      status: 'concluida',
      paymentMethod,
      date: new Date(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const txRef = await addDoc(collection(db, this.transactionsCollection), transaction);

    // Atualizar saldo
    // Usar getDoc para verificar se a carteira existe e obter o saldo atual
    const walletDoc = await getDoc(walletRef);
    const currentBalance = walletDoc.exists() ? (walletDoc.data().balance || 0) : 0;
    const currentTotalReceived = walletDoc.exists() ? (walletDoc.data().totalReceived || 0) : 0;
    
    await updateDoc(walletRef, {
      balance: currentBalance + amount,
      totalReceived: currentTotalReceived + amount,
      lastTransaction: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    return { ...transaction, id: txRef.id, date: new Date(), createdAt: new Date(), updatedAt: new Date() };
  }

  /**
   * Debitar fundos (saída)
   */
  async debitFunds(
    userId: string,
    amount: number,
    description: string,
    category: string,
    relatedServiceId?: string
  ): Promise<{ success: boolean; transaction?: Transaction; error?: string }> {
    try {
      const wallet = await this.getOrCreateWallet(userId);

      // Verificar saldo
      if (wallet.balance < amount) {
        return {
          success: false,
          error: 'Saldo insuficiente'
        };
      }

      const walletRef = doc(db, this.walletsCollection, userId);

      // Criar transação
      const transaction: Omit<Transaction, 'id'> = {
        userId,
        type: 'saida',
        amount,
        description,
        category,
        status: 'concluida',
        relatedServiceId,
        date: new Date(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const txRef = await addDoc(collection(db, this.transactionsCollection), transaction);

      // Atualizar saldo
      await updateDoc(walletRef, {
        balance: increment(-amount),
        totalSpent: increment(amount),
        lastTransaction: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      return {
        success: true,
        transaction: { ...transaction, id: txRef.id, date: new Date(), createdAt: new Date(), updatedAt: new Date() }
      };
    } catch (error) {
      console.error('Erro ao debitar fundos:', error);
      return {
        success: false,
        error: 'Erro ao processar transação'
      };
    }
  }

  /**
   * Solicitar saque
   */
  async requestWithdrawal(
    userId: string,
    amount: number,
    paymentMethod: 'pix' | 'transferencia' = 'pix',
    pixKey?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const wallet = await this.getOrCreateWallet(userId);

      // Verificar saldo
      if (wallet.balance < amount) {
        return {
          success: false,
          error: 'Saldo insuficiente'
        };
      }

      const walletRef = doc(db, this.walletsCollection, userId);

      // Criar transação de saque (pendente)
      const transaction: Omit<Transaction, 'id'> = {
        userId,
        type: 'saque',
        amount,
        description: `Saque via ${paymentMethod}`,
        category: 'saque',
        status: 'em_processamento',
        paymentMethod,
        date: new Date(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, this.transactionsCollection), transaction);

      // Bloquear saldo
      await updateDoc(walletRef, {
        balance: increment(-amount),
        blockedBalance: increment(amount),
        updatedAt: serverTimestamp()
      });

      return { success: true };
    } catch (error) {
      console.error('Erro ao solicitar saque:', error);
      return {
        success: false,
        error: 'Erro ao processar saque'
      };
    }
  }

  /**
   * Obter histórico de transações
   */
  async getTransactions(
    userId: string,
    limit: number = 50
  ): Promise<Transaction[]> {
    const q = query(
      collection(db, this.transactionsCollection),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      date: doc.data().date?.toDate() || new Date()
    })) as Transaction[];
  }

  /**
   * Processar pagamento de serviço
   */
  async processServicePayment(
    clientId: string,
    professionalId: string,
    serviceId: string,
    amount: number,
    platformFee: number = 0.1 // 10% de taxa
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const clientWallet = await this.getOrCreateWallet(clientId);

      // Verificar saldo do cliente
      if (clientWallet.balance < amount) {
        return {
          success: false,
          error: 'Saldo insuficiente. Adicione fundos à sua carteira.'
        };
      }

      const fee = amount * platformFee;
      const professionalAmount = amount - fee;

      // Debitar do cliente
      await this.debitFunds(
        clientId,
        amount,
        `Pagamento de serviço #${serviceId}`,
        'pagamento_servico',
        serviceId
      );

      // Creditar ao profissional
      const professionalWalletRef = doc(db, this.walletsCollection, professionalId);
      
      await updateDoc(professionalWalletRef, {
        balance: increment(professionalAmount),
        totalReceived: increment(professionalAmount),
        lastTransaction: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Registrar entrada do profissional
      await addDoc(collection(db, this.transactionsCollection), {
        userId: professionalId,
        type: 'entrada',
        amount: professionalAmount,
        description: `Recebimento de serviço #${serviceId}`,
        category: 'recebimento_servico',
        status: 'concluida',
        relatedServiceId: serviceId,
        date: new Date(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Registrar taxa da plataforma
      await addDoc(collection(db, this.transactionsCollection), {
        userId: 'platform',
        type: 'entrada',
        amount: fee,
        description: `Taxa de serviço #${serviceId}`,
        category: 'taxa_plataforma',
        status: 'concluida',
        relatedServiceId: serviceId,
        date: new Date(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      return { success: true };
    } catch (error) {
      console.error('Erro ao processar pagamento:', error);
      return {
        success: false,
        error: 'Erro ao processar pagamento'
      };
    }
  }
}

export const walletService = new WalletService();


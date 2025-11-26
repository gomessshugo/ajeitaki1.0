/**
 * 📊 SERVIÇO DE ANALYTICS - AJEITAKI
 * 
 * Fornece estatísticas e métricas para o dashboard admin
 */

import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getPlatformRevenue } from './payments';
import { getServiceRequestsStats } from './serviceRequests';
import { getOpenDisputes } from './disputes';

export interface AdminDashboardStats {
  totalUsers: number;
  totalProfessionals: number;
  activeJobs: number;
  totalRevenue: number;
  pendingApprovals: number;
  supportTickets: number;
  averageRating: number;
  monthlyGrowth: number;
}

export interface RecentActivity {
  id: string;
  type: 'user_registered' | 'job_completed' | 'professional_verified' | 'payment_processed';
  title: string;
  description: string;
  timestamp: Date;
  amount?: number;
}

/**
 * 🔥 Buscar todas as estatísticas do dashboard admin
 */
export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  try {
    // Buscar usuários
    const usersQuery = query(collection(db, 'users'));
    const usersSnapshot = await getDocs(usersQuery);
    
    let totalUsers = 0;
    let totalProfessionals = 0;
    let totalRating = 0;
    let ratingsCount = 0;
    let verifiedPending = 0;
    
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    let usersLastMonth = 0;
    let usersThisMonth = 0;
    
    usersSnapshot.forEach(doc => {
      const userData = doc.data();
      const createdAt = userData.createdAt?.toDate ? userData.createdAt.toDate() : 
                       (userData.createdAt instanceof Date ? userData.createdAt : new Date(userData.createdAt));
      
      // Contar por tipo
      if (userData.type === 'client') {
        totalUsers++;
      } else if (userData.type === 'professional') {
        totalProfessionals++;
        
        // Contar verificações pendentes
        if (userData.verificationStatus === 'pending' || 
            (userData.verificationStatus === undefined && userData.verified === false)) {
          verifiedPending++;
        }
        
        // Calcular rating médio
        if (userData.rating && userData.rating > 0) {
          totalRating += userData.rating;
          ratingsCount++;
        }
      }
      
      // Contar crescimento mensal
      if (createdAt >= lastMonth && createdAt < thisMonth) {
        usersLastMonth++;
      } else if (createdAt >= thisMonth) {
        usersThisMonth++;
      }
    });
    
    // Buscar trabalhos ativos
    const serviceStats = await getServiceRequestsStats();
    const activeJobs = serviceStats.accepted + serviceStats.inProgress;
    
    // Buscar receita
    const revenue = await getPlatformRevenue();
    
    // Buscar disputas abertas (como tickets de suporte)
    const openDisputes = await getOpenDisputes();
    
    // Calcular rating médio
    const averageRating = ratingsCount > 0 ? totalRating / ratingsCount : 0;
    
    // Calcular crescimento mensal
    const monthlyGrowth = usersLastMonth > 0 
      ? ((usersThisMonth - usersLastMonth) / usersLastMonth) * 100 
      : usersThisMonth > 0 ? 100 : 0;
    
    return {
      totalUsers,
      totalProfessionals,
      activeJobs,
      totalRevenue: revenue.total,
      pendingApprovals: verifiedPending,
      supportTickets: openDisputes.length,
      averageRating: Math.round(averageRating * 10) / 10, // Arredondar para 1 decimal
      monthlyGrowth: Math.round(monthlyGrowth * 10) / 10
    };
  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas do dashboard:', error);
    throw error;
  }
}

/**
 * 🔥 Buscar atividades recentes
 */
export async function getRecentActivities(limitCount: number = 10): Promise<RecentActivity[]> {
  try {
    const activities: RecentActivity[] = [];
    
    // Buscar usuários recentes
    const recentUsersQuery = query(
      collection(db, 'users'),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    const usersSnapshot = await getDocs(recentUsersQuery);
    
    usersSnapshot.forEach(doc => {
      const userData = doc.data();
      const createdAt = userData.createdAt?.toDate ? userData.createdAt.toDate() : 
                       (userData.createdAt instanceof Date ? userData.createdAt : new Date());
      
      if (userData.type === 'professional' && userData.verified === true) {
        activities.push({
          id: `verified_${doc.id}`,
          type: 'professional_verified',
          title: 'Profissional verificado',
          description: `${userData.name || userData.displayName || 'Profissional'} foi aprovado como ${userData.profession || 'profissional'}`,
          timestamp: createdAt
        });
      } else if (userData.type === 'client') {
        activities.push({
          id: `user_${doc.id}`,
          type: 'user_registered',
          title: 'Novo usuário cadastrado',
          description: `${userData.name || userData.displayName || 'Usuário'} se cadastrou como cliente`,
          timestamp: createdAt
        });
      }
    });
    
    // Buscar serviços concluídos recentes
    try {
      // Tentar buscar com índice primeiro
      const completedServicesQuery = query(
        collection(db, 'service_requests'),
        where('status', '==', 'completed'),
        orderBy('completedAt', 'desc'),
        limit(5)
      );
      
      try {
        const servicesSnapshot = await getDocs(completedServicesQuery);
        servicesSnapshot.forEach(doc => {
          const serviceData = doc.data();
          const completedAt = serviceData.completedAt?.toDate ? serviceData.completedAt.toDate() : 
                             (serviceData.completedAt instanceof Date ? serviceData.completedAt : new Date());
          
          activities.push({
            id: `service_${doc.id}`,
            type: 'job_completed',
            title: 'Serviço concluído',
            description: serviceData.title || 'Serviço finalizado',
            timestamp: completedAt,
            amount: typeof serviceData.budget === 'number' ? serviceData.budget : 
                   (serviceData.budget?.min || 0)
          });
        });
      } catch (indexError) {
        // Se não houver índice, buscar todos e filtrar em memória
        const allServicesQuery = query(
          collection(db, 'service_requests'),
          where('status', '==', 'completed'),
          limit(50)
        );
        const allServicesSnapshot = await getDocs(allServicesQuery);
        const completedServices = allServicesSnapshot.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data(),
            completedAt: doc.data().completedAt?.toDate ? doc.data().completedAt.toDate() : 
                        (doc.data().completedAt instanceof Date ? doc.data().completedAt : new Date())
          }))
          .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
          .slice(0, 5);
        
        completedServices.forEach(service => {
          activities.push({
            id: `service_${service.id}`,
            type: 'job_completed',
            title: 'Serviço concluído',
            description: service.title || 'Serviço finalizado',
            timestamp: service.completedAt,
            amount: typeof service.budget === 'number' ? service.budget : 
                   (service.budget?.min || 0)
          });
        });
      }
    } catch (error) {
      console.log('⚠️ Erro ao buscar serviços concluídos:', error);
    }
    
    // Buscar pagamentos processados recentes
    try {
      // Tentar buscar com índice primeiro
      const paymentsQuery = query(
        collection(db, 'payments'),
        where('status', '==', 'completed'),
        orderBy('completedAt', 'desc'),
        limit(5)
      );
      
      try {
        const paymentsSnapshot = await getDocs(paymentsQuery);
        paymentsSnapshot.forEach(doc => {
          const paymentData = doc.data();
          const completedAt = paymentData.completedAt?.toDate ? paymentData.completedAt.toDate() : 
                             (paymentData.completedAt instanceof Date ? paymentData.completedAt : new Date());
          
          activities.push({
            id: `payment_${doc.id}`,
            type: 'payment_processed',
            title: 'Pagamento processado',
            description: `Comissão de R$ ${(paymentData.platformFeeAmount || 0).toFixed(2)} processada`,
            timestamp: completedAt,
            amount: paymentData.platformFeeAmount || 0
          });
        });
      } catch (indexError) {
        // Se não houver índice, buscar todos e filtrar em memória
        const allPaymentsQuery = query(
          collection(db, 'payments'),
          where('status', '==', 'completed'),
          limit(50)
        );
        const allPaymentsSnapshot = await getDocs(allPaymentsQuery);
        const completedPayments = allPaymentsSnapshot.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data(),
            completedAt: doc.data().completedAt?.toDate ? doc.data().completedAt.toDate() : 
                        (doc.data().completedAt instanceof Date ? doc.data().completedAt : new Date())
          }))
          .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
          .slice(0, 5);
        
        completedPayments.forEach(payment => {
          activities.push({
            id: `payment_${payment.id}`,
            type: 'payment_processed',
            title: 'Pagamento processado',
            description: `Comissão de R$ ${(payment.platformFeeAmount || 0).toFixed(2)} processada`,
            timestamp: payment.completedAt,
            amount: payment.platformFeeAmount || 0
          });
        });
      }
    } catch (error) {
      console.log('⚠️ Erro ao buscar pagamentos:', error);
    }
    
    // Ordenar por timestamp e limitar
    activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return activities.slice(0, limitCount);
  } catch (error) {
    console.error('❌ Erro ao buscar atividades recentes:', error);
    return [];
  }
}


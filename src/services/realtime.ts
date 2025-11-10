// Service para funcionalidades em tempo real
import { doc, onSnapshot, collection, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { ServiceRequest } from './serviceRequests';
import type { Proposal } from './proposals';

// Hook personalizado para ouvir pedidos em tempo real
export function useServiceRequestsRealtime(
  clientId: string,
  callback: (requests: ServiceRequest[]) => void
) {
  const q = query(
    collection(db, 'serviceRequests'),
    where('clientId', '==', clientId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const requests = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
    callback(requests);
  });
}

// Hook para profissionais ouvirem novos pedidos da sua categoria
export function useCategoryServiceRequestsRealtime(
  category: string,
  callback: (requests: ServiceRequest[]) => void
) {
  const q = query(
    collection(db, 'serviceRequests'),
    where('category', '==', category),
    where('status', '==', 'open'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(q, (snapshot) => {
    const requests = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ServiceRequest[];
    callback(requests);
  });
}

// Hook para ouvir propostas de um pedido específico
export function useProposalsRealtime(
  serviceRequestId: string,
  callback: (proposals: Proposal[]) => void
) {
  const q = query(
    collection(db, 'proposals'),
    where('serviceRequestId', '==', serviceRequestId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const proposals = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
    callback(proposals);
  });
}

// Hook para profissionais ouvirem suas propostas
export function useProfessionalProposalsRealtime(
  professionalId: string,
  callback: (proposals: Proposal[]) => void
) {
  const q = query(
    collection(db, 'proposals'),
    where('professionalId', '==', professionalId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const proposals = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Proposal[];
    callback(proposals);
  });
}



/**
 * 📅 SERVIÇO DE AGENDAMENTO - AJEITAKI
 * 
 * Gerencia disponibilidade e agendamentos de profissionais
 */

import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  onSnapshot
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface AvailabilitySlot {
  dayOfWeek: number; // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
  startTime: string; // "09:00"
  endTime: string; // "18:00"
  enabled: boolean;
}

export interface ProfessionalAvailability {
  id: string;
  professionalId: string;
  slots: AvailabilitySlot[];
  timezone?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ScheduledService {
  id: string;
  serviceRequestId: string;
  professionalId: string;
  clientId: string;
  scheduledDate: Timestamp;
  scheduledTime: string; // "14:30"
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  reminderSent?: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Obter ou criar disponibilidade do profissional
 */
export async function getOrCreateAvailability(
  professionalId: string
): Promise<ProfessionalAvailability> {
  try {
    const availabilityRef = doc(db, 'professional_availability', professionalId);
    const availabilityDoc = await getDoc(availabilityRef);

    if (availabilityDoc.exists()) {
      return {
        id: availabilityDoc.id,
        ...availabilityDoc.data()
      } as ProfessionalAvailability;
    }

    // Criar disponibilidade padrão (Segunda a Sexta, 9h às 18h)
    const defaultSlots: AvailabilitySlot[] = [
      { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', enabled: true }, // Segunda
      { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', enabled: true }, // Terça
      { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', enabled: true }, // Quarta
      { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', enabled: true }, // Quinta
      { dayOfWeek: 5, startTime: '09:00', endTime: '18:00', enabled: true }, // Sexta
      { dayOfWeek: 6, startTime: '09:00', endTime: '13:00', enabled: false }, // Sábado
      { dayOfWeek: 0, startTime: '09:00', endTime: '13:00', enabled: false }, // Domingo
    ];

    const newAvailability: Omit<ProfessionalAvailability, 'id'> = {
      professionalId,
      slots: defaultSlots,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp
    };

    await setDoc(availabilityRef, newAvailability);

    return {
      id: availabilityRef.id,
      ...newAvailability
    } as ProfessionalAvailability;
  } catch (error) {
    console.error('❌ Erro ao obter/criar disponibilidade:', error);
    throw error;
  }
}

/**
 * Atualizar disponibilidade do profissional
 */
export async function updateAvailability(
  professionalId: string,
  slots: AvailabilitySlot[]
): Promise<void> {
  try {
    const availabilityRef = doc(db, 'professional_availability', professionalId);
    
    await updateDoc(availabilityRef, {
      slots,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar disponibilidade:', error);
    throw error;
  }
}

/**
 * Verificar se um horário está disponível
 */
export async function isTimeSlotAvailable(
  professionalId: string,
  date: Date,
  time: string
): Promise<boolean> {
  try {
    // Verificar disponibilidade do dia da semana
    const dayOfWeek = date.getDay();
    const availability = await getOrCreateAvailability(professionalId);
    
    const daySlot = availability.slots.find(slot => slot.dayOfWeek === dayOfWeek);
    if (!daySlot || !daySlot.enabled) {
      return false;
    }

    // Verificar se o horário está dentro do intervalo disponível
    const [slotStartHour, slotStartMin] = daySlot.startTime.split(':').map(Number);
    const [slotEndHour, slotEndMin] = daySlot.endTime.split(':').map(Number);
    const [requestHour, requestMin] = time.split(':').map(Number);

    const slotStartMinutes = slotStartHour * 60 + slotStartMin;
    const slotEndMinutes = slotEndHour * 60 + slotEndMin;
    const requestMinutes = requestHour * 60 + requestMin;

    if (requestMinutes < slotStartMinutes || requestMinutes >= slotEndMinutes) {
      return false;
    }

    // Verificar se já existe agendamento neste horário
    const scheduledDate = new Date(date);
    const [hour, minute] = time.split(':').map(Number);
    scheduledDate.setHours(hour, minute, 0, 0);

    const startOfDay = new Date(scheduledDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(scheduledDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingSchedulesQuery = query(
      collection(db, 'scheduled_services'),
      where('professionalId', '==', professionalId),
      where('scheduledDate', '>=', Timestamp.fromDate(startOfDay)),
      where('scheduledDate', '<=', Timestamp.fromDate(endOfDay)),
      where('status', 'in', ['scheduled', 'confirmed'])
    );

    const existingSchedules = await getDocs(existingSchedulesQuery);
    
    return existingSchedules.empty;
  } catch (error) {
    console.error('❌ Erro ao verificar disponibilidade:', error);
    return false;
  }
}

/**
 * Criar agendamento
 */
export async function createScheduledService(
  serviceRequestId: string,
  professionalId: string,
  clientId: string,
  scheduledDate: Date,
  scheduledTime: string
): Promise<string> {
  try {
    // Verificar disponibilidade
    const isAvailable = await isTimeSlotAvailable(professionalId, scheduledDate, scheduledTime);
    if (!isAvailable) {
      throw new Error('Horário não disponível');
    }

    // Criar data/hora completa
    const [hour, minute] = scheduledTime.split(':').map(Number);
    const fullDate = new Date(scheduledDate);
    fullDate.setHours(hour, minute, 0, 0);

    const scheduledServiceRef = doc(collection(db, 'scheduled_services'));
    
    const newScheduledService: Omit<ScheduledService, 'id'> = {
      serviceRequestId,
      professionalId,
      clientId,
      scheduledDate: Timestamp.fromDate(fullDate),
      scheduledTime,
      status: 'scheduled',
      reminderSent: false,
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp
    };

    await setDoc(scheduledServiceRef, newScheduledService);

    // Atualizar pedido de serviço com data agendada
    const serviceRequestRef = doc(db, 'service_requests', serviceRequestId);
    await updateDoc(serviceRequestRef, {
      scheduledDate: Timestamp.fromDate(fullDate),
      updatedAt: serverTimestamp()
    });

    return scheduledServiceRef.id;
  } catch (error) {
    console.error('❌ Erro ao criar agendamento:', error);
    throw error;
  }
}

/**
 * Buscar agendamentos do profissional
 */
export async function getProfessionalSchedules(
  professionalId: string,
  startDate?: Date,
  endDate?: Date
): Promise<ScheduledService[]> {
  try {
    let schedulesQuery;

    if (startDate && endDate) {
      schedulesQuery = query(
        collection(db, 'scheduled_services'),
        where('professionalId', '==', professionalId),
        where('scheduledDate', '>=', Timestamp.fromDate(startDate)),
        where('scheduledDate', '<=', Timestamp.fromDate(endDate)),
        orderBy('scheduledDate', 'asc')
      );
    } else {
      schedulesQuery = query(
        collection(db, 'scheduled_services'),
        where('professionalId', '==', professionalId),
        orderBy('scheduledDate', 'asc')
      );
    }

    const snapshot = await getDocs(schedulesQuery);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ScheduledService[];
  } catch (error) {
    console.error('❌ Erro ao buscar agendamentos:', error);
    throw error;
  }
}

/**
 * Ouvir agendamentos do profissional em tempo real
 */
export function listenToProfessionalSchedules(
  professionalId: string,
  callback: (schedules: ScheduledService[]) => void
): () => void {
  const schedulesQuery = query(
    collection(db, 'scheduled_services'),
    where('professionalId', '==', professionalId),
    orderBy('scheduledDate', 'asc')
  );

  return onSnapshot(schedulesQuery, (snapshot) => {
    const schedules = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ScheduledService[];
    
    callback(schedules);
  }, (error) => {
    console.error('❌ Erro ao ouvir agendamentos:', error);
    callback([]);
  });
}

/**
 * Atualizar status do agendamento
 */
export async function updateScheduleStatus(
  scheduleId: string,
  status: ScheduledService['status']
): Promise<void> {
  try {
    const scheduleRef = doc(db, 'scheduled_services', scheduleId);
    
    await updateDoc(scheduleRef, {
      status,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar status do agendamento:', error);
    throw error;
  }
}

/**
 * Buscar horários disponíveis para uma data
 */
export async function getAvailableTimeSlots(
  professionalId: string,
  date: Date
): Promise<string[]> {
  try {
    const availability = await getOrCreateAvailability(professionalId);
    const dayOfWeek = date.getDay();
    
    const daySlot = availability.slots.find(slot => slot.dayOfWeek === dayOfWeek);
    if (!daySlot || !daySlot.enabled) {
      return [];
    }

    // Gerar slots de 30 em 30 minutos
    const [startHour, startMin] = daySlot.startTime.split(':').map(Number);
    const [endHour, endMin] = daySlot.endTime.split(':').map(Number);
    
    const slots: string[] = [];
    let currentHour = startHour;
    let currentMin = startMin;

    while (currentHour < endHour || (currentHour === endHour && currentMin < endMin)) {
      const timeString = `${currentHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')}`;
      
      // Verificar se está disponível
      const isAvailable = await isTimeSlotAvailable(professionalId, date, timeString);
      if (isAvailable) {
        slots.push(timeString);
      }

      // Adicionar 30 minutos
      currentMin += 30;
      if (currentMin >= 60) {
        currentMin = 0;
        currentHour++;
      }
    }

    return slots;
  } catch (error) {
    console.error('❌ Erro ao buscar horários disponíveis:', error);
    return [];
  }
}




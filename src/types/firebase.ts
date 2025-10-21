// Tipos para o sistema de serviços
export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  active: boolean;
  createdAt: Date;
}

export interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  client: {
    id: string;
    name: string;
    email: string;
    phone: string;
    avatar?: string;
  };
  professional?: {
    id: string;
    name: string;
    email: string;
    phone: string;
    avatar?: string;
    rating: number;
  };
  location: {
    address: string;
    city: string;
    state: string;
    cep: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  budget: {
    min: number;
    max: number;
    negotiable: boolean;
  };
  scheduling: {
    preferredDate?: Date;
    flexible: boolean;
    urgency: 'low' | 'medium' | 'high' | 'urgent';
  };
  status: 'open' | 'proposals_received' | 'accepted' | 'in_progress' | 'completed' | 'cancelled' | 'disputed';
  proposals: ServiceProposal[];
  images?: string[];
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

export interface ServiceProposal {
  id: string;
  serviceRequestId: string;
  professional: {
    id: string;
    name: string;
    email: string;
    phone: string;
    avatar?: string;
    rating: number;
    specialties: string[];
  };
  price: number;
  description: string;
  estimatedDuration: string;
  availability: {
    startDate: Date;
    endDate?: Date;
    flexible: boolean;
  };
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  type: 'client' | 'professional' | 'admin';
  status: 'active' | 'suspended' | 'pending_verification';
  createdAt: Date;
  updatedAt: Date;
  
  // Dados específicos do cliente
  clientData?: {
    address: Address;
    preferences: string[];
    totalSpent: number;
    completedJobs: number;
  };
  
  // Dados específicos do profissional
  professionalData?: {
    specialties: string[];
    experience: string;
    portfolio: string[];
    documents: {
      cpf: string;
      rg: string;
      certificates?: string[];
    };
    rating: {
      average: number;
      count: number;
    };
    availability: {
      days: string[];
      hours: {
        start: string;
        end: string;
      };
    };
    totalEarned: number;
    completedJobs: number;
    verified: boolean;
  };
}

export interface Address {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  cep: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface Chat {
  id: string;
  serviceRequestId: string;
  participants: Array<{
    id: string;
    name: string;
    type: 'client' | 'professional';
  }>;
  lastMessage?: ChatMessage;
  serviceRequest?: {
    id: string;
    title: string;
  };
  status: 'active' | 'closed';
  archived?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'system';
  readBy: string[];
  createdAt: Date;
}

export interface Review {
  id: string;
  serviceRequestId: string;
  reviewer: {
    id: string;
    name: string;
    type: 'client' | 'professional';
  };
  reviewee: {
    id: string;
    name: string;
    type: 'client' | 'professional';
  };
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface Payment {
  id: string;
  serviceRequestId: string;
  amount: number;
  method: 'credit_card' | 'debit_card' | 'pix' | 'boleto';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  platformFee: number;
  professionalAmount: number;
  createdAt: Date;
  processedAt?: Date;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category: 'service' | 'payment' | 'system' | 'chat';
  read: boolean;
  actionUrl?: string;
  createdAt: Date;
}

// Tipos para geolocalização
export interface GeolocationData {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: Date;
}

export interface SearchFilters {
  category?: string;
  location?: {
    lat: number;
    lng: number;
    radius: number; // em km
  };
  budget?: {
    min: number;
    max: number;
  };
  urgency?: 'low' | 'medium' | 'high' | 'urgent';
  rating?: number;
  availability?: {
    startDate: Date;
    endDate: Date;
  };
  sortBy?: 'distance' | 'price' | 'rating' | 'date';
  sortOrder?: 'asc' | 'desc';
}

// Tipos para upload de arquivos
export interface FileUpload {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  uploadedBy: string;
  uploadedAt: Date;
}

export interface ServiceAttachment extends FileUpload {
  serviceRequestId: string;
  category: 'before' | 'after' | 'document' | 'other';
  description?: string;
}

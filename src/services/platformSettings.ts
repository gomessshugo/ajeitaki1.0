import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface PlatformSettings {
  platformFee: number;
  minJobValue: number;
  maxJobValue: number;
  minWithdrawal: number;
  maxWithdrawal: number;
  withdrawalFee: number;
  autoApprovalEnabled: boolean;
  maintenanceMode: boolean;
  allowRegistrations: boolean;
  requirePhoneVerification: boolean;
  requireEmailVerification: boolean;
  maxJobsPerUser: number;
  jobExpirationDays: number;
  supportEmail: string;
  supportPhone: string;
  companyAddress: string;
  termsVersion: string;
  privacyVersion: string;
  maxProposalsPerJob: number;
  escrowHoldDays: number;
  updatedAt?: any;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  platformFee: 5.0,
  minJobValue: 50,
  maxJobValue: 10000,
  minWithdrawal: 50,
  maxWithdrawal: 10000,
  withdrawalFee: 2.0,
  autoApprovalEnabled: false,
  maintenanceMode: false,
  allowRegistrations: true,
  requirePhoneVerification: true,
  requireEmailVerification: true,
  maxJobsPerUser: 10,
  jobExpirationDays: 30,
  supportEmail: 'suporte@ajeitaki.com',
  supportPhone: '+55 11 99999-9999',
  companyAddress: 'São Paulo, SP',
  termsVersion: '1.0',
  privacyVersion: '1.0',
  maxProposalsPerJob: 10,
  escrowHoldDays: 7
};

/**
 * Buscar configurações da plataforma
 */
export async function getPlatformSettings(): Promise<PlatformSettings> {
  try {
    const settingsDoc = await getDoc(doc(db, 'settings', 'system'));
    if (settingsDoc.exists()) {
      return { ...DEFAULT_SETTINGS, ...settingsDoc.data() } as PlatformSettings;
    }
    
    // Se não existir, criar com valores padrão
    await setPlatformSettings(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Erro ao buscar configurações da plataforma:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Salvar configurações da plataforma
 */
export async function setPlatformSettings(settings: Partial<PlatformSettings>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'settings', 'system'),
      {
        ...settings,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (error) {
    console.error('Erro ao salvar configurações da plataforma:', error);
    throw error;
  }
}

/**
 * Validar valor de saque
 */
export async function validateWithdrawal(amount: number): Promise<{ valid: boolean; error?: string }> {
  try {
    const settings = await getPlatformSettings();
    
    if (amount < settings.minWithdrawal) {
      return {
        valid: false,
        error: `O valor mínimo para saque é R$ ${settings.minWithdrawal.toFixed(2)}`
      };
    }
    
    if (amount > settings.maxWithdrawal) {
      return {
        valid: false,
        error: `O valor máximo para saque é R$ ${settings.maxWithdrawal.toFixed(2)}`
      };
    }
    
    return { valid: true };
  } catch (error) {
    console.error('Erro ao validar saque:', error);
    return {
      valid: false,
      error: 'Erro ao validar saque. Tente novamente.'
    };
  }
}

/**
 * Calcular taxa de saque
 */
export async function calculateWithdrawalFee(amount: number): Promise<number> {
  try {
    const settings = await getPlatformSettings();
    return (amount * settings.withdrawalFee) / 100;
  } catch (error) {
    console.error('Erro ao calcular taxa de saque:', error);
    return (amount * 2) / 100; // Fallback para 2%
  }
}

/**
 * Validar valor de trabalho
 */
export async function validateJobValue(amount: number): Promise<{ valid: boolean; error?: string }> {
  try {
    const settings = await getPlatformSettings();
    
    if (amount < settings.minJobValue) {
      return {
        valid: false,
        error: `O valor mínimo para um trabalho é R$ ${settings.minJobValue.toFixed(2)}`
      };
    }
    
    if (amount > settings.maxJobValue) {
      return {
        valid: false,
        error: `O valor máximo para um trabalho é R$ ${settings.maxJobValue.toFixed(2)}`
      };
    }
    
    return { valid: true };
  } catch (error) {
    console.error('Erro ao validar valor de trabalho:', error);
    return {
      valid: false,
      error: 'Erro ao validar valor. Tente novamente.'
    };
  }
}

/**
 * Verificar se a plataforma está em manutenção
 */
export async function isMaintenanceMode(): Promise<boolean> {
  try {
    const settings = await getPlatformSettings();
    return settings.maintenanceMode;
  } catch (error) {
    console.error('Erro ao verificar modo de manutenção:', error);
    return false;
  }
}

/**
 * Verificar se registros estão permitidos
 */
export async function areRegistrationsAllowed(): Promise<boolean> {
  try {
    const settings = await getPlatformSettings();
    return settings.allowRegistrations;
  } catch (error) {
    console.error('Erro ao verificar permissão de registros:', error);
    return true; // Por padrão, permitir registros
  }
}




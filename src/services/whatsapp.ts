/**
 * 📱 SERVIÇO DE WHATSAPP - AJEITAKI
 * 
 * Sistema de envio de notificações via WhatsApp
 * Suporta Twilio e Zenvia
 */

// ===========================
// 📋 TIPOS E INTERFACES
// ===========================

export interface WhatsAppMessage {
  to: string; // Número no formato: 5511999999999 (código do país + DDD + número)
  message: string;
  template?: string; // Nome do template (se usar templates)
  variables?: Record<string, string>; // Variáveis para templates
}

export interface WhatsAppConfig {
  provider: 'twilio' | 'zenvia';
  apiKey?: string;
  apiSecret?: string;
  accountSid?: string; // Twilio
  authToken?: string; // Twilio
  from?: string; // Número remetente
}

// ===========================
// 🔥 FUNÇÕES PRINCIPAIS
// ===========================

/**
 * Enviar mensagem via WhatsApp
 */
export async function sendWhatsAppMessage(message: WhatsAppMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    // Verificar se WhatsApp está configurado
    const config = getWhatsAppConfig();
    if (!config || !config.provider) {
      return {
        success: false,
        error: 'WhatsApp não configurado. Configure as variáveis de ambiente.',
      };
    }

    // Chamar API route
    const response = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Erro ao enviar mensagem WhatsApp',
      };
    }

    return {
      success: true,
      messageId: data.messageId,
    };
  } catch (error: any) {
    console.error('❌ Erro ao enviar mensagem WhatsApp:', error);
    return {
      success: false,
      error: error.message || 'Erro desconhecido',
    };
  }
}

/**
 * Obter configuração do WhatsApp
 */
function getWhatsAppConfig(): WhatsAppConfig | null {
  const provider = (process.env.NEXT_PUBLIC_WHATSAPP_PROVIDER || 'twilio') as 'twilio' | 'zenvia';
  
  if (provider === 'twilio') {
    return {
      provider: 'twilio',
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      from: process.env.TWILIO_WHATSAPP_FROM,
    };
  } else if (provider === 'zenvia') {
    return {
      provider: 'zenvia',
      apiKey: process.env.ZENVIA_API_KEY,
      apiSecret: process.env.ZENVIA_API_SECRET,
      from: process.env.ZENVIA_WHATSAPP_FROM,
    };
  }

  return null;
}

/**
 * Enviar notificação crítica via WhatsApp
 */
export async function sendCriticalWhatsAppNotification(
  phoneNumber: string,
  type: 'service_scheduled' | 'service_started' | 'service_completed' | 'payment_received' | 'dispute_opened',
  data: Record<string, any>
): Promise<boolean> {
  try {
    // Formatar número (remover caracteres não numéricos e adicionar código do país se necessário)
    const formattedNumber = formatPhoneNumber(phoneNumber);
    
    if (!formattedNumber) {
      console.error('❌ Número de telefone inválido:', phoneNumber);
      return false;
    }

    // Obter template de mensagem
    const message = getWhatsAppTemplate(type, data);

    const result = await sendWhatsAppMessage({
      to: formattedNumber,
      message: message,
    });

    if (result.success) {
      console.log('✅ Notificação WhatsApp enviada:', formattedNumber);
      return true;
    } else {
      console.error('❌ Erro ao enviar notificação WhatsApp:', result.error);
      return false;
    }
  } catch (error) {
    console.error('❌ Erro ao enviar notificação crítica WhatsApp:', error);
    return false;
  }
}

/**
 * Formatar número de telefone para formato internacional
 */
function formatPhoneNumber(phone: string): string | null {
  if (!phone) return null;

  // Remover caracteres não numéricos
  const cleaned = phone.replace(/\D/g, '');

  // Se já começa com código do país (55 para Brasil), retornar
  if (cleaned.startsWith('55') && cleaned.length >= 12) {
    return cleaned;
  }

  // Se começa com 0, remover
  const withoutZero = cleaned.startsWith('0') ? cleaned.substring(1) : cleaned;

  // Adicionar código do país Brasil (55) se não tiver
  if (withoutZero.length >= 10 && withoutZero.length <= 11) {
    return `55${withoutZero}`;
  }

  return null;
}

/**
 * Obter template de mensagem WhatsApp
 */
function getWhatsAppTemplate(type: string, data: Record<string, any>): string {
  const templates: Record<string, (data: Record<string, any>) => string> = {
    service_scheduled: (d) => 
      `🔔 *AjeitaKi - Serviço Agendado*\n\n` +
      `Olá! Seu serviço foi agendado com sucesso.\n\n` +
      `📋 *Detalhes:*\n` +
      `• Serviço: ${d.serviceTitle || 'N/A'}\n` +
      `• Data: ${d.date || 'N/A'}\n` +
      `• Horário: ${d.time || 'N/A'}\n` +
      `• Profissional: ${d.professionalName || 'N/A'}\n\n` +
      `Acompanhe o status em: ${d.link || 'https://ajeitaki.com'}`,

    service_started: (d) =>
      `✅ *AjeitaKi - Serviço Iniciado*\n\n` +
      `O profissional ${d.professionalName || 'N/A'} iniciou o serviço "${d.serviceTitle || 'N/A'}".\n\n` +
      `Acompanhe o progresso em: ${d.link || 'https://ajeitaki.com'}`,

    service_completed: (d) =>
      `🎉 *AjeitaKi - Serviço Concluído*\n\n` +
      `Seu serviço "${d.serviceTitle || 'N/A'}" foi concluído!\n\n` +
      `Por favor, confirme a conclusão no app para liberar o pagamento.\n\n` +
      `Acesse: ${d.link || 'https://ajeitaki.com'}`,

    payment_received: (d) =>
      `💰 *AjeitaKi - Pagamento Recebido*\n\n` +
      `Você recebeu R$ ${d.amount?.toFixed(2) || '0,00'} pelo serviço "${d.serviceTitle || 'N/A'}".\n\n` +
      `O valor já está disponível na sua carteira.\n\n` +
      `Acesse: ${d.link || 'https://ajeitaki.com'}`,

    dispute_opened: (d) =>
      `⚠️ *AjeitaKi - Disputa Aberta*\n\n` +
      `Uma disputa foi aberta para o serviço "${d.serviceTitle || 'N/A'}".\n\n` +
      `Motivo: ${d.reason || 'N/A'}\n\n` +
      `Nossa equipe analisará e entrará em contato em breve.\n\n` +
      `Acompanhe: ${d.link || 'https://ajeitaki.com'}`,
  };

  const template = templates[type];
  if (!template) {
    return `🔔 *AjeitaKi*\n\n${data.message || 'Você tem uma nova notificação no AjeitaKi.'}\n\nAcesse: ${data.link || 'https://ajeitaki.com'}`;
  }

  return template(data);
}

/**
 * Verificar se WhatsApp está configurado
 */
export function isWhatsAppConfigured(): boolean {
  const config = getWhatsAppConfig();
  return !!config && (
    (config.provider === 'twilio' && !!config.accountSid && !!config.authToken) ||
    (config.provider === 'zenvia' && !!config.apiKey && !!config.apiSecret)
  );
}




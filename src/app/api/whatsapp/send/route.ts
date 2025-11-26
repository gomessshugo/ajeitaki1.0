import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route para enviar mensagem via WhatsApp
 * 
 * Suporta Twilio e Zenvia
 */

interface WhatsAppMessage {
  to: string;
  message: string;
  template?: string;
  variables?: Record<string, string>;
}

export async function POST(request: NextRequest) {
  try {
    const { to, message, template, variables }: WhatsAppMessage = await request.json();

    if (!to || !message) {
      return NextResponse.json(
        { error: 'Número de telefone e mensagem são obrigatórios' },
        { status: 400 }
      );
    }

    // Obter configuração
    const provider = process.env.NEXT_PUBLIC_WHATSAPP_PROVIDER || 'twilio';
    
    let result;
    
    if (provider === 'twilio') {
      result = await sendViaTwilio(to, message);
    } else if (provider === 'zenvia') {
      result = await sendViaZenvia(to, message, template, variables);
    } else {
      return NextResponse.json(
        { error: 'Provedor WhatsApp não configurado' },
        { status: 400 }
      );
    }

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Erro ao enviar mensagem' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
    });
  } catch (error: any) {
    console.error('❌ Erro ao enviar mensagem WhatsApp:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao processar solicitação' },
      { status: 500 }
    );
  }
}

/**
 * Enviar via Twilio
 */
async function sendViaTwilio(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886'; // Twilio sandbox

    if (!accountSid || !authToken) {
      return {
        success: false,
        error: 'Twilio não configurado. Configure TWILIO_ACCOUNT_SID e TWILIO_AUTH_TOKEN',
      };
    }

    // Formatar URL da API Twilio
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    // Criar form data
    const formData = new URLSearchParams();
    formData.append('From', from);
    formData.append('To', `whatsapp:${to}`);
    formData.append('Body', message);

    // Fazer requisição
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Erro Twilio:', data);
      return {
        success: false,
        error: data.message || 'Erro ao enviar via Twilio',
      };
    }

    return {
      success: true,
      messageId: data.sid,
    };
  } catch (error: any) {
    console.error('❌ Erro ao enviar via Twilio:', error);
    return {
      success: false,
      error: error.message || 'Erro desconhecido',
    };
  }
}

/**
 * Enviar via Zenvia
 */
async function sendViaZenvia(
  to: string,
  message: string,
  template?: string,
  variables?: Record<string, string>
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const apiKey = process.env.ZENVIA_API_KEY;
    const apiSecret = process.env.ZENVIA_API_SECRET;
    const from = process.env.ZENVIA_WHATSAPP_FROM;

    if (!apiKey || !apiSecret) {
      return {
        success: false,
        error: 'Zenvia não configurado. Configure ZENVIA_API_KEY e ZENVIA_API_SECRET',
      };
    }

    // Criar autenticação básica
    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');

    // Preparar payload
    const payload: any = {
      from: from || 'AjeitaKi',
      to: to,
      contents: [
        {
          type: 'text',
          text: message,
        },
      ],
    };

    // Se usar template
    if (template && variables) {
      payload.contents = [
        {
          type: 'template',
          templateId: template,
          fields: variables,
        },
      ];
    }

    // Fazer requisição
    const response = await fetch('https://api.zenvia.com/v2/channels/whatsapp/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Erro Zenvia:', data);
      return {
        success: false,
        error: data.message || 'Erro ao enviar via Zenvia',
      };
    }

    return {
      success: true,
      messageId: data.id,
    };
  } catch (error: any) {
    console.error('❌ Erro ao enviar via Zenvia:', error);
    return {
      success: false,
      error: error.message || 'Erro desconhecido',
    };
  }
}




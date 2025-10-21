// Configurações de segurança para produção
import { NextRequest, NextResponse } from 'next/server';

// Configurações de CSP (Content Security Policy)
export const CSP_POLICY = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.google-analytics.com https://www.googletagmanager.com https://js.stripe.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data: https: blob:;
  connect-src 'self' https://api.stripe.com https://www.google-analytics.com https://firestore.googleapis.com https://nominatim.openstreetmap.org;
  frame-src 'self' https://js.stripe.com;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests;
`.replace(/\s+/g, ' ').trim();

// Headers de segurança
export const SECURITY_HEADERS = {
  // Previne ataques XSS
  'X-XSS-Protection': '1; mode=block',
  
  // Previne clickjacking
  'X-Frame-Options': 'DENY',
  
  // Previne MIME type sniffing
  'X-Content-Type-Options': 'nosniff',
  
  // Força HTTPS
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  
  // Política de referrer
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  
  // Política de permissões
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self), payment=(self)',
  
  // Content Security Policy
  'Content-Security-Policy': CSP_POLICY,
};

// Validação e sanitização de dados
export class SecurityUtils {
  // Sanitizar HTML para prevenir XSS
  static sanitizeHtml(html: string): string {
    return html
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  // Validar e sanitizar entrada de usuário
  static sanitizeInput(input: string): string {
    return input
      .trim()
      .replace(/[<>]/g, '') // Remove < e >
      .slice(0, 1000); // Limita tamanho
  }

  // Validar email
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 254;
  }

  // Validar telefone brasileiro
  static isValidPhone(phone: string): boolean {
    const phoneRegex = /^\(?[1-9]{2}\)?\s?[9]?[0-9]{4}-?[0-9]{4}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }

  // Validar CEP
  static isValidCEP(cep: string): boolean {
    const cepRegex = /^[0-9]{5}-?[0-9]{3}$/;
    return cepRegex.test(cep);
  }

  // Gerar hash seguro para senhas
  static async hashPassword(password: string): Promise<string> {
    if (typeof window !== 'undefined') {
      // Cliente: usar Web Crypto API
      const encoder = new TextEncoder();
      const data = encoder.encode(password);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } else {
      // Servidor: usar Node.js crypto
      const crypto = require('crypto');
      return crypto.createHash('sha256').update(password).digest('hex');
    }
  }

  // Validar força da senha
  static validatePasswordStrength(password: string): {
    isValid: boolean;
    errors: string[];
    score: number;
  } {
    const errors: string[] = [];
    let score = 0;

    if (password.length < 8) {
      errors.push('Senha deve ter pelo menos 8 caracteres');
    } else {
      score += 1;
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Senha deve conter pelo menos uma letra minúscula');
    } else {
      score += 1;
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Senha deve conter pelo menos uma letra maiúscula');
    } else {
      score += 1;
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Senha deve conter pelo menos um número');
    } else {
      score += 1;
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
      errors.push('Senha deve conter pelo menos um caractere especial');
    } else {
      score += 1;
    }

    return {
      isValid: errors.length === 0,
      errors,
      score,
    };
  }

  // Rate limiting
  private static rateLimitMap = new Map<string, { count: number; resetTime: number }>();

  static checkRateLimit(
    identifier: string,
    maxRequests: number = 100,
    windowMs: number = 15 * 60 * 1000 // 15 minutos
  ): { allowed: boolean; remainingRequests: number; resetTime: number } {
    const now = Date.now();
    const record = this.rateLimitMap.get(identifier);

    if (!record || now > record.resetTime) {
      // Primeiro request ou janela expirou
      const resetTime = now + windowMs;
      this.rateLimitMap.set(identifier, { count: 1, resetTime });
      return { allowed: true, remainingRequests: maxRequests - 1, resetTime };
    }

    if (record.count >= maxRequests) {
      // Limite excedido
      return { allowed: false, remainingRequests: 0, resetTime: record.resetTime };
    }

    // Incrementar contador
    record.count++;
    this.rateLimitMap.set(identifier, record);
    
    return {
      allowed: true,
      remainingRequests: maxRequests - record.count,
      resetTime: record.resetTime,
    };
  }

  // Validar CSRF token
  static generateCSRFToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  static validateCSRFToken(token: string, sessionToken: string): boolean {
    return token === sessionToken && token.length === 64;
  }

  // Detectar tentativas de SQL injection
  static detectSQLInjection(input: string): boolean {
    const sqlPatterns = [
      /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute)\b)/i,
      /(--|\/\*|\*\/|;|'|")/,
      /(\b(or|and)\s+\w+\s*=\s*\w+)/i,
    ];

    return sqlPatterns.some(pattern => pattern.test(input));
  }

  // Validar upload de arquivo
  static validateFileUpload(file: File): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
      'text/plain',
    ];

    if (file.size > maxSize) {
      errors.push('Arquivo muito grande (máximo 10MB)');
    }

    if (!allowedTypes.includes(file.type)) {
      errors.push('Tipo de arquivo não permitido');
    }

    // Verificar extensão do arquivo
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.txt'];
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
    
    if (!allowedExtensions.includes(fileExtension)) {
      errors.push('Extensão de arquivo não permitida');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Limpar dados sensíveis de logs
  static sanitizeLogData(data: any): any {
    const sensitiveFields = ['password', 'token', 'apiKey', 'secret', 'authorization'];
    
    if (typeof data !== 'object' || data === null) {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map(item => this.sanitizeLogData(item));
    }

    const sanitized = { ...data };
    
    for (const key in sanitized) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof sanitized[key] === 'object') {
        sanitized[key] = this.sanitizeLogData(sanitized[key]);
      }
    }

    return sanitized;
  }
}

// Middleware de segurança para Next.js
export function securityMiddleware(request: NextRequest) {
  const response = NextResponse.next();

  // Adicionar headers de segurança
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  // Rate limiting por IP
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const rateLimit = SecurityUtils.checkRateLimit(`ip:${ip}`, 100, 15 * 60 * 1000);
  
  if (!rateLimit.allowed) {
    return new NextResponse('Rate limit exceeded', {
      status: 429,
      headers: {
        'X-RateLimit-Limit': '100',
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': rateLimit.resetTime.toString(),
      },
    });
  }

  // Detectar tentativas de SQL injection na query string
  const url = new URL(request.url);
  const queryString = url.search;
  
  if (SecurityUtils.detectSQLInjection(queryString)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  return response;
}

// Configuração de ambiente segura
export const SECURE_ENV_CONFIG = {
  // Validar variáveis de ambiente necessárias
  required: [
    'NEXTAUTH_SECRET',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_PRIVATE_KEY',
    'STRIPE_SECRET_KEY',
  ],
  
  // Validar configurações de produção
  validateProductionConfig(): string[] {
    const errors: string[] = [];
    
    if (process.env.NODE_ENV === 'production') {
      if (!process.env.NEXTAUTH_URL?.startsWith('https://')) {
        errors.push('NEXTAUTH_URL deve usar HTTPS em produção');
      }
      
      if (!process.env.NEXTAUTH_SECRET || process.env.NEXTAUTH_SECRET.length < 32) {
        errors.push('NEXTAUTH_SECRET deve ter pelo menos 32 caracteres');
      }
      
      if (!process.env.FIREBASE_PRIVATE_KEY) {
        errors.push('FIREBASE_PRIVATE_KEY é obrigatório em produção');
      }
    }
    
    return errors;
  },
};

export default SecurityUtils;

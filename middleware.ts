import { NextRequest, NextResponse } from 'next/server';
import { securityMiddleware } from '@/services/security';

export function middleware(request: NextRequest) {
  // Aplicar segurança em todas as rotas
  const response = securityMiddleware(request);
  
  // Se a resposta é um erro de rate limit ou segurança, retornar imediatamente
  if (response.status !== 200) {
    return response;
  }

  // Log de requests (apenas em desenvolvimento)
  if (process.env.NODE_ENV === 'development') {
    console.log(`${request.method} ${request.url}`);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};

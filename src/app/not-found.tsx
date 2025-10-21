'use client';

import Link from 'next/link';
import { Home, Search, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
      <div className="max-w-md w-full text-center px-6">
        <div className="mb-8">
          <div className="text-6xl font-bold text-orange-500 mb-4">404</div>
          <h1 className="text-2xl font-bold text-white mb-2">
            Página não encontrada
          </h1>
          <p className="text-gray-400">
            A página que você está procurando não existe ou foi movida.
          </p>
        </div>

        <div className="space-y-4">
          <Link 
            href="/"
            className="flex items-center justify-center space-x-2 bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 transition-colors"
          >
            <Home className="w-5 h-5" />
            <span>Ir para início</span>
          </Link>
          
          <Link 
            href="/search"
            className="flex items-center justify-center space-x-2 bg-gray-700 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors"
          >
            <Search className="w-5 h-5" />
            <span>Buscar profissionais</span>
          </Link>
          
          <button 
            onClick={() => window.history.back()}
            className="flex items-center justify-center space-x-2 text-gray-400 hover:text-white transition-colors w-full py-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar à página anterior</span>
          </button>
        </div>
      </div>
    </div>
  );
}

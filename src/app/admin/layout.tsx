'use client';

import { useRouter } from 'next/navigation';
import { 
  Home, BarChart3, Users, Award, Settings, LogOut,
  Shield, User
} from 'lucide-react';
import Link from 'next/link';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const handleLogout = async () => {
    router.push('/admin/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      {/* Header */}
      <header className="bg-gray-900/95 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
        <div className="px-4 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Logo e título */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-red-500 to-orange-600 rounded-lg">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">AjeitaKi Admin</h1>
                  <p className="text-gray-400 text-sm">Painel Administrativo</p>
                </div>
              </div>
            </div>

            {/* Controles do header */}
            <div className="flex items-center space-x-4">
              {/* Perfil do usuário */}
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-white" />
                </div>
                <div className="hidden sm:block">
                  <p className="text-white text-sm font-medium">admin@ajeitaki.com</p>
                  <p className="text-gray-400 text-xs">Administrador</p>
                </div>
              </div>

              {/* Botão de logout */}
              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                title="Sair"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1">
        <main className="min-h-screen pb-20">
          {children}
        </main>
      </div>

        {/* Menu fixo no rodapé */}
        <div className="fixed bottom-0 left-0 right-0 z-50">
          <div className="bg-gray-900/95 backdrop-blur-sm border-t border-gray-800">
            <div className="grid grid-cols-5 h-16">
              <Link href="/admin" className="flex flex-col items-center justify-center text-gray-400 hover:text-orange-400 transition-colors">
                <Home className="h-5 w-5 mb-1" />
                <span className="text-xs">Dashboard</span>
              </Link>
              <Link href="/admin/analytics" className="flex flex-col items-center justify-center text-gray-400 hover:text-green-400 transition-colors">
                <BarChart3 className="h-5 w-5 mb-1" />
                <span className="text-xs">Analytics</span>
              </Link>
              <Link href="/admin/users" className="flex flex-col items-center justify-center text-gray-400 hover:text-purple-400 transition-colors">
                <Users className="h-5 w-5 mb-1" />
                <span className="text-xs">Usuários</span>
              </Link>
              <Link href="/admin/professionals" className="flex flex-col items-center justify-center text-gray-400 hover:text-yellow-400 transition-colors">
                <Award className="h-5 w-5 mb-1" />
                <span className="text-xs">Profissionais</span>
              </Link>
              <Link href="/admin/settings" className="flex flex-col items-center justify-center text-gray-400 hover:text-gray-300 transition-colors">
                <Settings className="h-5 w-5 mb-1" />
                <span className="text-xs">Config</span>
              </Link>
            </div>
          </div>
        </div>
    </div>
  );
}
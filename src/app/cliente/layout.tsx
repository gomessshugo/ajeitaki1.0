'use client';

import { AuthProvider } from '@/context/AuthContext';
import BottomNav from '@/components/BottomNav';

export default function ClienteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 pb-24">
        {children}
        <BottomNav />
      </div>
    </AuthProvider>
  );
}

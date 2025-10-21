'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db } from '@/lib/firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Briefcase, Award, Settings, LogOut, Sun, Moon, Clock, DollarSign,
  MapPin, CheckCircle, XCircle, Eye, User
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';

interface Job {
  id: string;
  title: string;
  description: string;
  clientName: string;
  status: string;
  budget: number;
  createdAt: any;
}

export default function ProfessionalJobsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'service_requests'),
      where('professionalId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const jobsList: Job[] = [];
      querySnapshot.forEach((doc) => {
        jobsList.push({ id: doc.id, ...doc.data() } as Job);
      });
      setJobs(jobsList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const filteredJobs = jobs.filter(job => {
    if (filter === 'all') return true;
    if (filter === 'active') return job.status === 'accepted' || job.status === 'in_progress';
    if (filter === 'completed') return job.status === 'completed';
    return true;
  });

  const getStatusBadge = (status: string) => {
    const styles = {
      accepted: 'bg-[var(--primary-orange)]/20 text-[var(--primary-orange)] border-[var(--primary-orange)]/30',
      in_progress: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      completed: 'bg-green-500/20 text-green-400 border-green-500/30',
      cancelled: 'bg-red-500/20 text-red-400 border-red-500/30'
    };

    const labels = {
      accepted: 'Aceito',
      in_progress: 'Em Andamento',
      completed: 'Concluído',
      cancelled: 'Cancelado'
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${styles[status as keyof typeof styles] || 'bg-gray-500/20 text-gray-400'}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  return (
    <div className="layout-professional min-h-screen pb-24">
      {/* Header */}
      <header className="border-b border-[var(--primary-orange)]/30 bg-neutral-black/95 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/professional/dashboard" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Award className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg sm:text-xl font-bold text-white">AjeitaKi Pro</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Profissional</p>
              </div>
              <div className="sm:hidden">
                <h1 className="text-lg font-bold text-white">AjeitaKi Pro</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg transition-all duration-300 text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>

              <Link href="/professional/settings" className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors">
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className="text-gray-400 hover:text-[var(--primary-orange)] p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/10 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-[var(--primary-orange)]/20 rounded-xl">
                  <Briefcase className="h-6 w-6 text-[var(--primary-orange)]" />
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white">
                  Meus Trabalhos
                </h1>
              </div>
              <p className="text-sm sm:text-base text-gray-400">
                Gerencie seus trabalhos aceitos
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'active', label: 'Ativos' },
            { id: 'completed', label: 'Concluídos' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id as any)}
              className={`px-4 py-2 rounded-lg font-semibold whitespace-nowrap transition-all ${
                filter === f.id
                  ? 'bg-[var(--primary-orange)] text-white'
                  : 'bg-neutral-black-light/50 text-gray-400 hover:text-white border border-[var(--primary-orange)]/30'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 text-center">
            <p className="text-2xl font-black text-white">{jobs.length}</p>
            <p className="text-xs text-gray-400 mt-1">Total</p>
          </div>
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 text-center">
            <p className="text-2xl font-black text-white">
              {jobs.filter(j => j.status === 'accepted' || j.status === 'in_progress').length}
            </p>
            <p className="text-xs text-gray-400 mt-1">Ativos</p>
          </div>
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 text-center">
            <p className="text-2xl font-black text-white">
              {jobs.filter(j => j.status === 'completed').length}
            </p>
            <p className="text-xs text-gray-400 mt-1">Concluídos</p>
          </div>
        </div>

        {/* Jobs List */}
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full mx-auto"></div>
              <p className="mt-4 text-gray-400">Carregando trabalhos...</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-12 text-center">
              <Briefcase className="h-16 w-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">Nenhum trabalho encontrado</h3>
              <p className="text-gray-400">Aceite trabalhos no dashboard</p>
            </div>
          ) : (
            filteredJobs.map((job) => (
              <div
                key={job.id}
                className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60 rounded-xl p-6 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg">
                        <Briefcase className="h-5 w-5 text-[var(--primary-orange)]" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-white mb-1">
                          {job.title}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                          <User className="h-3 w-3" />
                          <span>{job.clientName}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-gray-300 mb-4">
                      {job.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-[var(--primary-orange)]" />
                        <span className="text-sm font-semibold text-white">
                          R$ {job.budget}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-400">
                          {job.createdAt?.toDate?.()?.toLocaleDateString?.('pt-BR') || 'Data indisponível'}
                        </span>
                      </div>

                      {getStatusBadge(job.status)}
                    </div>
                  </div>

                  <Link
                    href={`/professional/jobs/${job.id}`}
                    className="flex items-center gap-2 px-4 py-2 bg-neutral-black-light/50 border border-[var(--primary-orange)]/50 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/10 rounded-lg transition-all"
                  >
                    <Eye className="h-4 w-4" />
                    <span className="font-semibold">Ver Detalhes</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <ProfessionalBottomNav />
    </div>
  );
}


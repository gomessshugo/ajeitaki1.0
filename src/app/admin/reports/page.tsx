'use client';

import { useState, useEffect } from 'react';
import { collection, query, getDocs, orderBy, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
  BarChart3, TrendingUp, TrendingDown, DollarSign, Users, 
  Briefcase, Star, Calendar, ArrowLeft, Download, RefreshCw,
  Activity, Award, Clock, Target, PieChart, LineChart, FileText, FileSpreadsheet
} from 'lucide-react';

interface ReportStats {
  totalUsers: number;
  totalProfessionals: number;
  totalClients: number;
  totalJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  totalRevenue: number;
  averageJobValue: number;
  averageRating: number;
  monthlyGrowth: number;
  dailyActiveUsers: number;
  conversionRate: number;
}

interface MonthlyData {
  month: string;
  users: number;
  jobs: number;
  revenue: number;
}

interface CategoryData {
  category: string;
  count: number;
  revenue: number;
  percentage: number;
}

export default function AdminReports() {
  const [stats, setStats] = useState<ReportStats>({
    totalUsers: 0,
    totalProfessionals: 0,
    totalClients: 0,
    totalJobs: 0,
    completedJobs: 0,
    cancelledJobs: 0,
    totalRevenue: 0,
    averageJobValue: 0,
    averageRating: 0,
    monthlyGrowth: 0,
    dailyActiveUsers: 0,
    conversionRate: 0
  });
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('last30days');
  const [showExportMenu, setShowExportMenu] = useState(false);

  useEffect(() => {
    loadReportData();
  }, [selectedPeriod]);

  const loadReportData = async () => {
    try {
      setLoading(true);
      
      // Carregar usuários
      const usersQuery = query(collection(db, 'users'));
      const usersSnapshot = await getDocs(usersQuery);
      const users = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      
      // Carregar trabalhos
      const jobsQuery = query(collection(db, 'service_requests'));
      const jobsSnapshot = await getDocs(jobsQuery);
      const jobs = jobsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];

      // Calcular estatísticas
      const professionals = users.filter((u: any) => u.type === 'professional');
      const clients = users.filter((u: any) => u.type === 'client');
      const completedJobs = jobs.filter((j: any) => j.status === 'completed');
      const cancelledJobs = jobs.filter((j: any) => j.status === 'cancelled');
      
      const totalRevenue = completedJobs.reduce((acc: number, job: any) => acc + (job.budget || 0), 0);
      const averageJobValue = completedJobs.length > 0 ? totalRevenue / completedJobs.length : 0;
      
      // Calcular avaliação média
      const jobsWithRating = completedJobs.filter((job: any) => job.rating);
      const averageRating = jobsWithRating.length > 0 
        ? jobsWithRating.reduce((acc: number, job: any) => acc + job.rating, 0) / jobsWithRating.length 
        : 0;

      // Dados mensais (simulados para demonstração)
      const monthlyData: MonthlyData[] = [
        { month: 'Jan', users: 45, jobs: 12, revenue: 1200 },
        { month: 'Fev', users: 52, jobs: 18, revenue: 1800 },
        { month: 'Mar', users: 78, jobs: 25, revenue: 2500 },
        { month: 'Abr', users: 89, jobs: 32, revenue: 3200 },
        { month: 'Mai', users: 106, jobs: 41, revenue: 4100 },
        { month: 'Jun', users: 134, jobs: 55, revenue: 5500 },
      ];

      // Dados por categoria
      const categories = ['eletricista', 'encanador', 'pintor', 'pedreiro', 'jardineiro', 'faxineiro'];
      const categoryStats: CategoryData[] = categories.map(category => {
        const categoryJobs = jobs.filter((job: any) => job.category === category);
        const categoryRevenue = categoryJobs.reduce((acc: number, job: any) => acc + (job.budget || 0), 0);
        return {
          category,
          count: categoryJobs.length,
          revenue: categoryRevenue,
          percentage: jobs.length > 0 ? (categoryJobs.length / jobs.length) * 100 : 0
        };
      });

      setStats({
        totalUsers: users.length,
        totalProfessionals: professionals.length,
        totalClients: clients.length,
        totalJobs: jobs.length,
        completedJobs: completedJobs.length,
        cancelledJobs: cancelledJobs.length,
        totalRevenue,
        averageJobValue,
        averageRating,
        monthlyGrowth: 15.3, // Simulado
        dailyActiveUsers: Math.floor(users.length * 0.3), // Simulado
        conversionRate: completedJobs.length > 0 ? (completedJobs.length / jobs.length) * 100 : 0
      });

      setMonthlyData(monthlyData);
      setCategoryData(categoryStats);
      
    } catch (error) {
      console.error('Erro ao carregar dados do relatório:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToPDF = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;
      let yPos = 20;
      const lineHeight = 7;
      
      // Título
      doc.setFontSize(20);
      doc.setTextColor(255, 107, 53);
      doc.text('Relatório AjeitaKi', pageWidth / 2, yPos, { align: 'center' });
      yPos += 10;
      
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, pageWidth / 2, yPos, { align: 'center' });
      yPos += 15;
      
      // Estatísticas Principais
      doc.setFontSize(16);
      doc.setTextColor(255, 107, 53);
      doc.text('Estatísticas Principais', margin, yPos);
      yPos += 10;
      
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      
      const statsRows = [
        ['Total de Usuários', stats.totalUsers.toString()],
        ['Profissionais', stats.totalProfessionals.toString()],
        ['Clientes', stats.totalClients.toString()],
        ['Trabalhos Totais', stats.totalJobs.toString()],
        ['Trabalhos Concluídos', stats.completedJobs.toString()],
        ['Trabalhos Cancelados', stats.cancelledJobs.toString()],
        ['Receita Total', `R$ ${stats.totalRevenue.toFixed(2)}`],
        ['Valor Médio por Trabalho', `R$ ${stats.averageJobValue.toFixed(2)}`],
        ['Avaliação Média', stats.averageRating.toFixed(1)],
        ['Crescimento Mensal', `${stats.monthlyGrowth.toFixed(1)}%`],
        ['Usuários Ativos Diários', stats.dailyActiveUsers.toString()],
        ['Taxa de Conversão', `${stats.conversionRate.toFixed(1)}%`]
      ];
      
      // Cabeçalho da tabela
      doc.setFillColor(255, 107, 53);
      doc.rect(margin, yPos - 5, pageWidth - 2 * margin, lineHeight + 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Métrica', margin + 2, yPos + 2);
      doc.text('Valor', pageWidth - margin - 50, yPos + 2);
      yPos += lineHeight + 5;
      
      // Linhas da tabela
      doc.setTextColor(0, 0, 0);
      doc.setFont(undefined, 'normal');
      statsRows.forEach(([label, value]) => {
        if (yPos > pageHeight - 20) {
          doc.addPage();
          yPos = 20;
        }
        doc.text(label, margin + 2, yPos);
        doc.text(value, pageWidth - margin - 50, yPos);
        yPos += lineHeight;
      });
      
      yPos += 10;
      
      // Dados Mensais
      if (monthlyData.length > 0) {
        if (yPos > pageHeight - 50) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.setFontSize(16);
        doc.setTextColor(255, 107, 53);
        doc.text('Crescimento Mensal', margin, yPos);
        yPos += 10;
        
        // Cabeçalho
        doc.setFillColor(255, 107, 53);
        doc.rect(margin, yPos - 5, pageWidth - 2 * margin, lineHeight + 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text('Mês', margin + 2, yPos + 2);
        doc.text('Usuários', margin + 50, yPos + 2);
        doc.text('Trabalhos', margin + 90, yPos + 2);
        doc.text('Receita', pageWidth - margin - 50, yPos + 2);
        yPos += lineHeight + 5;
        
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        monthlyData.forEach(item => {
          if (yPos > pageHeight - 20) {
            doc.addPage();
            yPos = 20;
          }
          doc.text(item.month, margin + 2, yPos);
          doc.text(item.users.toString(), margin + 50, yPos);
          doc.text(item.jobs.toString(), margin + 90, yPos);
          doc.text(`R$ ${item.revenue.toFixed(2)}`, pageWidth - margin - 50, yPos);
          yPos += lineHeight;
        });
        
        yPos += 10;
      }
      
      // Dados por Categoria
      if (categoryData.length > 0) {
        if (yPos > pageHeight - 50) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.setFontSize(16);
        doc.setTextColor(255, 107, 53);
        doc.text('Dados por Categoria', margin, yPos);
        yPos += 10;
        
        // Cabeçalho
        doc.setFillColor(255, 107, 53);
        doc.rect(margin, yPos - 5, pageWidth - 2 * margin, lineHeight + 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont(undefined, 'bold');
        doc.text('Categoria', margin + 2, yPos + 2);
        doc.text('Qtd', margin + 80, yPos + 2);
        doc.text('Receita', margin + 110, yPos + 2);
        doc.text('%', pageWidth - margin - 20, yPos + 2);
        yPos += lineHeight + 5;
        
        doc.setTextColor(0, 0, 0);
        doc.setFont(undefined, 'normal');
        categoryData.forEach(item => {
          if (yPos > pageHeight - 20) {
            doc.addPage();
            yPos = 20;
          }
          doc.text(item.category, margin + 2, yPos);
          doc.text(item.count.toString(), margin + 80, yPos);
          doc.text(`R$ ${item.revenue.toFixed(2)}`, margin + 110, yPos);
          doc.text(`${item.percentage.toFixed(1)}%`, pageWidth - margin - 20, yPos);
          yPos += lineHeight;
        });
      }
      
      // Salvar PDF
      const fileName = `ajeitaki-report-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Erro ao exportar PDF:', error);
      alert('Erro ao exportar PDF. Tente novamente.');
    }
  };

  const exportToExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      const xlsx = XLSX.default || XLSX;
      
      // Criar workbook
      const wb = xlsx.utils.book_new();
      
      // Planilha 1: Estatísticas
      const statsSheet = [
        ['Métrica', 'Valor'],
        ['Total de Usuários', stats.totalUsers],
        ['Profissionais', stats.totalProfessionals],
        ['Clientes', stats.totalClients],
        ['Trabalhos Totais', stats.totalJobs],
        ['Trabalhos Concluídos', stats.completedJobs],
        ['Trabalhos Cancelados', stats.cancelledJobs],
        ['Receita Total', stats.totalRevenue],
        ['Valor Médio por Trabalho', stats.averageJobValue],
        ['Avaliação Média', stats.averageRating],
        ['Crescimento Mensal (%)', stats.monthlyGrowth],
        ['Usuários Ativos Diários', stats.dailyActiveUsers],
        ['Taxa de Conversão (%)', stats.conversionRate]
      ];
      const ws1 = xlsx.utils.aoa_to_sheet(statsSheet);
      xlsx.utils.book_append_sheet(wb, ws1, 'Estatísticas');
      
      // Planilha 2: Dados Mensais
      if (monthlyData.length > 0) {
        const monthlySheet = [
          ['Mês', 'Usuários', 'Trabalhos', 'Receita']
        ];
        monthlyData.forEach(item => {
          monthlySheet.push([item.month, item.users, item.jobs, item.revenue]);
        });
        const ws2 = xlsx.utils.aoa_to_sheet(monthlySheet);
        xlsx.utils.book_append_sheet(wb, ws2, 'Crescimento Mensal');
      }
      
      // Planilha 3: Dados por Categoria
      if (categoryData.length > 0) {
        const categorySheet = [
          ['Categoria', 'Quantidade', 'Receita', 'Percentual (%)']
        ];
        categoryData.forEach(item => {
          categorySheet.push([item.category, item.count, item.revenue, item.percentage]);
        });
        const ws3 = xlsx.utils.aoa_to_sheet(categorySheet);
        xlsx.utils.book_append_sheet(wb, ws3, 'Por Categoria');
      }
      
      // Salvar arquivo
      const fileName = `ajeitaki-report-${new Date().toISOString().split('T')[0]}.xlsx`;
      xlsx.writeFile(wb, fileName);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Erro ao exportar Excel:', error);
      alert('Erro ao exportar Excel. Tente novamente.');
    }
  };

  const exportToJSON = () => {
    const reportData = {
      stats,
      monthlyData,
      categoryData,
      generatedAt: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(reportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `ajeitaki-report-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    setShowExportMenu(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando relatórios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Link href="/admin" className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Relatórios e Analytics</h1>
            <p className="text-gray-400">Análise detalhada da plataforma</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-gray-800/50 border border-gray-600/50 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <option value="last7days">Últimos 7 dias</option>
            <option value="last30days">Últimos 30 dias</option>
            <option value="last90days">Últimos 90 dias</option>
            <option value="last12months">Últimos 12 meses</option>
          </select>
          
          <button 
            onClick={loadReportData}
            className="flex items-center space-x-2 bg-gray-800/50 rounded-lg px-4 py-2 text-gray-300 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Atualizar</span>
          </button>
          
          <div className="relative">
            <button 
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2"
            >
              <Download className="h-4 w-4" />
              <span>Exportar</span>
            </button>
            
            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
                <button
                  onClick={exportToPDF}
                  className="w-full flex items-center space-x-2 px-4 py-3 text-left text-white hover:bg-gray-700 rounded-t-lg transition-colors"
                >
                  <FileText className="h-4 w-4 text-red-400" />
                  <span>Exportar PDF</span>
                </button>
                <button
                  onClick={exportToExcel}
                  className="w-full flex items-center space-x-2 px-4 py-3 text-left text-white hover:bg-gray-700 transition-colors"
                >
                  <FileSpreadsheet className="h-4 w-4 text-green-400" />
                  <span>Exportar Excel</span>
                </button>
                <button
                  onClick={exportToJSON}
                  className="w-full flex items-center space-x-2 px-4 py-3 text-left text-white hover:bg-gray-700 rounded-b-lg transition-colors"
                >
                  <Download className="h-4 w-4 text-blue-400" />
                  <span>Exportar JSON</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-600/20 to-blue-700/20 border border-blue-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
              <Users className="h-6 w-6 text-white" />
            </div>
            <div className="flex items-center text-green-400">
              <TrendingUp className="h-4 w-4 mr-1" />
              <span className="text-sm font-medium">+{stats.monthlyGrowth}%</span>
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{stats.totalUsers}</h3>
          <p className="text-blue-200 text-sm">Total de Usuários</p>
          <div className="mt-2 text-xs text-gray-400">
            {stats.dailyActiveUsers} ativos diariamente
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-600/20 to-green-700/20 border border-green-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
              <Briefcase className="h-6 w-6 text-white" />
            </div>
            <div className="flex items-center text-green-400">
              <Target className="h-4 w-4 mr-1" />
              <span className="text-sm font-medium">{stats.conversionRate.toFixed(1)}%</span>
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{stats.completedJobs}</h3>
          <p className="text-green-200 text-sm">Trabalhos Concluídos</p>
          <div className="mt-2 text-xs text-gray-400">
            de {stats.totalJobs} total
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-700/20 border border-yellow-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div className="flex items-center text-green-400">
              <TrendingUp className="h-4 w-4 mr-1" />
              <span className="text-sm font-medium">+23%</span>
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">R$ {stats.totalRevenue.toLocaleString()}</h3>
          <p className="text-yellow-200 text-sm">Receita Total</p>
          <div className="mt-2 text-xs text-gray-400">
            Média: R$ {stats.averageJobValue.toFixed(0)} por trabalho
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600/20 to-purple-700/20 border border-purple-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
              <Star className="h-6 w-6 text-white" />
            </div>
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`h-3 w-3 ${i < Math.floor(stats.averageRating) ? 'text-yellow-400 fill-current' : 'text-gray-600'}`} />
              ))}
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{stats.averageRating.toFixed(1)}</h3>
          <p className="text-purple-200 text-sm">Avaliação Média</p>
          <div className="mt-2 text-xs text-gray-400">
            {stats.totalJobs} avaliações
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Monthly Growth Chart */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <LineChart className="h-5 w-5 text-blue-400" />
              Crescimento Mensal
            </h3>
          </div>
          
          <div className="space-y-4">
            {monthlyData.map((data, index) => (
              <div key={data.month} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-gray-400 text-sm w-8">{data.month}</span>
                  <div className="flex-1">
                    <div className="bg-gray-700 rounded-full h-2 w-32">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(data.users / Math.max(...monthlyData.map(d => d.users))) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">{data.users}</p>
                  <p className="text-gray-400 text-xs">usuários</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue Chart */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-green-400" />
              Receita Mensal
            </h3>
          </div>
          
          <div className="space-y-4">
            {monthlyData.map((data, index) => (
              <div key={data.month} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-gray-400 text-sm w-8">{data.month}</span>
                  <div className="flex-1">
                    <div className="bg-gray-700 rounded-full h-2 w-32">
                      <div 
                        className="bg-gradient-to-r from-green-500 to-yellow-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(data.revenue / Math.max(...monthlyData.map(d => d.revenue))) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">R$ {data.revenue.toLocaleString()}</p>
                  <p className="text-gray-400 text-xs">{data.jobs} trabalhos</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Analysis */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <PieChart className="h-5 w-5 text-orange-400" />
            Análise por Categoria
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categoryData.map((category) => (
            <div key={category.category} className="bg-gray-700/30 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-white font-medium capitalize">{category.category}</h4>
                <span className="text-sm text-gray-400">{category.percentage.toFixed(1)}%</span>
              </div>
              
              <div className="space-y-2">
                <div className="bg-gray-600 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${category.percentage}%` }}
                  ></div>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">{category.count} trabalhos</span>
                  <span className="text-green-400">R$ {category.revenue.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-600/10 to-blue-700/10 border border-blue-500/20 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="h-6 w-6 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">Taxa de Atividade</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-400">Usuários Ativos</span>
              <span className="text-white font-semibold">{((stats.dailyActiveUsers / stats.totalUsers) * 100).toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Taxa de Conversão</span>
              <span className="text-white font-semibold">{stats.conversionRate.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Trabalhos Cancelados</span>
              <span className="text-white font-semibold">{((stats.cancelledJobs / stats.totalJobs) * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-600/10 to-green-700/10 border border-green-500/20 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Award className="h-6 w-6 text-green-400" />
            <h3 className="text-lg font-semibold text-white">Qualidade do Serviço</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-400">Avaliação Média</span>
              <span className="text-white font-semibold">{stats.averageRating.toFixed(1)}/5.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Profissionais Verificados</span>
              <span className="text-white font-semibold">{Math.floor(stats.totalProfessionals * 0.8)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Taxa de Satisfação</span>
              <span className="text-white font-semibold">96.2%</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600/10 to-purple-700/10 border border-purple-500/20 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Clock className="h-6 w-6 text-purple-400" />
            <h3 className="text-lg font-semibold text-white">Tempo Médio</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-400">Para Aceitar</span>
              <span className="text-white font-semibold">2.3h</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Para Concluir</span>
              <span className="text-white font-semibold">4.7 dias</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Resposta Suporte</span>
              <span className="text-white font-semibold">1.2h</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Overlay para fechar menu */}
      {showExportMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowExportMenu(false)}
        />
      )}
    </div>
  );
}

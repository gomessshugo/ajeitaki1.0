'use client';

import { useState, useEffect, Suspense } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { geohashForLocation } from 'geofire-common';
import { ArrowLeft, Upload, MapPin, Plus, ChevronDown, Home, Zap, Paintbrush, Car, Laptop, Scissors, Camera, Shield, Heart, Wrench, Leaf, Package, Hammer, Sparkles, Truck } from 'lucide-react';
import Link from 'next/link';
import { useLocation } from '@/hooks/useLocation';
import { LocationRequest } from '@/components/LocationRequest';
import { createServiceRequest } from '@/lib/serviceIntegration';

function NovoServicoContent() {
  const { user } = useAuth();
  const { location } = useLocation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    budget: '',
    urgency: 'normal',
  });
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const categoryMap = {
    'reformas': 'Reformas e Construção',
    'eletrica': 'Elétrica e Eletrônica',
    'design': 'Design e Decoração',
    'automotivo': 'Serviços Automotivos',
    'tecnologia': 'Tecnologia e Informática',
    'beleza': 'Beleza e Bem-estar',
    'eventos': 'Eventos e Fotografia',
    'seguranca': 'Segurança e Monitoramento',
    'saude': 'Saúde e Cuidados'
  };

  const categories = [
    { name: 'Reformas e Construção', icon: Home, color: 'bg-blue-500', items: ['Pedreiro', 'Pintor', 'Eletricista', 'Encanador', 'Marceneiro', 'Gesseiro', 'Azulejista'] },
    { name: 'Elétrica e Eletrônica', icon: Zap, color: 'bg-yellow-500', items: ['Eletricista Residencial', 'Eletricista Industrial', 'Técnico em Eletrônicos', 'Instalação de Ar Condicionado'] },
    { name: 'Design e Decoração', icon: Paintbrush, color: 'bg-purple-500', items: ['Designer de Interiores', 'Decorador', 'Paisagista', 'Arquiteto'] },
    { name: 'Serviços Automotivos', icon: Car, color: 'bg-red-500', items: ['Mecânico', 'Funileiro', 'Eletricista Automotivo', 'Lavagem Detalhada'] },
    { name: 'Tecnologia e Informática', icon: Laptop, color: 'bg-indigo-500', items: ['Técnico em Informática', 'Desenvolvedor', 'Suporte Técnico', 'Instalação de Redes'] },
    { name: 'Beleza e Bem-estar', icon: Scissors, color: 'bg-pink-500', items: ['Cabeleireiro', 'Manicure', 'Esteticista', 'Massagista', 'Personal Trainer'] },
    { name: 'Eventos e Fotografia', icon: Camera, color: 'bg-green-500', items: ['Fotógrafo', 'Videomaker', 'DJ', 'Organizador de Eventos', 'Decoração de Festas'] },
    { name: 'Segurança e Monitoramento', icon: Shield, color: 'bg-gray-600', items: ['Instalação de Câmeras', 'Sistemas de Alarme', 'Porteiro Eletrônico', 'Cercas Elétricas'] },
    { name: 'Saúde e Cuidados', icon: Heart, color: 'bg-red-400', items: ['Enfermeiro', 'Fisioterapeuta', 'Cuidador', 'Nutricionista'] },
    { name: 'Limpeza e Organização', icon: Sparkles, color: 'bg-cyan-500', items: ['Limpeza Residencial', 'Limpeza Comercial', 'Organização de Ambientes', 'Limpeza Pós-Obra'] },
    { name: 'Jardinagem e Paisagismo', icon: Leaf, color: 'bg-green-600', items: ['Jardineiro', 'Paisagista', 'Poda de Árvores', 'Manutenção de Jardins'] },
    { name: 'Mudanças e Fretes', icon: Truck, color: 'bg-orange-500', items: ['Mudanças Residenciais', 'Mudanças Comerciais', 'Fretes', 'Carretos'] },
    { name: 'Montagem e Instalação', icon: Wrench, color: 'bg-teal-500', items: ['Montagem de Móveis', 'Instalação de Equipamentos', 'Montagem de Estruturas'] },
    { name: 'Reparos Gerais', icon: Hammer, color: 'bg-amber-600', items: ['Chaveiro', 'Reparos Domésticos', 'Consertos Diversos', 'Manutenção Predial'] },
    { name: 'Outros Serviços', icon: Package, color: 'bg-slate-500', items: ['Consultoria', 'Aulas Particulares', 'Serviços Especializados'] }
  ];

  useEffect(() => {
    const categoria = searchParams.get('categoria');
    if (categoria && categoryMap[categoria as keyof typeof categoryMap]) {
      setFormData(prev => ({
        ...prev,
        category: categoryMap[categoria as keyof typeof categoryMap]
      }));
    }
  }, [searchParams]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Location is now handled by the useLocation hook

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;
    if (!location) {
      alert('Por favor, obtenha sua localização antes de enviar o pedido.');
      return;
    }

    setLoading(true);

    try {
      let imageUrl = '';
      
      // Upload da imagem se existir
      if (image) {
        const imageRef = ref(storage, `service_requests/${user.uid}/${Date.now()}_${image.name}`);
        const snapshot = await uploadBytes(imageRef, image);
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      // Usar a função createServiceRequest da integração
      const requestId = await createServiceRequest({
        title: formData.title,
        description: formData.description,
        category: formData.category,
        budget: parseFloat(formData.budget) || 0,
        urgency: formData.urgency as 'low' | 'medium' | 'urgent',
        clientId: user.uid,
        clientName: user.displayName || user.email || 'Cliente',
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address || 'Endereço não disponível',
          city: location.city,
          state: location.state
        },
        images: imageUrl ? [imageUrl] : []
      });

      // Redirecionar para a página do pedido
      router.push(`/pedidos/${requestId}`);
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      alert('Erro ao criar pedido. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Header */}
        <div className="mb-10">
          <Link
            href="/dashboard"
            className="group inline-flex items-center text-gray-300 hover:text-[var(--primary-orange)] mb-6 transition-all duration-200"
          >
            <div className="w-8 h-8 bg-gray-700/50 group-hover:bg-[var(--primary-orange)]/10 rounded-lg flex items-center justify-center mr-3 transition-all">
              <ArrowLeft className="h-4 w-4" />
            </div>
            <span className="font-medium">Voltar ao dashboard</span>
          </Link>
          
          <div className="bg-gradient-to-r from-[var(--primary-black)] to-gray-800 rounded-2xl p-8 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--primary-orange)]/20 rounded-full -translate-y-16 translate-x-16"></div>
            
            <div className="relative z-10">
              <h1 className="text-4xl font-bold mb-4">Novo Pedido de Serviço</h1>
              <p className="text-xl text-gray-300">
                Descreva o serviço que você precisa e receba propostas de profissionais qualificados
              </p>
            </div>
          </div>
        </div>

        {/* Formulário */}
        <div className="bg-gray-800/90 backdrop-blur-xl rounded-2xl shadow-lg border border-gray-100 p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Título */}
            <div>
              <label htmlFor="title" className="block text-lg font-semibold text-white mb-3">
                Título do serviço *
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Ex: Reparo na torneira da cozinha"
                className="w-full px-6 py-4 border-2 border-gray-700/50 rounded-xl focus:ring-2 focus:ring-[var(--primary-orange)] focus:border-[var(--primary-orange)] transition-all text-lg"
              />
            </div>

            {/* Categoria */}
            <div>
              <label htmlFor="category" className="block text-lg font-semibold text-white mb-3">
                Categoria *
              </label>
              
              {/* Grid de Categorias Visuais */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
                {categories.map((category) => (
                  <button
                    key={category.name}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: category.name })}
                    className={`p-3 rounded-xl border-2 transition-all duration-200 flex flex-col items-center space-y-2 hover:shadow-md ${
                      formData.category === category.name
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-gray-700/50 bg-white text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${category.color}`}>
                      <category.icon size={18} className="text-white" />
                    </div>
                    <span className="text-xs font-medium text-center leading-tight">
                      {category.name}
                    </span>
                  </button>
                ))}
              </div>

              {/* Select tradicional como backup */}
              <div className="relative">
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full p-4 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white text-white"
                  required
                >
                  <option value="">Ou selecione da lista</option>
                  {categories.map((category) => (
                    <option key={category.name} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
              </div>
            </div>

            {/* Descrição */}
            <div>
              <label htmlFor="description" className="block text-lg font-semibold text-white mb-3">
                Descrição detalhada *
              </label>
              <textarea
                id="description"
                name="description"
                required
                rows={6}
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Descreva detalhadamente o problema ou serviço que precisa..."
                className="w-full px-6 py-4 border-2 border-gray-700/50 rounded-xl focus:ring-2 focus:ring-[var(--primary-orange)] focus:border-[var(--primary-orange)] transition-all text-lg resize-none"
              />
            </div>

            {/* Grid para Orçamento e Urgência */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Orçamento */}
              <div>
                <label htmlFor="budget" className="block text-lg font-semibold text-white mb-3">
                  Orçamento estimado (R$)
                </label>
                <input
                  type="number"
                  id="budget"
                  name="budget"
                  min="0"
                  step="0.01"
                  value={formData.budget}
                  onChange={handleInputChange}
                  placeholder="0,00"
                  className="w-full px-6 py-4 border-2 border-gray-700/50 rounded-xl focus:ring-2 focus:ring-[var(--primary-orange)] focus:border-[var(--primary-orange)] transition-all text-lg"
                />
                <p className="mt-2 text-sm text-gray-600 bg-gray-700/50 p-3 rounded-lg">
                  💡 Deixe em branco se preferir receber propostas sem valor definido
                </p>
              </div>

              {/* Urgência */}
              <div>
                <label htmlFor="urgency" className="block text-lg font-semibold text-white mb-3">
                  Nível de urgência
                </label>
                <select
                  id="urgency"
                  name="urgency"
                  value={formData.urgency}
                  onChange={handleInputChange}
                  className="w-full px-6 py-4 border-2 border-gray-700/50 rounded-xl focus:ring-2 focus:ring-[var(--primary-orange)] focus:border-[var(--primary-orange)] transition-all text-lg"
                >
                  <option value="baixa">🟢 Baixa - Não há pressa</option>
                  <option value="normal">🟡 Normal - Algumas semanas</option>
                  <option value="alta">🟠 Alta - Esta semana</option>
                  <option value="urgente">🔴 Urgente - Hoje/amanhã</option>
                </select>
              </div>
            </div>

            {/* Upload de Imagem */}
            <div>
              <label className="block text-lg font-semibold text-white mb-3">
                📷 Foto do problema (opcional)
              </label>
              <div className="flex items-center justify-center w-full">
                <label className="group flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-[var(--primary-orange)]/30 rounded-2xl cursor-pointer bg-gradient-to-br from-orange-50 to-orange-100/50 hover:from-[var(--primary-orange)]/10 hover:to-[var(--primary-orange)]/20 transition-all duration-200">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <div className="w-16 h-16 bg-[var(--primary-orange)]/10 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-[var(--primary-orange)]/20 transition-all">
                      <Upload className="w-8 h-8 text-[var(--primary-orange)]" />
                    </div>
                    <p className="mb-2 text-lg font-medium text-gray-200">
                      <span className="text-[var(--primary-orange)] font-bold">Clique para enviar</span> ou arraste aqui
                    </p>
                    <p className="text-sm text-gray-600">PNG, JPG ou JPEG (máx. 10MB)</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
              
              {imagePreview && (
                <div className="mt-6 bg-gray-700/50 p-4 rounded-2xl">
                  <h4 className="text-sm font-semibold text-gray-200 mb-2">Preview da imagem:</h4>
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full max-w-md h-48 object-cover rounded-xl shadow-md mx-auto"
                  />
                </div>
              )}
            </div>

            {/* Localização */}
            <div className="bg-gradient-to-r from-blue-600/20 to-blue-500/20 p-6 rounded-2xl border border-blue-500/30">
              <label className="block text-lg font-semibold text-white mb-4">
                📍 Localização *
              </label>
              <LocationRequest showAddress={true} />
              
              <div className="mt-4 p-4 bg-blue-500/20 rounded-xl border border-blue-400/30">
                <p className="text-sm text-blue-200 font-medium">
                  🔒 Precisamos da sua localização para conectar você com profissionais próximos e garantir um serviço mais rápido e eficiente.
                </p>
              </div>
            </div>

            {/* Botões */}
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-6 pt-4">
              <button
                type="submit"
                disabled={loading || !location}
                className="group flex-1 px-8 py-4 bg-gradient-to-r from-[var(--primary-orange)] via-orange-600 to-[var(--primary-orange)] hover:from-orange-600 hover:via-[var(--primary-orange)] hover:to-orange-600 text-white font-bold rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl text-lg"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin w-6 h-6 border-3 border-white border-t-transparent rounded-full mr-3"></div>
                    Criando pedido...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center mr-3 group-hover:bg-white/30 transition-all">
                      <Plus className="h-5 w-5" />
                    </div>
                    Criar Pedido de Serviço
                  </div>
                )}
              </button>
              
              <Link
                href="/dashboard"
                className="px-8 py-4 bg-gray-600/50 hover:bg-gray-500/50 text-white font-semibold rounded-2xl text-center transition-all duration-200 hover:scale-105 text-lg border border-gray-500"
              >
                Cancelar
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function NovoServico() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary-orange border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-white">Carregando...</p>
        </div>
      </div>
    }>
      <NovoServicoContent />
    </Suspense>
  );
}

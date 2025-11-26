'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { serviceRequestsService, categoriesService, notificationsService } from '@/services/firebase';
import { ServiceCategory } from '@/types/firebase';
import {
  ArrowRight, ArrowLeft, MapPin, DollarSign, Calendar,
  Clock, Upload, X, CheckCircle, AlertCircle, Sparkles,
  Home, Wrench, Zap, Paintbrush, Car, Camera, Star
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { FadeIn, ScaleOnHover } from '@/components/ui/Animations';
import { useToast, ToastContainer } from '@/components/ui/Toast';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

interface FormData {
  category: string;
  subcategory: string;
  title: string;
  description: string;
  location: {
    address: string;
    city: string;
    state: string;
    cep: string;
  };
  budget: {
    min: number;
    max: number;
    negotiable: boolean;
  };
  scheduling: {
    preferredDate: string;
    flexible: boolean;
    urgency: 'low' | 'medium' | 'high' | 'urgent';
  };
  images: string[];
  imageFiles?: File[];
}

const categoryIcons: { [key: string]: any } = {
  limpeza: Home,
  eletrica: Zap,
  encanamento: Wrench,
  pintura: Paintbrush,
  automoveis: Car,
  outros: Star
};

export default function EnhancedRequestService() {
  const { user } = useAuth();
  const router = useRouter();
  const { toasts, addToast, removeToast, success, error } = useToast();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [formData, setFormData] = useState<FormData>({
    category: '',
    subcategory: '',
    title: '',
    description: '',
    location: {
      address: '',
      city: '',
      state: '',
      cep: ''
    },
    budget: {
      min: 0,
      max: 0,
      negotiable: true
    },
    scheduling: {
      preferredDate: '',
      flexible: true,
      urgency: 'medium'
    },
    images: [],
    imageFiles: []
  });

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const categoriesData = await categoriesService.getAll();
      setCategories(categoriesData);
    } catch (error) {
      console.error('Erro ao carregar categorias:', error);
      addToast({ type: 'error', title: 'Erro', message: 'Não foi possível carregar as categorias' });
    }
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const validateStep = (currentStep: number): boolean => {
    switch (currentStep) {
      case 1:
        if (!formData.category) {
          error('Seleção obrigatória', 'Por favor, selecione uma categoria');
          return false;
        }
        return true;
      case 2:
        if (!formData.title || !formData.description) {
          error('Campos obrigatórios', 'Preencha o título e descrição do serviço');
          return false;
        }
        return true;
      case 3:
        if (!formData.location.address || !formData.location.city || !formData.location.cep) {
          error('Localização incompleta', 'Preencha todos os campos de endereço');
          return false;
        }
        return true;
      case 4:
        if (formData.budget.min <= 0 || formData.budget.max <= 0 || formData.budget.min > formData.budget.max) {
          error('Orçamento inválido', 'Verifique os valores do orçamento');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  // 🔥 FUNÇÃO PARA UPLOAD DE IMAGENS
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        addToast({ type: 'error', title: 'Erro', message: 'Arquivo muito grande. Máximo 5MB por imagem.' });
        return;
      }

      // Armazenar o arquivo File para upload posterior
      setFormData(prev => ({
        ...prev,
        imageFiles: [...(prev as any).imageFiles || [], file],
        images: [...prev.images, URL.createObjectURL(file)] // Preview temporário
      }));
    });
  };

  // 🔥 FUNÇÃO PARA REMOVER IMAGEM
  const removeImage = (index: number) => {
    setFormData(prev => {
      const newImages = prev.images.filter((_, i) => i !== index);
      const newImageFiles = (prev.imageFiles || []).filter((_, i) => i !== index);
      // Revogar URL do objeto para liberar memória
      if (prev.images[index]?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.images[index]);
      }
      return {
        ...prev,
        images: newImages,
        imageFiles: newImageFiles
      };
    });
  };

  const handleSubmit = async () => {
    if (!user) {
      error('Não autorizado', 'Você precisa estar logado para solicitar serviços');
      return;
    }

    if (!validateStep(4)) return;

    setLoading(true);
    try {
      // 🔥 FAZER UPLOAD DAS IMAGENS PARA FIREBASE STORAGE
      let imageUrls: string[] = [];
      
      if (formData.imageFiles && formData.imageFiles.length > 0) {
        try {
          const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
          const { storage } = await import('@/lib/firebase');
          
          for (const file of formData.imageFiles) {
            const fileExtension = file.name.split('.').pop() || 'jpg';
            const fileName = `service-request_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
            const storagePath = `service-requests/${user.uid}/${fileName}`;
            const storageRef = ref(storage, storagePath);
            
            console.log('📤 Fazendo upload de imagem:', fileName);
            const snapshot = await uploadBytes(storageRef, file);
            const url = await getDownloadURL(snapshot.ref);
            imageUrls.push(url);
            console.log('✅ Imagem enviada:', url);
          }
        } catch (uploadError: any) {
          console.error('❌ Erro ao fazer upload das imagens:', uploadError);
          addToast({ 
            type: 'error', 
            title: 'Erro no Upload', 
            message: 'Erro ao enviar imagens. Tente novamente.' 
          });
          setLoading(false);
          return;
        }
      }

      const serviceRequest = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        subcategory: formData.subcategory,
        client: {
          id: user.uid,
          name: user.displayName || 'Cliente',
          email: user.email || '',
          phone: '', // TODO: Buscar do perfil
        },
        location: formData.location,
        budget: formData.budget,
        scheduling: {
          ...formData.scheduling,
          preferredDate: formData.scheduling.preferredDate ? new Date(formData.scheduling.preferredDate) : undefined
        },
        images: imageUrls, // Usar URLs do Storage, não base64
        imageUrl: imageUrls[0] || null, // Primeira imagem como fallback
        status: 'open' as const,
        proposals: []
      };

      const createdService = await serviceRequestsService.create(serviceRequest);

      // Criar notificação
      await notificationsService.create({
        userId: user.uid,
        title: 'Serviço Solicitado!',
        message: `Sua solicitação "${formData.title}" foi publicada com sucesso.`,
        type: 'success',
        category: 'service'
      });

      success('Sucesso!', 'Sua solicitação foi enviada e está disponível para profissionais');
      
      setTimeout(() => {
        router.push(`/service/${createdService.id}`);
      }, 2000);

    } catch (error) {
      console.error('Erro ao criar solicitação:', error);
      addToast({ 
        type: 'error', 
        title: 'Erro ao Enviar', 
        message: 'Não foi possível enviar sua solicitação. Tente novamente.' 
      });
    } finally {
      setLoading(false);
    }
  };

  const getStepTitle = (stepNumber: number) => {
    const titles = {
      1: 'Escolha a Categoria',
      2: 'Descreva o Serviço',
      3: 'Informe a Localização',
      4: 'Defina o Orçamento',
      5: 'Revise e Confirme'
    };
    return titles[stepNumber as keyof typeof titles];
  };

  const renderProgressBar = () => (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        {[1, 2, 3, 4, 5].map((stepNumber) => (
          <div key={stepNumber} className="flex items-center">
            <motion.div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                stepNumber <= step
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-700 text-gray-400'
              }`}
              animate={{
                scale: stepNumber === step ? 1.1 : 1,
                backgroundColor: stepNumber <= step ? '#ea580c' : '#374151'
              }}
            >
              {stepNumber < step ? <CheckCircle className="h-5 w-5" /> : stepNumber}
            </motion.div>
            {stepNumber < 5 && (
              <div className={`w-16 h-1 mx-2 rounded-full transition-colors ${
                stepNumber < step ? 'bg-orange-500' : 'bg-gray-700'
              }`} />
            )}
          </div>
        ))}
      </div>
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-2">{getStepTitle(step)}</h2>
        <p className="text-gray-400">Passo {step} de 5</p>
      </div>
    </div>
  );

  const renderStep1 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="text-center mb-8">
        <Sparkles className="h-16 w-16 text-orange-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Que tipo de serviço você precisa?</h3>
        <p className="text-gray-400">Selecione a categoria que melhor descreve seu serviço</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((category) => {
          const IconComponent = categoryIcons[category.name] || Star;
          return (
            <ScaleOnHover key={category.id}>
              <motion.button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, category: category.name }))}
                className={`p-6 rounded-xl border-2 transition-all text-left ${
                  formData.category === category.name
                    ? 'border-orange-500 bg-orange-500/10'
                    : 'border-gray-600 bg-gray-800/50 hover:border-gray-500'
                }`}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                <IconComponent className={`h-8 w-8 mb-3 ${
                  formData.category === category.name ? 'text-orange-500' : 'text-gray-400'
                }`} />
                <h4 className="text-white font-semibold mb-1">{category.name}</h4>
                <p className="text-gray-400 text-sm">{category.description}</p>
                {formData.category === category.name && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="mt-3 flex items-center space-x-2 text-orange-500"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">Selecionado</span>
                  </motion.div>
                )}
              </motion.button>
            </ScaleOnHover>
          );
        })}
      </div>
    </motion.div>
  );

  const renderStep2 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="text-center mb-8">
        <Camera className="h-16 w-16 text-orange-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Conte-nos sobre seu projeto</h3>
        <p className="text-gray-400">Quanto mais detalhes, melhor será o resultado</p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-white font-medium mb-3">Título do Serviço *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Ex: Limpeza completa de apartamento 2 quartos"
            className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-white font-medium mb-3">Descrição Detalhada *</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Descreva o que precisa ser feito, incluindo detalhes importantes, materiais necessários, preferências específicas..."
            rows={6}
            className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all resize-none"
          />
          <p className="text-gray-400 text-sm mt-2">
            {formData.description.length}/500 caracteres
          </p>
        </div>

        <div>
          <label className="block text-white font-medium mb-3">Fotos (Opcional)</label>
          <div 
            className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center hover:border-gray-500 transition-colors cursor-pointer"
            onClick={() => document.getElementById('image-upload')?.click()}
          >
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-400 mb-2">Clique para adicionar fotos ou arraste aqui</p>
            <p className="text-gray-500 text-sm">PNG, JPG até 5MB cada</p>
            <input
              id="image-upload"
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
          </div>
          
          {/* Mostrar imagens selecionadas */}
          {formData.images.length > 0 && (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
              {formData.images.map((image, index) => (
                <div key={index} className="relative">
                  <img 
                    src={image} 
                    alt={`Upload ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );

  const renderStep3 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="text-center mb-8">
        <MapPin className="h-16 w-16 text-orange-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Onde será realizado o serviço?</h3>
        <p className="text-gray-400">Essas informações ajudam a encontrar profissionais próximos</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-white font-medium mb-3">Endereço Completo *</label>
          <input
            type="text"
            value={formData.location.address}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              location: { ...prev.location, address: e.target.value }
            }))}
            placeholder="Rua, número, complemento"
            className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-white font-medium mb-3">Cidade *</label>
          <input
            type="text"
            value={formData.location.city}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              location: { ...prev.location, city: e.target.value }
            }))}
            placeholder="Nome da cidade"
            className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-white font-medium mb-3">Estado</label>
          <select
            value={formData.location.state}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              location: { ...prev.location, state: e.target.value }
            }))}
            className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
          >
            <option value="">Selecione o estado</option>
            <option value="SP">São Paulo</option>
            <option value="RJ">Rio de Janeiro</option>
            <option value="MG">Minas Gerais</option>
            <option value="RS">Rio Grande do Sul</option>
            {/* Adicionar outros estados */}
          </select>
        </div>

        <div>
          <label className="block text-white font-medium mb-3">CEP *</label>
          <input
            type="text"
            value={formData.location.cep}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              location: { ...prev.location, cep: e.target.value }
            }))}
            placeholder="00000-000"
            className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
          />
        </div>
      </div>
    </motion.div>
  );

  const renderStep4 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="text-center mb-8">
        <DollarSign className="h-16 w-16 text-orange-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Qual seu orçamento?</h3>
        <p className="text-gray-400">Defina uma faixa de valores para receber propostas adequadas</p>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-white font-medium mb-3">Valor Mínimo (R$) *</label>
            <input
              type="number"
              value={formData.budget.min || ''}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                budget: { ...prev.budget, min: Number(e.target.value) }
              }))}
              placeholder="0,00"
              min="0"
              step="0.01"
              className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
            />
          </div>

          <div>
            <label className="block text-white font-medium mb-3">Valor Máximo (R$) *</label>
            <input
              type="number"
              value={formData.budget.max || ''}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                budget: { ...prev.budget, max: Number(e.target.value) }
              }))}
              placeholder="0,00"
              min="0"
              step="0.01"
              className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="negotiable"
            checked={formData.budget.negotiable}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              budget: { ...prev.budget, negotiable: e.target.checked }
            }))}
            className="w-5 h-5 text-orange-600 bg-gray-700 border-gray-600 rounded focus:ring-orange-500"
          />
          <label htmlFor="negotiable" className="text-white">
            Estou aberto a negociação
          </label>
        </div>

        <div>
          <label className="block text-white font-medium mb-3">Quando precisa do serviço?</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-gray-400 mb-2">Data Preferida</label>
              <input
                type="date"
                value={formData.scheduling.preferredDate}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  scheduling: { ...prev.scheduling, preferredDate: e.target.value }
                }))}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
              />
            </div>

            <div>
              <label className="block text-gray-400 mb-2">Urgência</label>
              <select
                value={formData.scheduling.urgency}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  scheduling: { 
                    ...prev.scheduling, 
                    urgency: e.target.value as 'low' | 'medium' | 'high' | 'urgent'
                  }
                }))}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
              >
                <option value="low">Sem pressa</option>
                <option value="medium">Normal</option>
                <option value="high">Urgente</option>
                <option value="urgent">Emergência</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="flexible"
            checked={formData.scheduling.flexible}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              scheduling: { ...prev.scheduling, flexible: e.target.checked }
            }))}
            className="w-5 h-5 text-orange-600 bg-gray-700 border-gray-600 rounded focus:ring-orange-500"
          />
          <label htmlFor="flexible" className="text-white">
            Tenho flexibilidade de horários
          </label>
        </div>
      </div>
    </motion.div>
  );

  const renderStep5 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="text-center mb-8">
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">Revise sua solicitação</h3>
        <p className="text-gray-400">Confirme se todas as informações estão corretas</p>
      </div>

      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 space-y-6">
        <div>
          <h4 className="text-white font-semibold mb-2">📋 Serviço</h4>
          <p className="text-gray-300 font-medium">{formData.title}</p>
          <p className="text-gray-400 text-sm mt-1">{formData.description}</p>
          <p className="text-orange-400 text-sm mt-1">Categoria: {formData.category}</p>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-2">📍 Localização</h4>
          <p className="text-gray-300">
            {formData.location.address}, {formData.location.city}
          </p>
          <p className="text-gray-400 text-sm">CEP: {formData.location.cep}</p>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-2">💰 Orçamento</h4>
          <p className="text-gray-300">
            R$ {formData.budget.min.toFixed(2)} - R$ {formData.budget.max.toFixed(2)}
          </p>
          {formData.budget.negotiable && (
            <p className="text-gray-400 text-sm">Aberto a negociação</p>
          )}
        </div>

        <div>
          <h4 className="text-white font-semibold mb-2">⏰ Prazo</h4>
          <p className="text-gray-300">
            Urgência: {formData.scheduling.urgency === 'low' ? 'Sem pressa' : 
                      formData.scheduling.urgency === 'medium' ? 'Normal' :
                      formData.scheduling.urgency === 'high' ? 'Urgente' : 'Emergência'}
          </p>
          {formData.scheduling.preferredDate && (
            <p className="text-gray-400 text-sm">
              Data preferida: {new Date(formData.scheduling.preferredDate).toLocaleDateString('pt-BR')}
            </p>
          )}
          {formData.scheduling.flexible && (
            <p className="text-gray-400 text-sm">Flexível com horários</p>
          )}
        </div>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
        <div className="flex items-start space-x-3">
          <AlertCircle className="h-5 w-5 text-blue-400 mt-0.5" />
          <div>
            <h4 className="text-blue-400 font-medium mb-1">Próximos passos</h4>
            <p className="text-gray-300 text-sm">
              Após confirmar, sua solicitação será publicada e profissionais qualificados 
              poderão enviar propostas. Você receberá notificações sobre novas propostas.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Acesso Restrito</h2>
          <p className="text-gray-400 mb-6">Você precisa estar logado para solicitar serviços</p>
          <button
            onClick={() => router.push('/login')}
            className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors"
          >
            Fazer Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        <ToastContainer toasts={toasts} onClose={removeToast} />
        
        <FadeIn>
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">🔧 Solicitar Serviço</h1>
            <p className="text-gray-400">Encontre o profissional ideal para seu projeto</p>
          </div>
        </FadeIn>

        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8">
          {renderProgressBar()}

          <AnimatePresence mode="wait">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
            {step === 5 && renderStep5()}
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-700">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              className="flex items-center space-x-2 px-6 py-3 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 disabled:text-gray-500 text-white rounded-xl transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Voltar</span>
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center space-x-2 px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl transition-colors"
              >
                <span>Próximo</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center space-x-2 px-8 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-xl transition-colors"
              >
                {loading ? (
                  <LoadingSpinner size="sm" color="white" />
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" />
                    <span>Confirmar Solicitação</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

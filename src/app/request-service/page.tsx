'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db, storage } from '@/lib/firebase';
import { collection, addDoc, Timestamp, getDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Zap, Settings, LogOut, Sun, Moon, ArrowRight, ArrowLeft,
  Home, Wrench, Paintbrush, Droplet, Hammer, Leaf, CheckCircle, MapPin, Loader2
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { fetchCEPWithCoordinates, formatCEP, validateCEP } from '@/services/cep';
import { applyCEPMask } from '@/utils/cepMask';
import { useLocation } from '@/hooks/useLocation';

const categories = [
  { id: 'eletrica', name: 'Elétrica', icon: Zap, color: 'yellow' },
  { id: 'hidraulica', name: 'Hidráulica', icon: Droplet, color: 'blue' },
  { id: 'pintura', name: 'Pintura', icon: Paintbrush, color: 'purple' },
  { id: 'marcenaria', name: 'Marcenaria', icon: Hammer, color: 'orange' },
  { id: 'limpeza', name: 'Limpeza', icon: Home, color: 'green' },
  { id: 'jardinagem', name: 'Jardinagem', icon: Leaf, color: 'emerald' }
];

const urgencyLevels = [
  { id: 'baixa', name: 'Baixa', desc: 'Sem pressa' },
  { id: 'media', name: 'Média', desc: 'Esta semana' },
  { id: 'alta', name: 'Alta', desc: 'Esta semana' },
  { id: 'urgente', name: 'Urgente', desc: 'Hoje/Amanhã' }
];

export default function RequestServicePage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    category: '',
    title: '',
    description: '',
    budget: '',
    urgency: 'media',
    address: '',
    city: '',
    state: '',
    cep: ''
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loadingCEP, setLoadingCEP] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const { location, requestLocation, loading: locationLoading } = useLocation();

  // 🔥 USAR LOCALIZAÇÃO DO USUÁRIO SE DISPONÍVEL
  useEffect(() => {
    if (location && step === 3 && location.city) {
      // Preencher campos de endereço com a localização apenas se ainda não preenchidos
      setFormData(prev => {
        if (prev.city && prev.state) {
          return prev; // Já tem dados, não sobrescrever
        }
        return {
          ...prev,
          city: location.city || prev.city,
          state: location.state || prev.state
        };
      });
    }
  }, [location, step]);

  const handleSubmit = async () => {
    if (!user) return;

    // Validação básica
    if (!formData.category || !formData.title || !formData.description || !formData.address || !formData.city) {
      alert('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    // Removido: verificação de limite de pedidos (não há mais limite)

    setLoading(true);
    try {
      let imageUrl: string | null = null;

      if (imageFile) {
        try {
          console.log('📤 Iniciando upload de imagem...');
          console.log('📤 Arquivo:', imageFile.name, 'Tamanho:', imageFile.size, 'bytes');
          console.log('📤 Tipo:', imageFile.type);
          
          const fileExtension = imageFile.name.split('.').pop() || 'jpg';
          const fileName = `${Date.now()}.${fileExtension}`;
          const storagePath = `service-requests/${user.uid}/${fileName}`;
          const storageRef = ref(storage, storagePath);
          
          console.log('📤 Caminho no Storage:', storagePath);
          console.log('📤 Storage ref:', storageRef);
          
          // Timeout de 30 segundos para upload (aumentado)
          const uploadPromise = uploadBytes(storageRef, imageFile);
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Upload timeout após 30 segundos')), 30000)
          );
          
          console.log('📤 Aguardando upload...');
          const snapshot = await Promise.race([uploadPromise, timeoutPromise]) as any;
          console.log('✅ Upload concluído, obtendo URL...');
          
          imageUrl = await getDownloadURL(snapshot.ref);
          console.log('✅ Imagem enviada com sucesso!');
          console.log('✅ URL da imagem:', imageUrl);
        } catch (uploadError: any) {
          console.error('❌ ERRO ao enviar imagem:', uploadError);
          console.error('❌ Código do erro:', uploadError.code);
          console.error('❌ Mensagem do erro:', uploadError.message);
          console.error('❌ Stack do erro:', uploadError.stack);
          
          // Não bloqueia a criação do pedido se o upload falhar
          // Apenas continua sem a imagem
          imageUrl = null;
          
          if (uploadError.code === 'storage/unauthorized') {
            console.error('❌ Erro: Storage não autorizado. Verifique as regras do Storage.');
          } else if (uploadError.code === 'storage/object-not-found') {
            console.error('❌ Erro: Objeto não encontrado no Storage.');
          } else if (uploadError.message?.includes('CORS')) {
            console.error('❌ Erro de CORS no Storage. Configure CORS no Firebase Storage.');
          } else if (uploadError.message?.includes('timeout')) {
            console.error('❌ Erro: Upload demorou muito (timeout).');
          } else {
            console.error('❌ Erro desconhecido no upload:', uploadError);
          }
          
          // Mostrar alerta para o usuário
          alert('⚠️ Aviso: Não foi possível enviar a imagem. O pedido será criado sem foto. Erro: ' + (uploadError.message || 'Erro desconhecido'));
        }
      } else {
        console.log('ℹ️ Nenhuma imagem selecionada para upload');
      }

      // Converter budget string para número
      const budgetValue = parseFloat(formData.budget) || 0;

      // Mapear urgência do formulário para o formato do Firestore
      const urgencyMap: Record<string, 'low' | 'medium' | 'high' | 'urgent'> = {
        'baixa': 'low',
        'media': 'medium',
        'alta': 'high',
        'urgente': 'urgent'
      };
      const mappedUrgency = urgencyMap[formData.urgency] || 'medium';

      // 🔥 BUSCAR FOTO DE PERFIL DO CLIENTE NO FIRESTORE
      let clientPhotoURL = user.photoURL || null;
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          // Priorizar photoURL do Firestore (mais atualizado)
          if (userData.photoURL) {
            clientPhotoURL = userData.photoURL;
          } else if (user.photoURL) {
            clientPhotoURL = user.photoURL;
          }
        }
      } catch (error) {
        console.warn('⚠️ Erro ao buscar foto de perfil do cliente:', error);
        // Continuar com user.photoURL se houver
      }

      // 🔥 BUSCAR COORDENADAS DO ENDEREÇO SE NÃO TIVER
      let coordinates: { lat: number; lng: number } | null = null;
      
      if (location) {
        coordinates = {
          lat: location.latitude,
          lng: location.longitude
        };
      } else if (formData.cep && validateCEP(formData.cep)) {
        // Tentar buscar coordenadas do CEP
        try {
          const addressData = await fetchCEPWithCoordinates(formData.cep);
          if (addressData?.coordinates) {
            coordinates = addressData.coordinates;
          }
        } catch (error) {
          console.warn('⚠️ Não foi possível obter coordenadas do CEP:', error);
        }
      }

      // Estruturar dados no formato correto do Firestore
      // ⚠️ IMPORTANTE: Firestore não aceita `undefined`, apenas `null` ou omitir o campo
      const serviceRequestData: any = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        clientId: user.uid, // Campo adicional para facilitar queries
        client: {
          id: user.uid,
          name: user.displayName || user.email?.split('@')[0] || 'Cliente',
          email: user.email || '',
          phone: user.phoneNumber || '',
          photoURL: clientPhotoURL, // Foto de perfil do cliente
          avatar: clientPhotoURL // Compatibilidade com campo antigo
        },
        location: {
          address: formData.address,
          city: formData.city,
          state: formData.state || '',
          cep: formData.cep || '',
          // Adicionar coordenadas se disponíveis
          ...(coordinates && {
            lat: coordinates.lat,
            lng: coordinates.lng
          })
        },
        budget: {
          min: budgetValue * 0.8, // 80% do valor informado
          max: budgetValue * 1.2, // 120% do valor informado
          negotiable: true
        },
        scheduling: {
          urgency: mappedUrgency,
          flexible: true
        },
        status: 'open' as const, // Status inicial deve ser 'open', não 'aguardando_propostas'
        proposals: [],
        images: imageUrl ? [imageUrl] : [], // Array de URLs de imagens
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      };
      
      // Só adicionar imageUrl se tiver valor (não pode ser undefined)
      if (imageUrl) {
        serviceRequestData.imageUrl = imageUrl;
      }

      console.log('📝 Criando pedido de serviço...');
      console.log('📝 Dados do pedido:', JSON.stringify(serviceRequestData, null, 2));
      console.log('🖼️ imageUrl que será salvo:', imageUrl);
      console.log('🖼️ images array que será salvo:', serviceRequestData.images);

      await addDoc(collection(db, 'service_requests'), serviceRequestData);

      console.log('✅ Pedido criado com sucesso!');
      setSuccess(true);
      setTimeout(() => {
        router.push('/pedidos');
      }, 2000);
    } catch (error: any) {
      console.error('❌ Erro ao criar pedido:', error);
      console.error('❌ Detalhes do erro:', error.code, error.message);
      alert(`Erro ao criar pedido: ${error.message || 'Tente novamente.'}`);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="layout-client min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-10 w-10 text-white" />
          </div>
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
            Pedido Criado!
          </h2>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Profissionais serão notificados
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="layout-client min-h-screen pb-24">
      {/* Header */}
      <header className={`border-b sticky top-0 z-40 shadow-lg ${
        theme === 'dark' 
          ? 'border-[var(--primary-orange)]/30 bg-neutral-black/95' 
          : 'border-[var(--primary-orange)]/30 bg-white/98'
      } backdrop-blur-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            <Link href="/cliente" className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-gradient-to-r from-[var(--primary-orange)] via-orange-500 to-red-500 p-2 rounded-xl shadow-lg flex-shrink-0">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className={`text-lg sm:text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
                <p className="text-xs font-semibold text-[var(--primary-orange)]">Cliente</p>
              </div>
              <div className="sm:hidden">
                <h1 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>AjeitaKi</h1>
              </div>
            </Link>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10 hover:bg-yellow-400/20' 
                    : 'text-[var(--primary-orange)] hover:text-orange-600 bg-[var(--primary-orange)]/10 hover:bg-[var(--primary-orange)]/20'
                }`}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>

              <Link href="/settings" className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
              }`}>
                <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              
              <button
                onClick={async () => {
                  await auth.signOut();
                  router.push('/');
                }}
                className={`p-2 hover:bg-neutral-black-light/50 rounded-lg transition-colors ${
                  theme === 'dark' ? 'text-gray-400 hover:text-[var(--primary-orange)]' : 'text-gray-600 hover:text-[var(--primary-orange)]'
                }`}
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex-1 relative">
                <div className={`h-2 rounded-full ${
                  s <= step 
                    ? 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600' 
                    : theme === 'dark' ? 'bg-neutral-black-light' : 'bg-gray-200'
                }`}></div>
                <div className={`absolute -top-3 left-0 w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  s <= step 
                    ? 'bg-[var(--primary-orange)] text-white' 
                    : theme === 'dark' ? 'bg-neutral-black-light text-gray-400' : 'bg-gray-200 text-gray-600'
                }`}>
                  {s}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-sm">
            <span className={step >= 1 ? 'text-[var(--primary-orange)] font-semibold' : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
              Categoria
            </span>
            <span className={step >= 2 ? 'text-[var(--primary-orange)] font-semibold' : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
              Detalhes
            </span>
            <span className={step >= 3 ? 'text-[var(--primary-orange)] font-semibold' : theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
              Localização
            </span>
          </div>
        </div>

        {/* Step 1: Category */}
        {step === 1 && (
          <div className={`rounded-2xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
              Qual serviço você precisa?
            </h2>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setFormData({ ...formData, category: cat.id })}
                    className={`p-6 rounded-xl border-2 transition-all text-center ${
                      formData.category === cat.id
                        ? 'border-[var(--primary-orange)] bg-[var(--primary-orange)]/10'
                        : theme === 'dark'
                          ? 'border-neutral-black-lighter hover:border-[var(--primary-orange)]/50'
                          : 'border-gray-300 hover:border-[var(--primary-orange)]/50'
                    }`}
                  >
                    <Icon className={`h-8 w-8 mx-auto mb-2 ${
                      formData.category === cat.id ? 'text-[var(--primary-orange)]' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`} />
                    <p className={`font-semibold ${
                      formData.category === cat.id 
                        ? 'text-[var(--primary-orange)]' 
                        : theme === 'dark' ? 'text-white' : 'text-neutral-black'
                    }`}>
                      {cat.name}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => formData.category && setStep(2)}
              disabled={!formData.category}
              className="w-full mt-6 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continuar
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <div className={`rounded-2xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
              Conte-nos mais
            </h2>

            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Título do Serviço
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Consertar torneira vazando"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  placeholder="Descreva o problema ou serviço..."
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 resize-none ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Fotos do serviço (opcional)
                </label>
                <div
                  className={`relative flex flex-col items-center justify-center gap-3 px-4 py-6 rounded-lg border-2 border-dashed ${
                    theme === 'dark'
                      ? 'border-[var(--primary-orange)]/30 bg-neutral-black/40 hover:border-[var(--primary-orange)]/60'
                      : 'border-[var(--primary-orange)]/40 bg-white hover:border-[var(--primary-orange)]/60'
                  } transition-colors`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) {
                        setImageFile(null);
                        setImagePreview(null);
                        return;
                      }

                      setImageFile(file);

                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setImagePreview(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Pré-visualização do serviço"
                      className="w-full max-w-xs h-40 object-cover rounded-lg"
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-[var(--primary-orange)]">Selecione uma imagem</span>
                      </div>
                      <p className={`text-xs text-center ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                        Formatos aceitos: JPG, PNG ou HEIC • Máximo 5MB
                      </p>
                    </>
                  )}
                </div>
                {imagePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    className="mt-2 text-xs text-red-400 hover:text-red-300 transition-colors"
                  >
                    Remover imagem
                  </button>
                )}
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Orçamento (R$)
                </label>
                <input
                  type="number"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  placeholder="Quanto pretende pagar?"
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-3 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Urgência
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {urgencyLevels.map((level) => (
                    <button
                      key={level.id}
                      onClick={() => setFormData({ ...formData, urgency: level.id })}
                      className={`p-3 rounded-lg border-2 transition-all text-center ${
                        formData.urgency === level.id
                          ? 'border-[var(--primary-orange)] bg-[var(--primary-orange)]/10'
                          : theme === 'dark'
                            ? 'border-neutral-black-lighter hover:border-[var(--primary-orange)]/50'
                            : 'border-gray-300 hover:border-[var(--primary-orange)]/50'
                      }`}
                    >
                      <p className={`font-bold text-sm ${
                        formData.urgency === level.id 
                          ? 'text-[var(--primary-orange)]' 
                          : theme === 'dark' ? 'text-white' : 'text-neutral-black'
                      }`}>
                        {level.name}
                      </p>
                      <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {level.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setStep(1)}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 transition-all ${
                  theme === 'dark'
                    ? 'border-[var(--primary-orange)]/50 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/10'
                    : 'border-[var(--primary-orange)] text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/5'
                }`}
              >
                <ArrowLeft className="h-5 w-5" />
                Voltar
              </button>
              <button
                onClick={() => formData.title && formData.description && setStep(3)}
                disabled={!formData.title || !formData.description}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continuar
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Location */}
        {step === 3 && (
          <div className={`rounded-2xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
              Onde será o serviço?
            </h2>

            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Endereço *
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Rua, número"
                  required
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Cidade *
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    required
                    className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                      theme === 'dark'
                        ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                        : 'bg-white border-gray-300 text-neutral-black'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Estado *
                  </label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    required
                    className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                      theme === 'dark'
                        ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                        : 'bg-white border-gray-300 text-neutral-black'
                    }`}
                  >
                    <option value="">Selecione o estado</option>
                    <option value="AC">Acre</option>
                    <option value="AL">Alagoas</option>
                    <option value="AP">Amapá</option>
                    <option value="AM">Amazonas</option>
                    <option value="BA">Bahia</option>
                    <option value="CE">Ceará</option>
                    <option value="DF">Distrito Federal</option>
                    <option value="ES">Espírito Santo</option>
                    <option value="GO">Goiás</option>
                    <option value="MA">Maranhão</option>
                    <option value="MT">Mato Grosso</option>
                    <option value="MS">Mato Grosso do Sul</option>
                    <option value="MG">Minas Gerais</option>
                    <option value="PA">Pará</option>
                    <option value="PB">Paraíba</option>
                    <option value="PR">Paraná</option>
                    <option value="PE">Pernambuco</option>
                    <option value="PI">Piauí</option>
                    <option value="RJ">Rio de Janeiro</option>
                    <option value="RN">Rio Grande do Norte</option>
                    <option value="RS">Rio Grande do Sul</option>
                    <option value="RO">Rondônia</option>
                    <option value="RR">Roraima</option>
                    <option value="SC">Santa Catarina</option>
                    <option value="SP">São Paulo</option>
                    <option value="SE">Sergipe</option>
                    <option value="TO">Tocantins</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  CEP
                  <button
                    type="button"
                    onClick={requestLocation}
                    disabled={locationLoading}
                    className={`ml-2 text-xs px-2 py-1 rounded ${theme === 'dark' ? 'bg-[var(--primary-orange)]/20 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/30' : 'bg-[var(--primary-orange)]/10 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/20'} transition-colors disabled:opacity-50`}
                    title="Usar minha localização"
                  >
                    {locationLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin inline" />
                    ) : (
                      <MapPin className="h-3 w-3 inline" />
                    )}
                  </button>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.cep}
                    onChange={async (e) => {
                      const masked = applyCEPMask(e.target.value);
                      setFormData({ ...formData, cep: masked });
                      setCepError(null);

                      // Buscar CEP automaticamente quando completo
                      if (validateCEP(masked)) {
                        setLoadingCEP(true);
                        try {
                          const addressData = await fetchCEPWithCoordinates(masked);
                          if (addressData) {
                            setFormData(prev => ({
                              ...prev,
                              cep: masked,
                              address: addressData.street,
                              city: addressData.city,
                              state: addressData.state
                            }));
                          } else {
                            setCepError('CEP não encontrado');
                          }
                        } catch (error) {
                          console.error('Erro ao buscar CEP:', error);
                          setCepError('Erro ao buscar CEP. Verifique se está correto.');
                        } finally {
                          setLoadingCEP(false);
                        }
                      }
                    }}
                    placeholder="00000-000"
                    maxLength={9}
                    className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 ${
                      cepError
                        ? 'border-red-500'
                        : theme === 'dark'
                        ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                        : 'bg-white border-gray-300 text-neutral-black'
                    }`}
                  />
                  {loadingCEP && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--primary-orange)]" />
                    </div>
                  )}
                </div>
                {cepError && (
                  <p className="mt-1 text-xs text-red-500">{cepError}</p>
                )}
                {formData.cep && validateCEP(formData.cep) && !loadingCEP && !cepError && (
                  <p className="mt-1 text-xs text-green-500">✓ CEP válido</p>
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setStep(2)}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 transition-all ${
                  theme === 'dark'
                    ? 'border-[var(--primary-orange)]/50 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/10'
                    : 'border-[var(--primary-orange)] text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/5'
                }`}
              >
                <ArrowLeft className="h-5 w-5" />
                Voltar
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || !formData.address || !formData.city}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                    Criando...
                  </>
                ) : (
                  <>
                    Criar Pedido
                    <CheckCircle className="h-5 w-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}

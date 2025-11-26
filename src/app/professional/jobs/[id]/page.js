'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Clock, MapPin, DollarSign, User, Star, Camera, Phone, MessageSquare, AlertCircle, Calendar, Shield, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import MapView from '@/components/MapView';
import { getOrCreateChat } from '@/services/chat';

// Componente para exibir cada imagem com tratamento de erro
function ImageItem({ imageUrl, index }) {
  const [imageError, setImageError] = useState(false);
  
  return (
    <div className="relative group aspect-square">
      {!imageError ? (
        <img
          src={imageUrl}
          alt={`Foto do problema ${index + 1}`}
          className="w-full h-full object-cover rounded-lg border-2 border-gray-600 hover:border-[var(--primary-orange)] transition-all cursor-pointer"
          onClick={() => window.open(imageUrl, '_blank')}
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="aspect-square bg-gray-700 rounded-lg flex items-center justify-center border-2 border-gray-600">
          <Camera className="h-8 w-8 text-gray-400" />
        </div>
      )}
      {!imageError && (
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded-lg transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
          <span className="text-white text-sm font-semibold">Clique para ampliar</span>
        </div>
      )}
    </div>
  );
}

export default function JobDetails() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [serviceRequest, setServiceRequest] = useState(null);
  const [clientData, setClientData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) {
      router.push('/professional/login');
      return;
    }

    const fetchJobDetails = async () => {
      try {
        setLoading(true);
        const serviceId = params.id;
        
        // Buscar dados do pedido
        const serviceDoc = await getDoc(doc(db, 'service_requests', serviceId));
        
        if (!serviceDoc.exists()) {
          setError('Pedido não encontrado');
          setLoading(false);
          return;
        }

        const serviceData = serviceDoc.data();
        
        // 🔍 DEBUG: Log das imagens
        console.log('🖼️ Dados do pedido recebidos:', {
          id: serviceDoc.id,
          images: serviceData.images,
          imageUrl: serviceData.imageUrl,
          imagesType: typeof serviceData.images,
          imagesIsArray: Array.isArray(serviceData.images),
        });
        
        // Buscar dados do cliente
        let clientInfo = null;
        if (serviceData.clientId) {
          try {
            const clientDoc = await getDoc(doc(db, 'users', serviceData.clientId));
            if (clientDoc.exists()) {
              clientInfo = clientDoc.data();
            }
          } catch (clientError) {
            console.warn('Erro ao buscar dados do cliente:', clientError);
          }
        }

        setServiceRequest({
          id: serviceDoc.id,
          ...serviceData,
          createdAt: serviceData.createdAt?.toDate ? serviceData.createdAt.toDate() : new Date(serviceData.createdAt || Date.now())
        });
        setClientData(clientInfo);
      } catch (err) {
        console.error('Erro ao buscar detalhes do pedido:', err);
        setError('Erro ao carregar detalhes do pedido');
      } finally {
        setLoading(false);
      }
    };

    fetchJobDetails();
  }, [params.id, user, router]);

  const handleStartChat = async () => {
    if (!user || !serviceRequest) return;
    
    try {
      const chatId = await getOrCreateChat({
        clientId: serviceRequest.clientId,
        professionalId: user.uid,
        serviceRequestId: serviceRequest.id
      });
      router.push(`/professional/chat/${chatId}`);
    } catch (error) {
      console.error('Erro ao iniciar chat:', error);
      alert('Erro ao iniciar chat. Tente novamente.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <Loader2 className="h-12 w-12 text-[var(--primary-orange)] animate-spin mb-4" />
          <p className="text-white">Carregando detalhes do pedido...</p>
        </div>
      </div>
    );
  }

  if (error || !serviceRequest) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <p className="text-white text-lg mb-4">{error || 'Pedido não encontrado'}</p>
          <Link href="/professional/jobs" className="text-[var(--primary-orange)] hover:underline">
            Voltar para Trabalhos
          </Link>
        </div>
      </div>
    );
  }

  // Processar imagens
  const images = (() => {
    console.log('🖼️ Processando imagens do pedido:', {
      images: serviceRequest.images,
      imageUrl: serviceRequest.imageUrl,
      imagesType: typeof serviceRequest.images,
      imagesIsArray: Array.isArray(serviceRequest.images),
      imagesLength: Array.isArray(serviceRequest.images) ? serviceRequest.images.length : 0,
    });
    
    // Tentar array de imagens primeiro
    if (serviceRequest.images && Array.isArray(serviceRequest.images)) {
      const filtered = serviceRequest.images.filter(img => {
        const isValid = img && typeof img === 'string' && img.length > 0;
        if (!isValid) {
          console.warn('⚠️ Imagem inválida filtrada:', img);
        }
        return isValid;
      });
      console.log('✅ Imagens do array (após filtro):', filtered.length, filtered);
      if (filtered.length > 0) {
        return filtered;
      }
    }
    
    // Tentar imageUrl como fallback
    if (serviceRequest.imageUrl && typeof serviceRequest.imageUrl === 'string' && serviceRequest.imageUrl.length > 0) {
      console.log('✅ Imagem única do imageUrl:', serviceRequest.imageUrl);
      return [serviceRequest.imageUrl];
    }
    
    // Tentar buscar em outros campos possíveis
    if (serviceRequest.photos && Array.isArray(serviceRequest.photos)) {
      const filtered = serviceRequest.photos.filter(img => img && typeof img === 'string' && img.length > 0);
      if (filtered.length > 0) {
        console.log('✅ Imagens encontradas no campo photos:', filtered);
        return filtered;
      }
    }
    
    console.log('⚠️ Nenhuma imagem encontrada - verifique se o cliente enviou imagens ao criar o pedido');
    return [];
  })();

  // Processar orçamento
  const budget = typeof serviceRequest.budget === 'object'
    ? serviceRequest.budget
    : { min: serviceRequest.budget || 0, max: serviceRequest.budget || 0 };

  const budgetDisplay = budget.min === budget.max
    ? `R$ ${budget.min.toFixed(2).replace('.', ',')}`
    : `R$ ${budget.min.toFixed(2).replace('.', ',')} - R$ ${budget.max.toFixed(2).replace('.', ',')}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center space-x-4 mb-8">
          <Link href="/professional/jobs" className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Detalhes do Trabalho</h1>
            <p className="text-gray-400">Analise todas as informações antes de enviar sua proposta</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Overview */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-white mb-2">{serviceRequest.title}</h2>
                  <p className="text-gray-300 text-lg mb-4">{serviceRequest.description}</p>
                  
                  <div className="flex items-center space-x-6 mb-4 flex-wrap gap-3">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="h-5 w-5 text-green-400" />
                      <span className="text-xl font-bold text-white">{budgetDisplay}</span>
                    </div>
                    {serviceRequest.scheduling?.urgency && (
                      <div className="flex items-center space-x-2">
                        <Clock className={`h-5 w-5 ${
                          serviceRequest.scheduling.urgency === 'urgent' ? 'text-red-400' :
                          serviceRequest.scheduling.urgency === 'high' ? 'text-orange-400' :
                          serviceRequest.scheduling.urgency === 'medium' ? 'text-yellow-400' : 'text-green-400'
                        }`} />
                        <span className={`font-semibold ${
                          serviceRequest.scheduling.urgency === 'urgent' ? 'text-red-400' :
                          serviceRequest.scheduling.urgency === 'high' ? 'text-orange-400' :
                          serviceRequest.scheduling.urgency === 'medium' ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                          {serviceRequest.scheduling.urgency === 'urgent' ? 'Urgente' :
                           serviceRequest.scheduling.urgency === 'high' ? 'Alta' :
                           serviceRequest.scheduling.urgency === 'medium' ? 'Média' : 'Baixa'}
                        </span>
                      </div>
                    )}
                    {serviceRequest.category && (
                      <span className="px-3 py-1 bg-orange-500/20 text-orange-400 rounded-full text-sm font-medium">
                        {serviceRequest.category}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Detailed Description */}
              {serviceRequest.description && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-3">Descrição Detalhada</h3>
                  <p className="text-gray-300 leading-relaxed">{serviceRequest.description}</p>
                </div>
              )}

              {/* Timeline */}
              {serviceRequest.scheduling && (
                <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-orange-400" />
                    <span className="font-semibold text-orange-400">Urgência:</span>
                    <span className="text-white">
                      {serviceRequest.scheduling.urgency === 'urgent' ? 'Urgente' :
                       serviceRequest.scheduling.urgency === 'high' ? 'Alta' :
                       serviceRequest.scheduling.urgency === 'medium' ? 'Média' : 'Baixa'}
                      {serviceRequest.scheduling.flexible && ' (Flexível)'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Photos */}
            {images.length > 0 && (
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Fotos do Problema</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {images.map((imageUrl, index) => (
                    <ImageItem key={index} imageUrl={imageUrl} index={index} />
                  ))}
                </div>
              </div>
            )}

            {/* Location */}
            {serviceRequest.location && (
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Localização</h3>
                <div className="flex items-start space-x-3 mb-4">
                  <MapPin className="h-5 w-5 text-purple-400 mt-1" />
                  <div>
                    <p className="text-white font-medium">
                      {serviceRequest.location.address || 
                       `${serviceRequest.location.city || ''}, ${serviceRequest.location.state || ''}`.trim() ||
                       'Endereço não informado'}
                    </p>
                    {serviceRequest.location.city && serviceRequest.location.state && (
                      <p className="text-gray-400 text-sm">
                        {serviceRequest.location.city}, {serviceRequest.location.state}
                        {serviceRequest.location.cep && ` - ${serviceRequest.location.cep}`}
                      </p>
                    )}
                  </div>
                </div>
                
                {/* Map Component */}
                {(serviceRequest.location.lat && serviceRequest.location.lng) || serviceRequest.location.address ? (
                  <MapView
                    location={{
                      address: serviceRequest.location.address,
                      city: serviceRequest.location.city,
                      state: serviceRequest.location.state,
                      lat: serviceRequest.location.lat || serviceRequest.location.coordinates?.lat,
                      lng: serviceRequest.location.lng || serviceRequest.location.coordinates?.lng,
                    }}
                    showRouteButtons={true}
                    height="400px"
                  />
                ) : (
                  <div className="bg-gray-700/50 rounded-lg p-8 text-center">
                    <MapPin className="h-12 w-12 text-gray-500 mx-auto mb-2" />
                    <p className="text-gray-400">Localização não disponível</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Client Info */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Informações do Cliente</h3>
              
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center">
                  {clientData?.photoURL ? (
                    <img src={clientData.photoURL} alt={clientData.name || 'Cliente'} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <User className="h-8 w-8 text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-white font-semibold">{clientData?.name || clientData?.displayName || 'Cliente'}</h4>
                    {clientData?.verified && (
                      <Shield className="h-4 w-4 text-green-400" />
                    )}
                  </div>
                  {clientData?.email && (
                    <p className="text-gray-400 text-sm">{clientData.email}</p>
                  )}
                  {clientData?.createdAt && (
                    <p className="text-gray-400 text-xs mt-1">
                      Membro desde {clientData.createdAt.toDate ? 
                        clientData.createdAt.toDate().getFullYear() : 
                        new Date(clientData.createdAt).getFullYear()}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {clientData?.phone && (
                  <a 
                    href={`tel:${clientData.phone}`}
                    className="flex items-center justify-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded-lg transition-all"
                  >
                    <Phone className="h-4 w-4" />
                    <span className="text-sm">Ligar</span>
                  </a>
                )}
                <button 
                  onClick={handleStartChat}
                  className="flex items-center justify-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded-lg transition-all"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span className="text-sm">Chat</span>
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Link 
                href={`/professional/jobs/${params.id}/proposal`}
                className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-500 text-white py-4 px-6 rounded-lg font-semibold transition-all transform hover:scale-105 text-center block"
              >
                Enviar Proposta
              </Link>
              
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-3 px-6 rounded-lg font-medium transition-all">
                Salvar para Depois
              </button>
            </div>

            {/* Warning */}
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-red-400 mt-0.5" />
                <div>
                  <h4 className="text-red-400 font-semibold text-sm">Importante</h4>
                  <p className="text-red-300 text-sm mt-1">
                    Certifique-se de ter as ferramentas necessárias antes de aceitar o trabalho.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

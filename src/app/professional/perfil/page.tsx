'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db, storage } from '@/lib/firebase';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Settings as SettingsIcon, Award, LogOut, Sun, Moon,
  Bell, Lock, Globe, Eye, HelpCircle, Shield, ChevronRight,
  User, Mail, CreditCard, Database, Trash2, Star, BadgeCheck,
  Edit3, Save, X, Upload, FileText, Camera, Target, Briefcase,
  Phone, MapPin, Calendar, AlertTriangle, XCircle
} from 'lucide-react';
import ProfessionalBottomNav from '@/components/ProfessionalBottomNav';
import SponsorsBanner from '@/components/SponsorsBanner';
import { listenToUserReviews } from '@/services/reviews';
import { Review } from '@/types/firebase';
import { listenToUserSubscription, Subscription } from '@/services/subscriptions';

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  cnpj?: string;
  profession: string;
  experience: string;
  description: string;
  address: string;
  rating: number;
  reviewsCount: number;
  completedJobs: number;
  verified: boolean;
  specialties: string[];
  photoURL?: string;
  documents?: {
    cpf?: string;
    cnpj?: string;
    rg?: string;
    addressProof?: string;
    portfolio?: string[];
  };
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  verificationRejectionReason?: string;
  language?: string;
}

export default function ProfessionalProfilePage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState<ProfileData>({
    name: '',
    email: '',
    phone: '',
    cpf: '',
    cnpj: '',
    profession: '',
    experience: '',
    description: '',
    address: '',
    rating: 0,
    reviewsCount: 0,
    completedJobs: 0,
    verified: false,
    specialties: [],
    documents: {}
  });

  useEffect(() => {
    if (!user) return;

    const loadProfile = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          const profileData: ProfileData = {
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            cpf: data.cpf || '',
            cnpj: data.cnpj || '',
            profession: data.profession || '',
            experience: data.experience || '',
            description: data.description || '',
            address: data.address || '',
            rating: data.rating || 0,
            reviewsCount: data.reviewsCount || 0,
            completedJobs: data.completedJobs || 0,
            verified: data.verified || false,
            specialties: data.specialties || [],
            photoURL: data.photoURL || data.avatar || null,
            documents: data.documents || {},
            verificationStatus: data.verificationStatus || undefined,
            verificationRejectionReason: data.verificationRejectionReason || undefined,
            language: data.language || 'pt-BR'
          };
          setProfile(profileData);
          setFormData({
            ...profileData,
            documents: profileData.documents || {}
          });
          setPhotoPreview(profileData.photoURL || null);
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = listenToUserReviews(user.uid, (reviewsData) => {
      setReviews(reviewsData);
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = listenToUserSubscription(user.uid, (sub) => {
      setSubscription(sub);
    });
    return () => unsubscribe();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    
    if (!formData.cpf && !formData.cnpj) {
      alert('⚠️ CPF ou CNPJ é obrigatório! Por favor, preencha um dos campos.');
      return;
    }
    
    setSaving(true);
    try {
      const updateData: any = {
        name: formData.name,
        phone: formData.phone,
        cpf: formData.cpf,
        profession: formData.profession,
        experience: formData.experience,
        description: formData.description,
        address: formData.address,
        specialties: formData.specialties,
        documents: formData.documents
      };
      
      if (formData.cnpj) {
        updateData.cnpj = formData.cnpj;
      }
      
      if (photoPreview) {
        updateData.photoURL = photoPreview;
        updateData.avatar = photoPreview;
      }
      
      await updateDoc(doc(db, 'users', user.uid), updateData);
      
      setProfile({ ...formData, photoURL: photoPreview || undefined });
      setEditing(false);
      alert('✅ Perfil salvo com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      alert('Erro ao salvar perfil. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoSelect = () => {
    photoInputRef.current?.click();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploadingPhoto(true);
    try {
      if (file.size > 5 * 1024 * 1024) {
        alert('A imagem é muito grande. Máximo: 5MB');
        setUploadingPhoto(false);
        return;
      }

      if (!file.type.startsWith('image/')) {
        alert('Por favor, selecione uma imagem válida.');
        setUploadingPhoto(false);
        return;
      }

      const fileExtension = file.name.split('.').pop() || 'jpg';
      const fileName = `avatar_${Date.now()}.${fileExtension}`;
      const storagePath = `avatars/${user.uid}/${fileName}`;
      const storageRef = ref(storage, storagePath);
      
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      
      setPhotoPreview(downloadURL);
      await updateDoc(doc(db, 'users', user.uid), {
        photoURL: downloadURL,
        avatar: downloadURL
      });
      
      alert('✅ Foto de perfil atualizada com sucesso!');
    } catch (error) {
      console.error('Erro ao fazer upload da foto:', error);
      alert('Erro ao fazer upload da foto. Tente novamente.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDocumentSelect = async (documentType: 'cpf' | 'cnpj' | 'rg' | 'addressProof') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !user) return;

      setUploadingDocument(true);
      try {
        if (file.size > 10 * 1024 * 1024) {
          alert('O arquivo é muito grande. Máximo: 10MB');
          setUploadingDocument(false);
          return;
        }

        const fileExtension = file.name.split('.').pop() || 'pdf';
        const fileName = `${documentType}_${Date.now()}.${fileExtension}`;
        const storagePath = `professional-documents/${user.uid}/${fileName}`;
        const storageRef = ref(storage, storagePath);
        
        await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(storageRef);
        
        const currentDocuments = formData.documents || {};
        const updatedDocuments = {
          ...currentDocuments,
          [documentType]: downloadURL
        };
        
        // Verificar se é o primeiro documento ou se já tinha documentos
        const hasDocuments = Object.keys(currentDocuments).length > 0;
        const isFirstDocument = !hasDocuments;
        
        setFormData({ ...formData, documents: updatedDocuments });
        
        // Atualizar no Firestore
        const updateData: any = {
          documents: updatedDocuments
        };
        
        // Se é o primeiro documento, marcar como pendente e criar notificação para admin
        if (isFirstDocument) {
          updateData.verificationStatus = 'pending';
          updateData.verificationRequestedAt = serverTimestamp();
          
          // Criar notificação para o admin
          try {
            const { createNotification } = await import('@/services/notifications');
            
            // Buscar admin IDs (usuários com type === 'admin')
            const { collection, query, where, getDocs } = await import('firebase/firestore');
            const adminsQuery = query(
              collection(db, 'users'),
              where('type', '==', 'admin')
            );
            const adminsSnapshot = await getDocs(adminsQuery);
            
            // Enviar notificação para todos os admins
            const notificationPromises = adminsSnapshot.docs.map(adminDoc => 
              createNotification({
                userId: adminDoc.id,
                userType: 'admin',
                type: 'system_update',
                title: '📋 Nova Solicitação de Verificação',
                message: `${profile?.name || 'Um profissional'} enviou documentos para verificação. Revise no painel de profissionais.`,
                data: {
                  professionalId: user.uid,
                  professionalName: profile?.name || 'Profissional',
                  action: 'review_verification'
                },
                priority: 'high'
              })
            );
            
            await Promise.all(notificationPromises);
          } catch (notifError) {
            console.error('Erro ao criar notificação para admin:', notifError);
            // Não bloquear o upload se a notificação falhar
          }
        }
        
        await updateDoc(doc(db, 'users', user.uid), updateData);
        
        alert(`✅ Documento ${documentType.toUpperCase()} enviado com sucesso! ${isFirstDocument ? 'Aguarde a verificação do admin.' : 'Documento atualizado.'}`);
      } catch (error) {
        console.error('Erro ao fazer upload do documento:', error);
        alert('Erro ao fazer upload do documento. Tente novamente.');
      } finally {
        setUploadingDocument(false);
      }
    };
    input.click();
  };

  const handleCancel = () => {
    setFormData(profile || formData);
    setEditing(false);
  };

  const settingsSections = [
    {
      title: 'Conta Profissional',
      items: [
        { 
          icon: User, 
          label: 'Dados Pessoais', 
          description: 'Nome, email, telefone',
          action: () => setEditing(!editing),
          editable: true
        },
        { icon: BadgeCheck, label: 'Verificação', href: '#verificacao', description: profile?.verified ? 'Perfil verificado' : 'Aguardando verificação' },
        { icon: Lock, label: 'Senha e Segurança', href: '/professional/change-password', description: 'Alterar senha' },
        { icon: CreditCard, label: 'Carteira', href: '/professional/carteira', description: 'Saldo e pagamentos' }
      ]
    },
    {
      title: 'Preferências',
      items: [
        { 
          icon: theme === 'dark' ? Sun : Moon, 
          label: 'Tema', 
          description: theme === 'dark' ? 'Mudar para claro' : 'Mudar para escuro',
          action: toggleTheme,
          toggle: true
        },
        { icon: Globe, label: 'Idioma', href: '/professional/language', description: profile?.language === 'en' ? 'English' : profile?.language === 'es' ? 'Español' : 'Português (Brasil)' },
        { icon: Bell, label: 'Notificações', href: '/professional/notifications', description: 'Ver notificações' }
      ]
    },
    {
      title: 'Serviços',
      items: [
        { icon: Star, label: 'Categorias', href: '/professional/categories', description: 'Especialidades e serviços' },
        { icon: Eye, label: 'Visibilidade', href: '/professional/visibility', description: 'Controle de perfil público' }
      ]
    },
    {
      title: 'Privacidade',
      items: [
        { icon: Shield, label: 'Privacidade e Dados', href: '/professional/privacy', description: 'Controle seus dados' },
        { icon: Database, label: 'Baixar Dados', href: '#', description: 'Exportar informações' }
      ]
    },
    {
      title: 'Suporte',
      items: [
        { icon: HelpCircle, label: 'Central de Ajuda', href: '/professional/help', description: 'FAQs e suporte' },
        { icon: Mail, label: 'Contato', href: '/professional/contact', description: 'Fale conosco' }
      ]
    }
  ];

  if (loading) {
    return (
      <div className="layout-professional min-h-screen pb-24 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando perfil...</p>
        </div>
      </div>
    );
  }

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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        {/* Page Header - Compacto */}
        <div className="mb-4 sm:mb-6">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--primary-orange)]/10 rounded-full -translate-y-12 translate-x-12"></div>
            
            <div className="relative z-10 flex items-center gap-3">
              <div className="p-2 sm:p-2.5 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0">
                <SettingsIcon className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--primary-orange)]" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  Configurações
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  Gerencie sua conta profissional
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Stats - Compacto */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6">
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4 text-center">
            <div className="flex items-center justify-center mb-1 sm:mb-2">
              <Star className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)] mr-1 sm:mr-2" />
              <span className="text-lg sm:text-xl font-black text-white">{profile?.rating || '0.0'}</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-400">Avaliação</p>
            <p className="text-xs text-gray-500">({profile?.reviewsCount || 0})</p>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4 text-center">
            <div className="flex items-center justify-center mb-1 sm:mb-2">
              <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)] mr-1 sm:mr-2" />
              <span className="text-lg sm:text-xl font-black text-white">{profile?.completedJobs || 0}</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-400">Trabalhos</p>
            <p className="text-xs text-gray-500">Concluídos</p>
          </div>

          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-lg p-3 sm:p-4 text-center">
            <div className="flex items-center justify-center mb-1 sm:mb-2">
              <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)] mr-1 sm:mr-2" />
              <span className="text-lg sm:text-xl font-black text-white">{profile?.verified ? '✓' : '✗'}</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-400">Verificado</p>
            <p className="text-xs text-gray-500">{profile?.verified ? 'Sim' : 'Não'}</p>
          </div>
        </div>

        {/* 🔥 FOTO DE PERFIL - Compacto */}
        <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-5 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div className="relative flex-shrink-0">
              {photoPreview ? (
                <img 
                  src={photoPreview} 
                  alt="Foto de perfil" 
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-[var(--primary-orange)]"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 flex items-center justify-center border-2 border-[var(--primary-orange)]">
                  <User className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
                </div>
              )}
              <button
                onClick={handlePhotoSelect}
                disabled={uploadingPhoto}
                className="absolute -bottom-0.5 -right-0.5 w-5 h-5 sm:w-6 sm:h-6 bg-[var(--primary-orange)] rounded-full text-white hover:bg-orange-600 transition-colors disabled:opacity-50 flex items-center justify-center"
                title="Alterar foto"
              >
                {uploadingPhoto ? (
                  <div className="animate-spin w-3 h-3 sm:w-3.5 sm:h-3.5 border-2 border-white border-t-transparent rounded-full"></div>
                ) : (
                  <Camera className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                )}
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>
            <div className="flex-1 text-center sm:text-left min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-white mb-1 sm:mb-2">Foto de Perfil</h3>
              <p className="text-xs sm:text-sm text-gray-400 mb-3 sm:mb-4">Adicione uma foto para que os clientes possam te conhecer melhor</p>
              <button
                onClick={handlePhotoSelect}
                disabled={uploadingPhoto}
                className="w-full sm:w-auto px-3 sm:px-4 py-1.5 sm:py-2 bg-[var(--primary-orange)] hover:bg-orange-600 text-white rounded-lg text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Upload className="h-3 w-3 sm:h-4 sm:w-4" />
                {uploadingPhoto ? 'Enviando...' : 'Alterar Foto'}
              </button>
            </div>
          </div>
        </div>

        {/* Profile Form - Only show when editing */}
        {editing && (
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 mb-4 sm:mb-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl font-bold text-white">Editar Dados Pessoais</h2>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={handleCancel}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-all text-sm sm:text-base"
                >
                  <X className="h-4 w-4" />
                  <span className="font-semibold">Cancelar</span>
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all disabled:opacity-50 text-sm sm:text-base"
                >
                  <Save className="h-4 w-4" />
                  <span className="font-semibold">{saving ? 'Salvando...' : 'Salvar'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-4 sm:space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Nome Completo</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Seu nome completo"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                  <p className="text-gray-400">{profile?.email || 'Não informado'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Telefone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    CPF <span className="text-red-400">*</span>
                  </label>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={formData.cpf}
                      onChange={(e) => setFormData({...formData, cpf: e.target.value})}
                      className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                      placeholder="000.000.000-00"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => handleDocumentSelect('cpf')}
                      disabled={uploadingDocument}
                      className="w-full px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <FileText className="h-3 w-3" />
                      {formData.documents?.cpf ? 'Documento enviado ✓' : 'Enviar documento CPF'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    CNPJ <span className="text-gray-500 text-xs">(opcional)</span>
                  </label>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={formData.cnpj || ''}
                      onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
                      className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                      placeholder="00.000.000/0000-00"
                    />
                    <button
                      type="button"
                      onClick={() => handleDocumentSelect('cnpj')}
                      disabled={uploadingDocument}
                      className="w-full px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <FileText className="h-3 w-3" />
                      {formData.documents?.cnpj ? 'Documento enviado ✓' : 'Enviar documento CNPJ'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Profissão</label>
                  <input
                    type="text"
                    value={formData.profession}
                    onChange={(e) => setFormData({...formData, profession: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Ex: Eletricista, Encanador..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Experiência</label>
                  <input
                    type="text"
                    value={formData.experience}
                    onChange={(e) => setFormData({...formData, experience: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Ex: 5 anos, Especialista..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Endereço</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Rua, número, bairro, cidade"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Descrição</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    rows={4}
                    className="w-full px-4 py-3 bg-neutral-black/50 border border-[var(--primary-orange)]/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    placeholder="Conte um pouco sobre você e seus serviços..."
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Settings Sections */}
        <div className="space-y-4 sm:space-y-5">
          {settingsSections.map((section, sectionIndex) => (
            <div key={sectionIndex}>
              <h2 className="text-base sm:text-lg font-bold mb-2 sm:mb-3 px-2 text-white">
                {section.title}
              </h2>
              <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl overflow-hidden">
                {section.items.map((item, itemIndex) => {
                  const Icon = item.icon;
                  const isLast = itemIndex === section.items.length - 1;
                  
                  if (item.action) {
                    return (
                      <button
                        key={itemIndex}
                        onClick={item.action}
                        className={`w-full flex items-center justify-between p-3 sm:p-4 transition-all hover:bg-neutral-black/50 ${
                          !isLast ? 'border-b border-neutral-black-lighter' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                          <div className="p-1.5 sm:p-2 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0">
                            <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
                          </div>
                          <div className="text-left min-w-0 flex-1">
                            <p className="font-semibold text-white text-sm sm:text-base truncate">{item.label}</p>
                            <p className="text-xs sm:text-sm text-gray-400 truncate">{item.description}</p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600 flex-shrink-0 ml-2" />
                      </button>
                    );
                  }
                  
                  return (
                    <Link
                      key={itemIndex}
                      href={item.href || '#'}
                      className={`flex items-center justify-between p-3 sm:p-4 transition-all hover:bg-neutral-black/50 ${
                        !isLast ? 'border-b border-neutral-black-lighter' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                        <div className="p-1.5 sm:p-2 bg-[var(--primary-orange)]/20 rounded-lg flex-shrink-0">
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-white text-sm sm:text-base truncate">{item.label}</p>
                          <p className="text-xs sm:text-sm text-gray-400 truncate">{item.description}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600 flex-shrink-0 ml-2" />
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* 🔥 SEÇÃO DE DOCUMENTOS PARA VERIFICAÇÃO */}
          <div id="verificacao">
            <h2 className="text-base sm:text-lg font-bold mb-2 sm:mb-3 px-2 text-white">
              Documentos para Verificação
            </h2>
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-5">
              <p className="text-xs sm:text-sm text-gray-400 mb-4 sm:mb-5">
                Envie seus documentos para que possamos verificar sua identidade e aprovar seu perfil profissional.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                <button
                  onClick={() => handleDocumentSelect('cpf')}
                  disabled={uploadingDocument}
                  className={`p-3 sm:p-4 border-2 rounded-lg sm:rounded-xl transition-all flex items-center justify-between ${
                    formData.documents?.cpf 
                      ? 'border-green-500 bg-green-500/10' 
                      : 'border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <FileText className={`h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 ${formData.documents?.cpf ? 'text-green-400' : 'text-[var(--primary-orange)]'}`} />
                    <div className="text-left min-w-0 flex-1">
                      <p className="font-semibold text-white text-sm sm:text-base truncate">CPF</p>
                      <p className="text-xs text-gray-400 truncate">
                        {formData.documents?.cpf ? 'Enviado ✓' : 'Enviar documento'}
                      </p>
                    </div>
                  </div>
                  {formData.documents?.cpf && <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0 ml-2" />}
                </button>

                <button
                  onClick={() => handleDocumentSelect('cnpj')}
                  disabled={uploadingDocument}
                  className={`p-3 sm:p-4 border-2 rounded-lg sm:rounded-xl transition-all flex items-center justify-between ${
                    formData.documents?.cnpj 
                      ? 'border-green-500 bg-green-500/10' 
                      : 'border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <FileText className={`h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 ${formData.documents?.cnpj ? 'text-green-400' : 'text-[var(--primary-orange)]'}`} />
                    <div className="text-left min-w-0 flex-1">
                      <p className="font-semibold text-white text-sm sm:text-base truncate">CNPJ</p>
                      <p className="text-xs text-gray-400 truncate">
                        {formData.documents?.cnpj ? 'Enviado ✓' : 'Enviar documento'}
                      </p>
                    </div>
                  </div>
                  {formData.documents?.cnpj && <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0 ml-2" />}
                </button>

                <button
                  onClick={() => handleDocumentSelect('rg')}
                  disabled={uploadingDocument}
                  className={`p-3 sm:p-4 border-2 rounded-lg sm:rounded-xl transition-all flex items-center justify-between ${
                    formData.documents?.rg 
                      ? 'border-green-500 bg-green-500/10' 
                      : 'border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <FileText className={`h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 ${formData.documents?.rg ? 'text-green-400' : 'text-[var(--primary-orange)]'}`} />
                    <div className="text-left min-w-0 flex-1">
                      <p className="font-semibold text-white text-sm sm:text-base truncate">RG</p>
                      <p className="text-xs text-gray-400 truncate">
                        {formData.documents?.rg ? 'Enviado ✓' : 'Enviar documento'}
                      </p>
                    </div>
                  </div>
                  {formData.documents?.rg && <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0 ml-2" />}
                </button>

                <button
                  onClick={() => handleDocumentSelect('addressProof')}
                  disabled={uploadingDocument}
                  className={`p-3 sm:p-4 border-2 rounded-lg sm:rounded-xl transition-all flex items-center justify-between ${
                    formData.documents?.addressProof 
                      ? 'border-green-500 bg-green-500/10' 
                      : 'border-[var(--primary-orange)]/30 hover:border-[var(--primary-orange)]/60'
                  }`}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <FileText className={`h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 ${formData.documents?.addressProof ? 'text-green-400' : 'text-[var(--primary-orange)]'}`} />
                    <div className="text-left min-w-0 flex-1">
                      <p className="font-semibold text-white text-sm sm:text-base truncate">Comprovante</p>
                      <p className="text-xs text-gray-400 truncate">
                        {formData.documents?.addressProof ? 'Enviado ✓' : 'Enviar documento'}
                      </p>
                    </div>
                  </div>
                  {formData.documents?.addressProof && <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 flex-shrink-0 ml-2" />}
                </button>
              </div>

              {uploadingDocument && (
                <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-sm text-blue-400 flex items-center gap-2">
                    <div className="animate-spin w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full"></div>
                    Enviando documento...
                  </p>
                </div>
              )}

              {profile?.verified && (
                <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <p className="text-sm text-green-400 flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    ✅ Perfil verificado pelo admin
                  </p>
                </div>
              )}
              
              {profile?.verificationStatus === 'pending' && !profile?.verified && (
                <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <p className="text-sm text-yellow-400 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    ⏳ Aguardando verificação do admin. Seus documentos estão em análise.
                  </p>
                </div>
              )}
              
              {profile?.verificationStatus === 'rejected' && !profile?.verified && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-sm text-red-400 flex items-start gap-2">
                    <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>
                      ❌ Verificação rejeitada. 
                      {profile?.verificationRejectionReason && (
                        <span className="block mt-1 text-xs">{profile.verificationRejectionReason}</span>
                      )}
                      Por favor, revise seus documentos e envie novamente.
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 🔥 BANNERS DE PATROCÍNIO */}
          <div>
            <h2 className="text-base sm:text-lg font-bold mb-2 sm:mb-3 px-2 text-white flex items-center gap-2">
              <Target className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--primary-orange)]" />
              Patrocinadores
            </h2>
            <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6">
              <SponsorsBanner userType="professional" />
            </div>
          </div>

          {/* Danger Zone */}
          <div>
            <h2 className="text-base sm:text-lg font-bold mb-2 sm:mb-3 px-2 text-red-500">
              Zona de Perigo
            </h2>
            <div className="bg-neutral-black-light/50 border border-red-500/30 rounded-xl overflow-hidden">
              <button
                onClick={() => {
                  if (confirm('Tem certeza que deseja desativar sua conta profissional?')) {
                    alert('Funcionalidade será implementada');
                  }
                }}
                className="w-full flex items-center justify-between p-3 sm:p-4 transition-all hover:bg-red-500/10"
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <div className="p-1.5 sm:p-2 bg-red-500/20 rounded-lg flex-shrink-0">
                    <Trash2 className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <p className="font-semibold text-red-500 text-sm sm:text-base">
                      Desativar Conta
                    </p>
                    <p className="text-xs sm:text-sm text-gray-400">
                      Pausar atividades profissionais
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 flex-shrink-0 ml-2" />
              </button>
            </div>
          </div>

          {/* App Info */}
          <div className="bg-neutral-black-light/50 border border-[var(--primary-orange)]/30 rounded-xl p-4 sm:p-6 text-center">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <Award className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
            </div>
            <h3 className="font-bold text-white mb-1 text-sm sm:text-base">AjeitaKi Pro</h3>
            <p className="text-xs sm:text-sm text-gray-400">Versão 1.0.0</p>
            <div className="mt-3 sm:mt-4 flex justify-center gap-3 sm:gap-4 text-xs">
              <Link href="#" className="text-[var(--primary-orange)] hover:underline">
                Termos de Uso
              </Link>
              <Link href="#" className="text-[var(--primary-orange)] hover:underline">
                Privacidade
              </Link>
            </div>
          </div>
        </div>
      </div>

      <ProfessionalBottomNav />
    </div>
  );
}

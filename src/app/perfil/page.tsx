'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { auth, db, storage } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User, Mail, Phone, MapPin, Edit2, Save, X, Zap,
  Settings, LogOut, Sun, Moon, Camera, Shield, Bell, Loader2
} from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import { fetchCEPWithCoordinates, validateCEP } from '@/services/cep';
import { applyCEPMask } from '@/utils/cepMask';

export default function PerfilPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    cep: '',
    photoURL: ''
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loadingCEP, setLoadingCEP] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    if (!user) return;
    
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        const photoURL = data.photoURL || user.photoURL || '';
        setProfileData({
          name: data.name || user.displayName || '',
          email: data.email || user.email || '',
          phone: data.phone || '',
          address: data.address || '',
          city: data.city || '',
          state: data.state || '',
          cep: data.cep || '',
          photoURL: photoURL
        });
        if (photoURL) {
          setPhotoPreview(photoURL);
        }
      } else {
        const photoURL = user.photoURL || '';
        setProfileData({
          name: user.displayName || '',
          email: user.email || '',
          phone: '',
          address: '',
          city: '',
          state: '',
          cep: '',
          photoURL: photoURL
        });
        if (photoURL) {
          setPhotoPreview(photoURL);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name: profileData.name,
        email: profileData.email,
        phone: profileData.phone,
        address: profileData.address,
        city: profileData.city,
        state: profileData.state,
        cep: profileData.cep,
        photoURL: profileData.photoURL
      });
      setEditing(false);
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      alert('Erro ao salvar perfil. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoSelect = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && user) {
        await handlePhotoUpload(file);
      }
    };
    input.click();
  };

  const handlePhotoUpload = async (file: File) => {
    if (!user) return;

    setUploadingPhoto(true);
    try {
      console.log('📤 Iniciando upload de foto de perfil...');
      console.log('📤 Arquivo:', file.name, 'Tamanho:', file.size, 'bytes');
      
      // Validar tamanho do arquivo (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('A imagem é muito grande. Por favor, escolha uma imagem menor que 5MB.');
        setUploadingPhoto(false);
        return;
      }

      // Validar tipo do arquivo
      if (!file.type.startsWith('image/')) {
        alert('Por favor, selecione uma imagem válida.');
        setUploadingPhoto(false);
        return;
      }

      const fileExtension = file.name.split('.').pop() || 'jpg';
      const fileName = `avatar_${Date.now()}.${fileExtension}`;
      const storagePath = `avatars/${user.uid}/${fileName}`;
      const storageRef = ref(storage, storagePath);
      
      console.log('📤 Caminho no Storage:', storagePath);
      
      // Fazer upload
      const snapshot = await uploadBytes(storageRef, file);
      console.log('✅ Upload concluído, obtendo URL...');
      
      // Obter URL de download
      const downloadURL = await getDownloadURL(snapshot.ref);
      console.log('✅ Foto de perfil enviada com sucesso!');
      console.log('✅ URL da foto:', downloadURL);
      
      // Atualizar preview
      setPhotoPreview(downloadURL);
      
      // Atualizar perfil no Firestore
      await updateDoc(doc(db, 'users', user.uid), {
        photoURL: downloadURL
      });
      
      // Atualizar estado local
      setProfileData(prev => ({ ...prev, photoURL: downloadURL }));
      
      console.log('✅ Foto de perfil salva com sucesso!');
    } catch (error: any) {
      console.error('❌ Erro ao fazer upload da foto:', error);
      console.error('❌ Código do erro:', error.code);
      console.error('❌ Mensagem do erro:', error.message);
      
      let errorMessage = 'Erro ao fazer upload da foto. Tente novamente.';
      
      if (error.code === 'storage/unauthorized') {
        errorMessage = 'Você não tem permissão para fazer upload. Verifique as regras do Storage.';
      } else if (error.code === 'storage/quota-exceeded') {
        errorMessage = 'Limite de armazenamento excedido.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      alert(errorMessage);
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) {
    return (
      <div className="layout-client min-h-screen flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Profile Header */}
        <div className={`rounded-2xl p-6 sm:p-8 mb-8 border ${
          theme === 'dark'
            ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
            : 'bg-white border-[var(--primary-orange)]/20'
        }`}>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              {photoPreview ? (
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[var(--primary-orange)]">
                  <img 
                    src={photoPreview} 
                    alt="Foto de perfil" 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Se a imagem falhar ao carregar, mostrar inicial
                      setPhotoPreview(null);
                    }}
                  />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 flex items-center justify-center text-white text-3xl font-bold">
                  {profileData.name.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <button 
                onClick={handlePhotoSelect}
                disabled={uploadingPhoto}
                className={`absolute bottom-0 right-0 p-2 bg-[var(--primary-orange)] text-white rounded-full shadow-lg hover:bg-orange-600 transition-colors ${
                  uploadingPhoto ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Alterar foto de perfil"
              >
                {uploadingPhoto ? (
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h1 className={`text-2xl sm:text-3xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                {profileData.name || 'Usuário'}
              </h1>
              <p className={`${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {profileData.email}
              </p>
            </div>

            <button
              onClick={() => editing ? setEditing(false) : setEditing(true)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                editing
                  ? theme === 'dark'
                    ? 'border-red-500/50 text-red-400 hover:bg-red-500/10'
                    : 'border-red-500 text-red-600 hover:bg-red-50'
                  : theme === 'dark'
                    ? 'border-[var(--primary-orange)]/50 text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/10'
                    : 'border-[var(--primary-orange)] text-[var(--primary-orange)] hover:bg-[var(--primary-orange)]/5'
              }`}
            >
              {editing ? (
                <>
                  <X className="h-4 w-4" />
                  Cancelar
                </>
              ) : (
                <>
                  <Edit2 className="h-4 w-4" />
                  Editar
                </>
              )}
            </button>
          </div>
        </div>

        {/* Profile Info */}
        <div className={`rounded-2xl p-6 border ${
          theme === 'dark'
            ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
            : 'bg-white border-gray-200'
        }`}>
          <h2 className={`text-xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
            Informações Pessoais
          </h2>

                <div className="space-y-4">
                <div>
              <label className={`flex items-center gap-2 text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                <User className="h-4 w-4" />
                Nome Completo
                      </label>
              <input
                type="text"
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                disabled={!editing}
                className={`w-full px-4 py-3 rounded-lg border transition-all ${
                  editing
                    ? 'focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50'
                    : 'cursor-not-allowed opacity-60'
                } ${
                  theme === 'dark'
                    ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                    : 'bg-white border-gray-300 text-neutral-black'
                }`}
              />
            </div>
            
              <div>
              <label className={`flex items-center gap-2 text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                <Mail className="h-4 w-4" />
                Email
              </label>
                <input
                type="email"
                value={profileData.email}
                disabled
                className={`w-full px-4 py-3 rounded-lg border cursor-not-allowed opacity-60 ${
                  theme === 'dark'
                    ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                    : 'bg-white border-gray-300 text-neutral-black'
                }`}
                />
              </div>
              
              <div>
              <label className={`flex items-center gap-2 text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                <Phone className="h-4 w-4" />
                Telefone
              </label>
                <input
                type="tel"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                disabled={!editing}
                className={`w-full px-4 py-3 rounded-lg border transition-all ${
                  editing
                    ? 'focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50'
                    : 'cursor-not-allowed opacity-60'
                } ${
                  theme === 'dark'
                    ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                    : 'bg-white border-gray-300 text-neutral-black'
                }`}
                placeholder="(00) 00000-0000"
                />
              </div>
              
              <div>
              <label className={`flex items-center gap-2 text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                <MapPin className="h-4 w-4" />
                CEP
              </label>
                <div className="relative">
                  <input
                    type="text"
                    value={profileData.cep}
                    onChange={async (e) => {
                      const masked = applyCEPMask(e.target.value);
                      setProfileData({ ...profileData, cep: masked });
                      setCepError(null);

                      // Buscar CEP automaticamente quando completo
                      if (validateCEP(masked)) {
                        setLoadingCEP(true);
                        try {
                          const addressData = await fetchCEPWithCoordinates(masked);
                          if (addressData) {
                            setProfileData(prev => ({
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
                    disabled={!editing}
                    placeholder="00000-000"
                    maxLength={9}
                    className={`w-full px-4 py-3 rounded-lg border transition-all ${
                      editing
                        ? 'focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50'
                        : 'cursor-not-allowed opacity-60'
                    } ${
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
                {profileData.cep && validateCEP(profileData.cep) && !loadingCEP && !cepError && (
                  <p className="mt-1 text-xs text-green-500">✓ CEP válido</p>
                )}
              </div>

              <div>
              <label className={`flex items-center gap-2 text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                <MapPin className="h-4 w-4" />
                Endereço
              </label>
                <input
                type="text"
                value={profileData.address}
                onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                disabled={!editing}
                className={`w-full px-4 py-3 rounded-lg border transition-all ${
                  editing
                    ? 'focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50'
                    : 'cursor-not-allowed opacity-60'
                } ${
                  theme === 'dark'
                    ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                    : 'bg-white border-gray-300 text-neutral-black'
                }`}
                placeholder="Rua, Número"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`flex items-center gap-2 text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Cidade
                </label>
                <input
                  type="text"
                  value={profileData.city}
                  onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                  disabled={!editing}
                  className={`w-full px-4 py-3 rounded-lg border transition-all ${
                    editing
                      ? 'focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50'
                      : 'cursor-not-allowed opacity-60'
                  } ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                  placeholder="Cidade"
                />
              </div>

              <div>
                <label className={`flex items-center gap-2 text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  Estado
                </label>
                <select
                  value={profileData.state}
                  onChange={(e) => setProfileData({ ...profileData, state: e.target.value })}
                  disabled={!editing}
                  className={`w-full px-4 py-3 rounded-lg border transition-all ${
                    editing
                      ? 'focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50'
                      : 'cursor-not-allowed opacity-60'
                  } ${
                    theme === 'dark'
                      ? 'bg-neutral-black/50 border-[var(--primary-orange)]/30 text-white'
                      : 'bg-white border-gray-300 text-neutral-black'
                  }`}
                >
                  <option value="">Selecione</option>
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
            
            {editing && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white font-bold rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="h-5 w-5" />
                    Salvar Alterações
                  </>
                )}
                </button>
            )}
          </div>
            </div>
            
        {/* Quick Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
          <div className={`rounded-xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
                <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg">
                  <Bell className="h-5 w-5 text-[var(--primary-orange)]" />
                </div>
                  <div>
                  <h3 className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                    Notificações
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Ativadas
                  </p>
                </div>
              </div>
              <div className="relative inline-block w-12 h-6 transition duration-200 ease-in-out bg-[var(--primary-orange)] rounded-full">
                <span className="absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform duration-200 ease-in-out transform translate-x-6"></span>
                  </div>
                </div>
              </div>

          <div className={`rounded-xl p-6 border ${
            theme === 'dark'
              ? 'bg-neutral-black-light/50 border-[var(--primary-orange)]/30'
              : 'bg-white border-gray-200'
          }`}>
                <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[var(--primary-orange)]/20 rounded-lg">
                  <Shield className="h-5 w-5 text-[var(--primary-orange)]" />
                </div>
                  <div>
                  <h3 className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-neutral-black'}`}>
                    Privacidade
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Configurar
                  </p>
                </div>
              </div>
              <Settings className={`h-5 w-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}

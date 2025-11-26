"use client";

import { useEffect, useMemo, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { createUserWithEmailAndPassword, updateProfile, signInWithPopup, GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Wrench, User, Mail, Lock, ArrowRight, Shield, AlertTriangle, Phone, Briefcase, MapPin, Star, Gift } from 'lucide-react';
import { applyReferralCode, getOrCreateReferralCode } from '@/services/referrals';

type Role = 'client' | 'professional';

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = (searchParams.get('type') === 'professional' ? 'professional' : 'client') as Role;
  const [role, setRole] = useState<Role>(initialRole);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    referralCode: '', // Código de indicação
    // Professional extras
    cpfCnpj: '',
    phone: '',
    profession: '',
    city: '',
    state: '',
    experience: '',
    specialties: ''
  });
  const [acceptLegal, setAcceptLegal] = useState(false);
  const [acceptLgpd, setAcceptLgpd] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Helpers: máscaras e validadores
  const onlyDigits = (v: string) => v.replace(/\D/g, '');
  const formatPhone = (v: string) => {
    const digits = onlyDigits(v).slice(0, 11);
    if (digits.length <= 10) {
      return digits
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{4})(\d)/, '$1-$2');
    }
    return digits
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2');
  };
  const formatCPF = (v: string) => v
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  const formatCNPJ = (v: string) => v
    .replace(/\D/g, '')
    .slice(0, 14)
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
  const formatCpfCnpj = (v: string) => {
    const d = onlyDigits(v);
    return d.length <= 11 ? formatCPF(d) : formatCNPJ(d);
  };
  const isValidCPF = (cpf: string) => {
    const d = onlyDigits(cpf);
    if (d.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(d)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(d.charAt(i)) * (10 - i);
    let rev = 11 - (sum % 11);
    if (rev === 10 || rev === 11) rev = 0;
    if (rev !== parseInt(d.charAt(9))) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(d.charAt(i)) * (11 - i);
    rev = 11 - (sum % 11);
    if (rev === 10 || rev === 11) rev = 0;
    return rev === parseInt(d.charAt(10));
  };
  const isValidCNPJ = (cnpj: string) => {
    const d = onlyDigits(cnpj);
    if (d.length !== 14) return false;
    if (/^(\d)\1{13}$/.test(d)) return false;
    let length = 12;
    let numbers = d.substring(0, length);
    const digits = d.substring(length);
    let sum = 0;
    let pos = length - 7;
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0))) return false;
    length = 13;
    numbers = d.substring(0, length);
    sum = 0;
    pos = length - 7;
    for (let i = length; i >= 1; i--) {
      sum += parseInt(numbers.charAt(length - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    return result === parseInt(digits.charAt(1));
  };

  useEffect(() => {
    // sync with query param changes
    const t = searchParams.get('type');
    if (t === 'professional' && role !== 'professional') setRole('professional');
    if (!t && role !== 'client') setRole('client');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const isProfessional = role === 'professional';
  const containerClasses = useMemo(() => (
    isProfessional
      ? 'min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white'
      : 'min-h-screen bg-gradient-to-br from-white via-gray-50 to-orange-50 text-gray-900'
  ), [isProfessional]);

  const cardClasses = useMemo(() => (
    isProfessional
      ? 'bg-gray-800/50 backdrop-blur-sm border border-gray-700'
      : 'bg-white border border-gray-200 shadow-xl'
  ), [isProfessional]);

  const inputClasses = useMemo(() => (
    isProfessional
      ? 'w-full px-4 py-3 bg-gray-700/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/40 focus:border-transparent'
      : 'w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/30'
  ), [isProfessional]);

  const labelClasses = isProfessional ? 'block text-gray-300 text-sm font-medium mb-2' : 'block text-gray-700 text-sm font-medium mb-2';
  const textMuted = isProfessional ? 'text-gray-400' : 'text-gray-600';
  const titleClasses = isProfessional ? 'text-3xl font-bold text-white mb-2' : 'text-3xl font-bold text-gray-900 mb-2';
  const subtitleClasses = isProfessional ? 'text-gray-400' : 'text-gray-600';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  async function validateEmailOnBlur() {
    if (!formData.email) return;
    try {
      const res = await fetch('/api/validate/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: formData.email }) });
      const data = await res.json();
      if (!data.ok) setError('Email inválido.');
    } catch {}
  }

  async function validatePhoneOnBlur() {
    if (!formData.phone) return;
    try {
      const res = await fetch('/api/validate/phone', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: formData.phone }) });
      const data = await res.json();
      if (!data.ok) setError('Telefone inválido.');
    } catch {}
  }

  async function validateCpfCnpjOnBlur() {
    if (!formData.cpfCnpj) return;
    try {
      const res = await fetch('/api/validate/cpfcnpj', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: formData.cpfCnpj }) });
      const data = await res.json();
      if (!data.ok) setError('CPF/CNPJ inválido.');
    } catch {}
  }

  const upsertUserDoc = async (uid: string, data: any) => {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, data);
    }
  };

  const handleOAuth = async (providerType: 'google' | 'apple') => {
    if (isLoading) return;
    if (!acceptLegal || !acceptLgpd) {
      setError('Você precisa aceitar o aviso legal e a Política de Privacidade (LGPD).');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const provider = providerType === 'google' ? new GoogleAuthProvider() : new OAuthProvider('apple.com');
      const cred = await signInWithPopup(auth, provider);
      const user = cred.user;
      const baseData = {
        name: user.displayName || '',
        email: user.email,
        type: role,
        status: 'active',
        verified: false,
        profileCompletion: isProfessional ? 'incomplete' : 'complete',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        legalAccepted: true,
        legalAcceptedAt: serverTimestamp(),
        lgpdAccepted: true,
        lgpdAcceptedAt: serverTimestamp()
      } as any;
      try {
        await upsertUserDoc(user.uid, baseData);
        
        // 🔥 Criar código de indicação para o novo usuário
        try {
          await getOrCreateReferralCode(user.uid, role, user.displayName || '');
        } catch (codeError) {
          console.warn('Erro ao criar código de indicação:', codeError);
        }
      } catch (e) {
        // Falha ao salvar no Firestore (permissões). Segue fluxo mesmo assim.
        console.warn('Falha ao salvar Firestore (OAuth):', e);
      }
      setSuccess('Conta criada com sucesso! Redirecionando...');
      setTimeout(() => {
        if (isProfessional) router.push('/professional/perfil'); 
        else router.push('/perfil');
      }, 2000);
    } catch (e: any) {
      setError(e?.message || 'Erro ao autenticar.');
    }
    setIsLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    setSuccess('');

    if (!acceptLegal || !acceptLgpd) {
      setError('Você precisa aceitar os Termos de Uso e a Política de Privacidade para continuar.');
      setIsLoading(false);
      return;
    }

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setError('Nome deve ter pelo menos 2 caracteres.');
      setIsLoading(false);
      return;
    }
    if (!formData.email.trim()) {
      setError('Email é obrigatório.');
      setIsLoading(false);
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setError('Senha deve ter pelo menos 6 caracteres.');
      setIsLoading(false);
      return;
    }

    // Professional minimal extra validation
    if (isProfessional) {
      const cpfCnpjDigits = onlyDigits(formData.cpfCnpj);
      if (!cpfCnpjDigits) {
        setError('Informe CPF ou CNPJ.');
        setIsLoading(false);
        return;
      }
      if (!(cpfCnpjDigits.length === 11 || cpfCnpjDigits.length === 14)) {
        setError('CPF/CNPJ com tamanho inválido.');
        setIsLoading(false);
        return;
      }
      if (cpfCnpjDigits.length === 11 && !isValidCPF(cpfCnpjDigits)) {
        setError('CPF inválido.');
        setIsLoading(false);
        return;
      }
      if (cpfCnpjDigits.length === 14 && !isValidCNPJ(cpfCnpjDigits)) {
        setError('CNPJ inválido.');
        setIsLoading(false);
        return;
      }
      if (!formData.profession.trim()) {
        setError('Informe sua principal profissão.');
        setIsLoading(false);
        return;
      }
      if (!formData.city.trim() || !formData.state.trim()) {
        setError('Informe sua cidade e estado.');
        setIsLoading(false);
        return;
      }
    }

    try {
      const uc = await createUserWithEmailAndPassword(auth, formData.email.trim(), formData.password);
      await updateProfile(uc.user, { displayName: formData.name.trim() });

      const baseData: any = {
        name: formData.name.trim(),
        email: uc.user.email,
        type: role,
        status: 'active',
        verified: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        legalAcceptedAt: serverTimestamp(),
        legalAccepted: true,
        lgpdAccepted: true,
        lgpdAcceptedAt: serverTimestamp()
      };

      if (isProfessional) {
        Object.assign(baseData, {
          cpfCnpj: onlyDigits(formData.cpfCnpj),
          phone: onlyDigits(formData.phone || ''),
          profession: formData.profession,
          city: formData.city,
          state: formData.state,
          experience: formData.experience || '',
          specialties: formData.specialties ? formData.specialties.split(',').map(s => s.trim()).filter(Boolean) : [],
          profileCompletion: 'incomplete'
        });
      }

      try {
        await setDoc(doc(db, 'users', uc.user.uid), baseData);
        
        // 🔥 Aplicar código de indicação se fornecido
        if (formData.referralCode.trim()) {
          try {
            await applyReferralCode(
              formData.referralCode.trim(),
              uc.user.uid,
              role
            );
            setSuccess('Conta criada com sucesso! Código de indicação aplicado. Redirecionando...');
          } catch (refError: any) {
            console.warn('Erro ao aplicar código de indicação:', refError);
            // Não bloquear o registro se o código for inválido
            setSuccess('Conta criada com sucesso! (Código de indicação inválido ou já usado)');
          }
        } else {
          setSuccess('Conta criada com sucesso! Redirecionando...');
        }
        
        // 🔥 Criar código de indicação para o novo usuário
        try {
          await getOrCreateReferralCode(uc.user.uid, role, formData.name.trim());
        } catch (codeError) {
          console.warn('Erro ao criar código de indicação:', codeError);
        }
      } catch (fireErr) {
        // Se falhar por permissão, seguimos com o fluxo e salvamos depois
        console.warn('Falha ao salvar Firestore (email/password):', fireErr);
      }
      
      setTimeout(() => {
        if (isProfessional) router.push('/professional/perfil'); 
        else router.push('/perfil');
      }, 2000);
    } catch (err: any) {
      let errorMessage = 'Erro desconhecido ao criar conta.';
      switch (err?.code) {
        case 'auth/email-already-in-use': errorMessage = 'Este email já está em uso.'; break;
        case 'auth/invalid-email': errorMessage = 'Email inválido.'; break;
        case 'auth/weak-password': errorMessage = 'A senha deve ter pelo menos 6 caracteres.'; break;
        case 'auth/operation-not-allowed': errorMessage = 'Cadastro não está habilitado.'; break;
        case 'auth/network-request-failed': errorMessage = 'Erro de conexão. Verifique sua internet.'; break;
        default: errorMessage = `Erro: ${err?.message || 'tente novamente.'}`;
      }
      setError(errorMessage);
    }
    setIsLoading(false);
  };

  return (
    <div className={containerClasses + ' flex items-center justify-center p-4'}>
      <div className="w-full max-w-2xl">
        <div className={cardClasses + ' rounded-2xl p-8'}>
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                <Wrench className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className={titleClasses}>Criar Conta</h1>
                <p className={subtitleClasses}>{isProfessional ? 'Cadastro de Profissional' : 'Cadastro de Cliente'}</p>
              </div>
            </div>
            <div className={isProfessional ? 'bg-white/10 rounded-xl p-1' : 'bg-orange-50 rounded-xl p-1 border border-orange-100'}>
              <div className="flex">
                <button
                  onClick={() => setRole('client')}
                  className={(role === 'client' ? 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white' : isProfessional ? 'text-white/80' : 'text-gray-700') + ' px-4 py-2 rounded-lg text-sm font-medium transition'}
                >Cliente</button>
                <button
                  onClick={() => setRole('professional')}
                  className={(role === 'professional' ? 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 text-white' : isProfessional ? 'text-white/80' : 'text-gray-700') + ' px-4 py-2 rounded-lg text-sm font-medium transition'}
                >Profissional</button>
              </div>
            </div>
          </div>

          {/* Social Auth */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            <button
              onClick={() => handleOAuth('google')}
              disabled={isLoading}
              className={(isProfessional ? 'bg-white/10 border-white/20 text-white' : 'bg-white border-gray-200 text-gray-900') + ' border rounded-xl px-4 py-3 font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition disabled:opacity-60'}
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="h-5 w-5" />
              Entrar com Google
            </button>
            <button
              onClick={() => handleOAuth('apple')}
              disabled={isLoading}
              className={(isProfessional ? 'bg-white/10 border-white/20 text-white' : 'bg-white border-gray-200 text-gray-900') + ' border rounded-xl px-4 py-3 font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition disabled:opacity-60'}
            >
              <img src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg" alt="Apple" className="h-5 w-5" />
              Entrar com Apple
            </button>
          </div>

          <div className={isProfessional ? 'text-gray-400 text-sm mb-6' : 'text-gray-600 text-sm mb-6'}>
            Ou preencha seus dados abaixo
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className={labelClasses}>Nome Completo</label>
              <div className="relative">
                <User className={isProfessional ? 'absolute left-3 top-3.5 h-4 w-4 text-gray-400' : 'absolute left-3 top-3.5 h-4 w-4 text-gray-400'} />
                <input type="text" name="name" value={formData.name} onChange={handleChange} className={inputClasses + ' pl-10'} placeholder="Seu nome completo" required />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClasses}>Email</label>
                <div className="relative">
                  <Mail className={isProfessional ? 'absolute left-3 top-3.5 h-4 w-4 text-gray-400' : 'absolute left-3 top-3.5 h-4 w-4 text-gray-400'} />
                  <input type="email" name="email" value={formData.email} onChange={handleChange} onBlur={validateEmailOnBlur} className={inputClasses + ' pl-10'} placeholder="seu@email.com" required />
                </div>
              </div>
              <div>
                <label className={labelClasses}>Senha</label>
                <div className="relative">
                  <Lock className={isProfessional ? 'absolute left-3 top-3.5 h-4 w-4 text-gray-400' : 'absolute left-3 top-3.5 h-4 w-4 text-gray-400'} />
                  <input type="password" name="password" value={formData.password} onChange={handleChange} className={inputClasses + ' pl-10'} placeholder="Mínimo 6 caracteres" required />
                </div>
              </div>
            </div>

            {isProfessional && (
              <div className="space-y-6">
                <div>
                  <label className={labelClasses}>CPF ou CNPJ</label>
                  <input
                    type="text"
                    name="cpfCnpj"
                    value={formatCpfCnpj(formData.cpfCnpj)}
                    onChange={(e) => setFormData(prev => ({ ...prev, cpfCnpj: onlyDigits(e.target.value) }))}
                    onBlur={validateCpfCnpjOnBlur}
                    className={inputClasses}
                    placeholder="Digite seu CPF ou CNPJ"
                  />
                </div>
                <div>
                  <label className={labelClasses}>Telefone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                    <input
                      type="tel"
                      name="phone"
                      value={formatPhone(formData.phone)}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: onlyDigits(e.target.value) }))}
                      onBlur={validatePhoneOnBlur}
                      className={inputClasses + ' pl-10'}
                      placeholder="(00) 90000-0000"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClasses}>Profissão principal</label>
                    <div className="relative">
                      <Briefcase className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                      <input type="text" name="profession" value={formData.profession} onChange={handleChange} className={inputClasses + ' pl-10'} placeholder="Eletricista, Encanador..." />
                    </div>
                  </div>
                  <div>
                    <label className={labelClasses}>Tempo de experiência</label>
                    <div className="relative">
                      <Star className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                      <input type="text" name="experience" value={formData.experience} onChange={handleChange} className={inputClasses + ' pl-10'} placeholder="Ex: 5 anos" />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClasses}>Cidade</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                      <input type="text" name="city" value={formData.city} onChange={handleChange} className={inputClasses + ' pl-10'} placeholder="Sua cidade" />
                    </div>
                  </div>
                  <div>
                    <label className={labelClasses}>Estado</label>
                    <input type="text" name="state" value={formData.state} onChange={handleChange} className={inputClasses} placeholder="UF" />
                  </div>
                </div>
                <div>
                  <label className={labelClasses}>Especialidades (separadas por vírgula)</label>
                  <input type="text" name="specialties" value={formData.specialties} onChange={handleChange} className={inputClasses} placeholder="Ex: elétrica residencial, automação" />
                </div>
              </div>
            )}

            {/* Código de Indicação */}
            <div>
              <label className={labelClasses}>
                <Gift className="inline h-4 w-4 mr-2" />
                Código de Indicação (opcional)
              </label>
              <input
                type="text"
                name="referralCode"
                value={formData.referralCode}
                onChange={handleChange}
                className={inputClasses}
                placeholder="Digite o código de indicação de um amigo"
                style={{ textTransform: 'uppercase' }}
              />
              <p className={`text-xs mt-1 ${textMuted}`}>
                Tem um código de indicação? Use-o aqui e ganhe benefícios!
              </p>
            </div>

            {error && (
              <div className={isProfessional ? 'bg-red-500/10 border border-red-500/30 rounded-xl p-4' : 'bg-red-50 border border-red-200 rounded-xl p-4'}>
                <p className={isProfessional ? 'text-red-400 text-sm' : 'text-red-600 text-sm'}>{error}</p>
              </div>
            )}

            {success && (
              <div className={isProfessional ? 'bg-green-500/10 border border-green-500/30 rounded-xl p-4' : 'bg-green-50 border border-green-200 rounded-xl p-4'}>
                <p className={isProfessional ? 'text-green-400 text-sm' : 'text-green-700 text-sm'}>{success}</p>
              </div>
            )}

            {/* Legal disclaimer */}
            <div className={isProfessional ? 'bg-white/5 border border-white/10 rounded-xl p-4' : 'bg-orange-50/60 border border-orange-200 rounded-xl p-4'}>
              <div className="flex items-start gap-3">
                <Shield className={isProfessional ? 'h-5 w-5 text-orange-400 mt-0.5' : 'h-5 w-5 text-orange-600 mt-0.5'} />
                <div className="text-sm">
                  <p className={textMuted}>
                    AjeitaKi atua exclusivamente como plataforma de intermediação entre clientes e profissionais.
                    Não há vínculo empregatício entre a AjeitaKi e os profissionais cadastrados. O serviço é de
                    inteira responsabilidade do profissional contratado e do cliente que o contrata.
                  </p>
                  <p className={textMuted + ' mt-2'}>
                    Ao continuar, você declara estar ciente de que a AjeitaKi não se responsabiliza por danos,
                    prejuízos, execução ou qualidade dos serviços prestados pelos profissionais.
                  </p>
                  <label className={isProfessional ? 'mt-3 inline-flex items-start gap-2 text-white/80' : 'mt-3 inline-flex items-start gap-2 text-gray-800'}>
                    <input type="checkbox" className="h-4 w-4 mt-0.5 flex-shrink-0" checked={acceptLegal} onChange={(e) => setAcceptLegal(e.target.checked)} />
                    <span>
                      Li e concordo com os <Link href="/termos-de-uso" target="_blank" className={`underline ${isProfessional ? 'text-[var(--primary-orange)] hover:text-orange-400' : 'text-orange-600 hover:text-orange-700'}`}>Termos de Uso</Link> e o aviso legal acima.
                    </span>
                  </label>
                  <label className={isProfessional ? 'mt-2 inline-flex items-start gap-2 text-white/80' : 'mt-2 inline-flex items-start gap-2 text-gray-800'}>
                    <input type="checkbox" className="h-4 w-4 mt-0.5 flex-shrink-0" checked={acceptLgpd} onChange={(e) => setAcceptLgpd(e.target.checked)} />
                    <span>
                      Concordo com a <Link href="/politica-de-privacidade" target="_blank" className={`underline ${isProfessional ? 'text-[var(--primary-orange)] hover:text-orange-400' : 'text-orange-600 hover:text-orange-700'}`}>Política de Privacidade (LGPD)</Link> e o tratamento dos meus dados pessoais.
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={'w-full inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold transition ' + (isProfessional ? 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] text-white' : 'bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-[var(--primary-orange)] text-white')}
            >
              {isLoading ? 'Criando conta...' : 'Criar Conta'}
              <ArrowRight className="ml-2 h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className={textMuted + ' text-sm'}>
              Já tem uma conta?{' '}
              <Link href={isProfessional ? '/professional/login' : '/auth/login'} className="text-[var(--primary-orange)] font-semibold">
                Fazer login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UnifiedRegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    }>
      <RegisterPageContent />
    </Suspense>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
  Settings, ArrowLeft, Save, RefreshCw, Shield, Bell, 
  Globe, DollarSign, Clock, Mail, Phone, MapPin,
  Users, Briefcase, Star, Award, AlertTriangle,
  Check, X, Edit, Plus, Trash2
} from 'lucide-react';

interface SystemSettings {
  platformFee: number;
  minJobValue: number;
  maxJobValue: number;
  autoApprovalEnabled: boolean;
  maintenanceMode: boolean;
  allowRegistrations: boolean;
  requirePhoneVerification: boolean;
  requireEmailVerification: boolean;
  maxJobsPerUser: number;
  jobExpirationDays: number;
  supportEmail: string;
  supportPhone: string;
  companyAddress: string;
  termsVersion: string;
  privacyVersion: string;
}

interface NotificationSettings {
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  jobAlerts: boolean;
  systemAlerts: boolean;
  marketingEmails: boolean;
}

export default function AdminSettings() {
  const [settings, setSettings] = useState<SystemSettings>({
    platformFee: 5.0,
    minJobValue: 50,
    maxJobValue: 10000,
    autoApprovalEnabled: false,
    maintenanceMode: false,
    allowRegistrations: true,
    requirePhoneVerification: true,
    requireEmailVerification: true,
    maxJobsPerUser: 10,
    jobExpirationDays: 30,
    supportEmail: 'suporte@ajeitaki.com',
    supportPhone: '+55 11 99999-9999',
    companyAddress: 'São Paulo, SP',
    termsVersion: '1.0',
    privacyVersion: '1.0'
  });

  const [notifications, setNotifications] = useState<NotificationSettings>({
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: true,
    jobAlerts: true,
    systemAlerts: true,
    marketingEmails: false
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('system');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      
      // Carregar configurações do sistema (simulado)
      // Em um ambiente real, isso viria do Firestore
      const systemDoc = await getDoc(doc(db, 'settings', 'system'));
      if (systemDoc.exists()) {
        setSettings({ ...settings, ...systemDoc.data() });
      }

      const notificationDoc = await getDoc(doc(db, 'settings', 'notifications'));
      if (notificationDoc.exists()) {
        setNotifications({ ...notifications, ...notificationDoc.data() });
      }
      
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      
      // Salvar configurações do sistema
      await updateDoc(doc(db, 'settings', 'system'), {...settings} as any);
      await updateDoc(doc(db, 'settings', 'notifications'), {...notifications} as any);
      
      alert('Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      alert('Erro ao salvar configurações. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = () => {
    if (confirm('Tem certeza que deseja restaurar as configurações padrão?')) {
      setSettings({
        platformFee: 5.0,
        minJobValue: 50,
        maxJobValue: 10000,
        autoApprovalEnabled: false,
        maintenanceMode: false,
        allowRegistrations: true,
        requirePhoneVerification: true,
        requireEmailVerification: true,
        maxJobsPerUser: 10,
        jobExpirationDays: 30,
        supportEmail: 'suporte@ajeitaki.com',
        supportPhone: '+55 11 99999-9999',
        companyAddress: 'São Paulo, SP',
        termsVersion: '1.0',
        privacyVersion: '1.0'
      });
    }
  };

  const tabs = [
    { id: 'system', label: 'Sistema', icon: Settings },
    { id: 'notifications', label: 'Notificações', icon: Bell },
    { id: 'business', label: 'Negócio', icon: Briefcase },
    { id: 'security', label: 'Segurança', icon: Shield },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando configurações...</p>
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
            <h1 className="text-3xl font-bold text-white">Configurações do Sistema</h1>
            <p className="text-gray-400">Gerencie as configurações da plataforma</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <button 
            onClick={resetToDefaults}
            className="flex items-center space-x-2 bg-gray-800/50 rounded-lg px-4 py-2 text-gray-300 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Restaurar Padrões</span>
          </button>
          
          <button 
            onClick={saveSettings}
            disabled={saving}
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 disabled:bg-green-600/50 text-white rounded-lg px-4 py-2"
          >
            {saving ? (
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{saving ? 'Salvando...' : 'Salvar'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl mb-8">
        <div className="flex overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-6 py-4 text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'text-white bg-gray-700/50 border-b-2 border-blue-500'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-6">
        {/* System Settings */}
        {activeTab === 'system' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-400" />
                Configurações Gerais
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Modo de Manutenção</label>
                    <p className="text-gray-400 text-sm">Desabilita o acesso público à plataforma</p>
                  </div>
                  <button
                    onClick={() => setSettings({...settings, maintenanceMode: !settings.maintenanceMode})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.maintenanceMode ? 'bg-red-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settings.maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Permitir Registros</label>
                    <p className="text-gray-400 text-sm">Permite novos usuários se registrarem</p>
                  </div>
                  <button
                    onClick={() => setSettings({...settings, allowRegistrations: !settings.allowRegistrations})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.allowRegistrations ? 'bg-green-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settings.allowRegistrations ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">Máximo de Trabalhos por Usuário</label>
                  <input
                    type="number"
                    value={settings.maxJobsPerUser}
                    onChange={(e) => setSettings({...settings, maxJobsPerUser: parseInt(e.target.value)})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">Dias para Expiração de Trabalho</label>
                  <input
                    type="number"
                    value={settings.jobExpirationDays}
                    onChange={(e) => setSettings({...settings, jobExpirationDays: parseInt(e.target.value)})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Shield className="h-5 w-5 text-green-400" />
                Verificações
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Verificação de Email</label>
                    <p className="text-gray-400 text-sm">Requer verificação de email no registro</p>
                  </div>
                  <button
                    onClick={() => setSettings({...settings, requireEmailVerification: !settings.requireEmailVerification})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.requireEmailVerification ? 'bg-green-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settings.requireEmailVerification ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Verificação de Telefone</label>
                    <p className="text-gray-400 text-sm">Requer verificação de telefone no registro</p>
                  </div>
                  <button
                    onClick={() => setSettings({...settings, requirePhoneVerification: !settings.requirePhoneVerification})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.requirePhoneVerification ? 'bg-green-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settings.requirePhoneVerification ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Aprovação Automática</label>
                    <p className="text-gray-400 text-sm">Aprovação automática de profissionais</p>
                  </div>
                  <button
                    onClick={() => setSettings({...settings, autoApprovalEnabled: !settings.autoApprovalEnabled})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.autoApprovalEnabled ? 'bg-yellow-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settings.autoApprovalEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Notifications Settings */}
        {activeTab === 'notifications' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Bell className="h-5 w-5 text-yellow-400" />
                Notificações do Sistema
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Notificações por Email</label>
                    <p className="text-gray-400 text-sm">Enviar notificações via email</p>
                  </div>
                  <button
                    onClick={() => setNotifications({...notifications, emailNotifications: !notifications.emailNotifications})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications.emailNotifications ? 'bg-blue-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications.emailNotifications ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Notificações SMS</label>
                    <p className="text-gray-400 text-sm">Enviar notificações via SMS</p>
                  </div>
                  <button
                    onClick={() => setNotifications({...notifications, smsNotifications: !notifications.smsNotifications})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications.smsNotifications ? 'bg-green-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications.smsNotifications ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Push Notifications</label>
                    <p className="text-gray-400 text-sm">Notificações push no app</p>
                  </div>
                  <button
                    onClick={() => setNotifications({...notifications, pushNotifications: !notifications.pushNotifications})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications.pushNotifications ? 'bg-purple-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications.pushNotifications ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6">Tipos de Notificação</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Alertas de Trabalho</label>
                    <p className="text-gray-400 text-sm">Notificar sobre novos trabalhos</p>
                  </div>
                  <button
                    onClick={() => setNotifications({...notifications, jobAlerts: !notifications.jobAlerts})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications.jobAlerts ? 'bg-orange-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications.jobAlerts ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Alertas do Sistema</label>
                    <p className="text-gray-400 text-sm">Alertas de manutenção e sistema</p>
                  </div>
                  <button
                    onClick={() => setNotifications({...notifications, systemAlerts: !notifications.systemAlerts})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications.systemAlerts ? 'bg-red-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications.systemAlerts ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Emails de Marketing</label>
                    <p className="text-gray-400 text-sm">Campanhas promocionais</p>
                  </div>
                  <button
                    onClick={() => setNotifications({...notifications, marketingEmails: !notifications.marketingEmails})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications.marketingEmails ? 'bg-pink-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications.marketingEmails ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Business Settings */}
        {activeTab === 'business' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-400" />
                Configurações Financeiras
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-white font-medium mb-2">Taxa da Plataforma (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={settings.platformFee}
                    onChange={(e) => setSettings({...settings, platformFee: parseFloat(e.target.value)})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">Valor Mínimo de Trabalho (R$)</label>
                  <input
                    type="number"
                    value={settings.minJobValue}
                    onChange={(e) => setSettings({...settings, minJobValue: parseInt(e.target.value)})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">Valor Máximo de Trabalho (R$)</label>
                  <input
                    type="number"
                    value={settings.maxJobValue}
                    onChange={(e) => setSettings({...settings, maxJobValue: parseInt(e.target.value)})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Mail className="h-5 w-5 text-blue-400" />
                Informações de Contato
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-white font-medium mb-2">Email de Suporte</label>
                  <input
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({...settings, supportEmail: e.target.value})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">Telefone de Suporte</label>
                  <input
                    type="tel"
                    value={settings.supportPhone}
                    onChange={(e) => setSettings({...settings, supportPhone: e.target.value})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">Endereço da Empresa</label>
                  <textarea
                    value={settings.companyAddress}
                    onChange={(e) => setSettings({...settings, companyAddress: e.target.value})}
                    rows={3}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Security Settings */}
        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Shield className="h-5 w-5 text-red-400" />
                Configurações de Segurança
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-white font-medium mb-2">Versão dos Termos de Uso</label>
                  <input
                    type="text"
                    value={settings.termsVersion}
                    onChange={(e) => setSettings({...settings, termsVersion: e.target.value})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500/50"
                  />
                </div>

                <div>
                  <label className="block text-white font-medium mb-2">Versão da Política de Privacidade</label>
                  <input
                    type="text"
                    value={settings.privacyVersion}
                    onChange={(e) => setSettings({...settings, privacyVersion: e.target.value})}
                    className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500/50"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-600/10 to-red-700/10 border border-red-500/20 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                Ações Perigosas
              </h3>
              
              <div className="space-y-4">
                <button className="w-full flex items-center justify-center space-x-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-400 rounded-lg px-4 py-3 transition-all">
                  <Trash2 className="h-4 w-4" />
                  <span>Limpar Cache do Sistema</span>
                </button>

                <button className="w-full flex items-center justify-center space-x-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-400 rounded-lg px-4 py-3 transition-all">
                  <RefreshCw className="h-4 w-4" />
                  <span>Reiniciar Serviços</span>
                </button>

                <button className="w-full flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 text-white rounded-lg px-4 py-3 transition-all">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Modo de Emergência</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

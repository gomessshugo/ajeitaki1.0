'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { 
  Plus, Edit, Trash2, Search, Calendar, Tag, 
  DollarSign, Percent, Users, CheckCircle, XCircle,
  ArrowLeft, Save, X
} from 'lucide-react';
import Link from 'next/link';
import { 
  getAllCoupons, 
  createCoupon, 
  updateCoupon, 
  deactivateCoupon,
  Coupon 
} from '@/services/coupons';
import { Timestamp } from 'firebase/firestore';

export default function AdminCouponsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: 10,
    minPurchaseAmount: 0,
    maxDiscountAmount: 0,
    usageLimit: 0,
    userLimit: 1,
    applicableTo: 'all' as 'all' | 'clients' | 'professionals' | 'new_users' | 'premium',
    validFrom: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'active' as 'active' | 'inactive'
  });

  useEffect(() => {
    if (!user) {
      router.push('/admin/login');
      return;
    }

    loadCoupons();
  }, [user]);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      const allCoupons = await getAllCoupons();
      setCoupons(allCoupons);
    } catch (error) {
      console.error('Erro ao carregar cupons:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCoupon = async () => {
    if (!formData.code.trim()) {
      alert('Código do cupom é obrigatório');
      return;
    }

    setSaving(true);
    try {
      await createCoupon({
        code: formData.code,
        description: formData.description,
        discountType: formData.discountType,
        discountValue: formData.discountValue,
        minPurchaseAmount: formData.minPurchaseAmount > 0 ? formData.minPurchaseAmount : undefined,
        maxDiscountAmount: formData.maxDiscountAmount > 0 ? formData.maxDiscountAmount : undefined,
        usageLimit: formData.usageLimit > 0 ? formData.usageLimit : undefined,
        userLimit: formData.userLimit > 0 ? formData.userLimit : undefined,
        applicableTo: formData.applicableTo,
        validFrom: Timestamp.fromDate(new Date(formData.validFrom)),
        validUntil: Timestamp.fromDate(new Date(formData.validUntil)),
        status: formData.status,
        createdBy: user?.uid
      });

      alert('✅ Cupom criado com sucesso!');
      setShowCreateModal(false);
      resetForm();
      loadCoupons();
    } catch (error: any) {
      console.error('Erro ao criar cupom:', error);
      alert(error.message || 'Erro ao criar cupom. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCoupon = async () => {
    if (!editingCoupon) return;

    setSaving(true);
    try {
      await updateCoupon(editingCoupon.id, {
        description: formData.description,
        discountType: formData.discountType,
        discountValue: formData.discountValue,
        minPurchaseAmount: formData.minPurchaseAmount > 0 ? formData.minPurchaseAmount : undefined,
        maxDiscountAmount: formData.maxDiscountAmount > 0 ? formData.maxDiscountAmount : undefined,
        usageLimit: formData.usageLimit > 0 ? formData.usageLimit : undefined,
        userLimit: formData.userLimit > 0 ? formData.userLimit : undefined,
        applicableTo: formData.applicableTo,
        validFrom: Timestamp.fromDate(new Date(formData.validFrom)),
        validUntil: Timestamp.fromDate(new Date(formData.validUntil)),
        status: formData.status
      });

      alert('✅ Cupom atualizado com sucesso!');
      setEditingCoupon(null);
      resetForm();
      loadCoupons();
    } catch (error: any) {
      console.error('Erro ao atualizar cupom:', error);
      alert(error.message || 'Erro ao atualizar cupom. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivateCoupon = async (couponId: string) => {
    if (!confirm('Tem certeza que deseja desativar este cupom?')) return;

    try {
      await deactivateCoupon(couponId);
      alert('✅ Cupom desativado com sucesso!');
      loadCoupons();
    } catch (error: any) {
      console.error('Erro ao desativar cupom:', error);
      alert(error.message || 'Erro ao desativar cupom. Tente novamente.');
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      description: '',
      discountType: 'percentage',
      discountValue: 10,
      minPurchaseAmount: 0,
      maxDiscountAmount: 0,
      usageLimit: 0,
      userLimit: 1,
      applicableTo: 'all',
      validFrom: new Date().toISOString().split('T')[0],
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'active'
    });
  };

  const openEditModal = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    const validFrom = coupon.validFrom?.toDate ? coupon.validFrom.toDate() : new Date(coupon.validFrom);
    const validUntil = coupon.validUntil?.toDate ? coupon.validUntil.toDate() : new Date(coupon.validUntil);
    
    setFormData({
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minPurchaseAmount: coupon.minPurchaseAmount || 0,
      maxDiscountAmount: coupon.maxDiscountAmount || 0,
      usageLimit: coupon.usageLimit || 0,
      userLimit: coupon.userLimit || 1,
      applicableTo: coupon.applicableTo,
      validFrom: validFrom.toISOString().split('T')[0],
      validUntil: validUntil.toISOString().split('T')[0],
      status: coupon.status
    });
  };

  const filteredCoupons = coupons.filter(coupon =>
    coupon.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    coupon.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (date: Timestamp | Date | any) => {
    if (!date) return '';
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('pt-BR');
  };

  const getStatusBadge = (status: Coupon['status']) => {
    if (status === 'active') {
      return <span className="px-2 py-1 bg-green-500/20 text-green-300 rounded-full text-xs font-semibold">Ativo</span>;
    } else if (status === 'expired') {
      return <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs font-semibold">Expirado</span>;
    } else {
      return <span className="px-2 py-1 bg-gray-500/20 text-gray-300 rounded-full text-xs font-semibold">Inativo</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-black flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-black pb-20">
      {/* Header */}
      <div className="bg-neutral-black-light/50 border-b border-[var(--primary-orange)]/30 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/admin"
                className="p-2 hover:bg-neutral-black rounded-lg transition-colors"
              >
                <ArrowLeft className="h-5 w-5 text-white" />
              </Link>
              <div>
                <h1 className="text-xl font-bold text-white">Gerenciar Cupons</h1>
                <p className="text-sm text-gray-400">
                  Crie e gerencie cupons de desconto
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                resetForm();
                setEditingCoupon(null);
                setShowCreateModal(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Criar Cupom
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar cupons por código ou descrição..."
              className="w-full pl-10 pr-4 py-3 bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
            />
          </div>
        </div>

        {/* Coupons List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCoupons.map((coupon) => {
            const validFrom = coupon.validFrom?.toDate ? coupon.validFrom.toDate() : new Date(coupon.validFrom);
            const validUntil = coupon.validUntil?.toDate ? coupon.validUntil.toDate() : new Date(coupon.validUntil);
            const now = new Date();
            const isExpired = now > validUntil;
            const isActive = coupon.status === 'active' && !isExpired;

            return (
              <div
                key={coupon.id}
                className={`bg-neutral-black-light/50 border rounded-2xl p-6 ${
                  isActive ? 'border-[var(--primary-orange)]/30' : 'border-gray-700'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Tag className="h-5 w-5 text-[var(--primary-orange)]" />
                      <h3 className="text-lg font-bold text-white">{coupon.code}</h3>
                    </div>
                    <p className="text-sm text-gray-400 mb-3">{coupon.description}</p>
                    {getStatusBadge(coupon.status)}
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Desconto:</span>
                    <span className="text-white font-semibold">
                      {coupon.discountType === 'percentage' 
                        ? `${coupon.discountValue}%`
                        : `R$ ${coupon.discountValue.toFixed(2)}`
                      }
                    </span>
                  </div>
                  
                  {coupon.minPurchaseAmount && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Mínimo:</span>
                      <span className="text-white">R$ {coupon.minPurchaseAmount.toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Usos:</span>
                    <span className="text-white">
                      {coupon.usageCount} / {coupon.usageLimit || '∞'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Válido até:</span>
                    <span className="text-white">{formatDate(coupon.validUntil)}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(coupon)}
                    className="flex-1 px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Editar
                  </button>
                  {coupon.status === 'active' && (
                    <button
                      onClick={() => handleDeactivateCoupon(coupon.id)}
                      className="px-3 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-300 rounded-lg text-sm font-medium transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredCoupons.length === 0 && (
          <div className="text-center py-12">
            <Tag className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">Nenhum cupom encontrado</h3>
            <p className="text-gray-400">
              {searchTerm ? 'Tente buscar com outros termos' : 'Crie seu primeiro cupom de desconto'}
            </p>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingCoupon) && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-neutral-black-light border border-[var(--primary-orange)]/30 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                {editingCoupon ? 'Editar Cupom' : 'Criar Novo Cupom'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingCoupon(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Código */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Código do Cupom *
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  disabled={!!editingCoupon}
                  className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50 disabled:opacity-50"
                  placeholder="PRIMEIROSERVICO"
                  style={{ textTransform: 'uppercase' }}
                />
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  placeholder="Descreva o cupom..."
                  rows={2}
                />
              </div>

              {/* Tipo de Desconto */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Tipo de Desconto *
                  </label>
                  <select
                    value={formData.discountType}
                    onChange={(e) => setFormData({ ...formData, discountType: e.target.value as 'percentage' | 'fixed' })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  >
                    <option value="percentage">Porcentagem (%)</option>
                    <option value="fixed">Valor Fixo (R$)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Valor do Desconto *
                  </label>
                  <div className="relative">
                    {formData.discountType === 'percentage' ? (
                      <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    ) : (
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    )}
                    <input
                      type="number"
                      value={formData.discountValue}
                      onChange={(e) => setFormData({ ...formData, discountValue: parseFloat(e.target.value) || 0 })}
                      className="w-full pl-10 pr-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                      min="0"
                      step={formData.discountType === 'percentage' ? '1' : '0.01'}
                    />
                  </div>
                </div>
              </div>

              {/* Desconto Máximo (apenas para porcentagem) */}
              {formData.discountType === 'percentage' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Desconto Máximo (R$) - Opcional
                  </label>
                  <input
                    type="number"
                    value={formData.maxDiscountAmount}
                    onChange={(e) => setFormData({ ...formData, maxDiscountAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    min="0"
                    step="0.01"
                    placeholder="0 = sem limite"
                  />
                </div>
              )}

              {/* Valor Mínimo */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Valor Mínimo de Compra (R$) - Opcional
                </label>
                <input
                  type="number"
                  value={formData.minPurchaseAmount}
                  onChange={(e) => setFormData({ ...formData, minPurchaseAmount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  min="0"
                  step="0.01"
                  placeholder="0 = sem mínimo"
                />
              </div>

              {/* Limites */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Limite Total de Usos - Opcional
                  </label>
                  <input
                    type="number"
                    value={formData.usageLimit}
                    onChange={(e) => setFormData({ ...formData, usageLimit: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    min="0"
                    placeholder="0 = ilimitado"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Limite por Usuário
                  </label>
                  <input
                    type="number"
                    value={formData.userLimit}
                    onChange={(e) => setFormData({ ...formData, userLimit: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                    min="1"
                  />
                </div>
              </div>

              {/* Aplicável a */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Aplicável a *
                </label>
                <select
                  value={formData.applicableTo}
                  onChange={(e) => setFormData({ ...formData, applicableTo: e.target.value as any })}
                  className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                >
                  <option value="all">Todos</option>
                  <option value="clients">Apenas Clientes</option>
                  <option value="professionals">Apenas Profissionais</option>
                  <option value="new_users">Novos Usuários (30 dias)</option>
                  <option value="premium">Apenas Premium</option>
                </select>
              </div>

              {/* Datas */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Válido de *
                  </label>
                  <input
                    type="date"
                    value={formData.validFrom}
                    onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Válido até *
                  </label>
                  <input
                    type="date"
                    value={formData.validUntil}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                    className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Status *
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                  className="w-full px-4 py-2 bg-neutral-black border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary-orange)]/50"
                >
                  <option value="active">Ativo</option>
                  <option value="inactive">Inativo</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingCoupon(null);
                  resetForm();
                }}
                className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={editingCoupon ? handleUpdateCoupon : handleCreateCoupon}
                disabled={saving}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-[var(--primary-orange)] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {editingCoupon ? 'Atualizar' : 'Criar'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




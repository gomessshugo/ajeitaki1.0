'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, DollarSign, Clock, FileText, Send, AlertCircle, CheckCircle } from 'lucide-react';

export default function JobProposal() {
  const params = useParams();
  const router = useRouter();
  const [proposal, setProposal] = useState({
    price: '',
    timeline: '',
    description: '',
    materials: false,
    warranty: false
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsSubmitting(false);
    setSubmitted(true);

    // Redirect after success
    setTimeout(() => {
      router.push('/professional/jobs');
    }, 3000);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-12 w-12 text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">Proposta Enviada!</h2>
          <p className="text-gray-400 mb-6">
            Sua proposta foi enviada com sucesso. O cliente receberá uma notificação e poderá entrar em contato.
          </p>
          <Link 
            href="/professional/jobs"
            className="inline-block bg-orange-500 hover:bg-orange-600 text-white py-3 px-6 rounded-lg font-medium transition-colors"
          >
            Ver Mais Trabalhos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center space-x-4 mb-8">
          <Link href={`/professional/jobs/${params.id}`} className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Enviar Proposta</h1>
            <p className="text-gray-400">Faça uma oferta competitiva para este trabalho</p>
          </div>
        </div>

        {/* Job Summary */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 mb-8">
          <h3 className="text-lg font-semibold text-white mb-2">Reparo de Torneira</h3>
          <p className="text-gray-400 text-sm mb-3">Torneira da cozinha está vazando constantemente.</p>
          <div className="flex items-center space-x-4 text-sm">
            <span className="text-green-400 font-semibold">Orçamento: R$ 80</span>
            <span className="text-red-400 font-semibold">Urgente</span>
            <span className="text-purple-400">2.1 km</span>
          </div>
        </div>

        {/* Proposal Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Price */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <label className="block text-white font-semibold mb-3">
              <DollarSign className="inline h-5 w-5 mr-2" />
              Seu Preço
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">R$</span>
              <input
                type="number"
                value={proposal.price}
                onChange={(e) => setProposal({...proposal, price: e.target.value})}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 pl-12 pr-4 text-white focus:border-orange-500 focus:outline-none"
                placeholder="0,00"
                required
              />
            </div>
            <p className="text-gray-400 text-sm mt-2">
              Valor sugerido pelo cliente: R$ 80,00
            </p>
          </div>

          {/* Timeline */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <label className="block text-white font-semibold mb-3">
              <Clock className="inline h-5 w-5 mr-2" />
              Prazo de Execução
            </label>
            <select
              value={proposal.timeline}
              onChange={(e) => setProposal({...proposal, timeline: e.target.value})}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 px-4 text-white focus:border-orange-500 focus:outline-none"
              required
            >
              <option value="">Selecione o prazo</option>
              <option value="Hoje">Hoje</option>
              <option value="Amanhã">Amanhã</option>
              <option value="2-3 dias">Em 2-3 dias</option>
              <option value="Esta semana">Esta semana</option>
              <option value="Próxima semana">Próxima semana</option>
            </select>
          </div>

          {/* Description */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <label className="block text-white font-semibold mb-3">
              <FileText className="inline h-5 w-5 mr-2" />
              Descrição da Proposta
            </label>
            <textarea
              value={proposal.description}
              onChange={(e) => setProposal({...proposal, description: e.target.value})}
              rows={4}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 px-4 text-white focus:border-orange-500 focus:outline-none resize-none"
              placeholder="Descreva como você pretende realizar o trabalho, materiais que usará, sua experiência, etc..."
              required
            />
            <p className="text-gray-400 text-sm mt-2">
              Seja específico sobre seu método de trabalho e experiência
            </p>
          </div>

          {/* Additional Options */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <h3 className="text-white font-semibold mb-4">Informações Adicionais</h3>
            
            <div className="space-y-3">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={proposal.materials}
                  onChange={(e) => setProposal({...proposal, materials: e.target.checked})}
                  className="w-4 h-4 text-orange-500 bg-gray-700 border-gray-600 rounded focus:ring-orange-500"
                />
                <span className="text-gray-300">Materiais inclusos no preço</span>
              </label>
              
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={proposal.warranty}
                  onChange={(e) => setProposal({...proposal, warranty: e.target.checked})}
                  className="w-4 h-4 text-orange-500 bg-gray-700 border-gray-600 rounded focus:ring-orange-500"
                />
                <span className="text-gray-300">Ofereço garantia do serviço</span>
              </label>
            </div>
          </div>

          {/* Warning */}
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
            <div className="flex items-start space-x-2">
              <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5" />
              <div>
                <h4 className="text-yellow-400 font-semibold text-sm">Dica</h4>
                <p className="text-yellow-300 text-sm mt-1">
                  Propostas detalhadas e competitivas têm mais chances de serem aceitas. 
                  Mencione sua experiência e disponibilidade.
                </p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex space-x-4">
            <Link
              href={`/professional/jobs/${params.id}`}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-4 px-6 rounded-lg font-semibold transition-all text-center"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-500 text-white py-4 px-6 rounded-lg font-semibold transition-all transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Enviando...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-2">
                  <Send className="h-5 w-5" />
                  <span>Enviar Proposta</span>
                </div>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

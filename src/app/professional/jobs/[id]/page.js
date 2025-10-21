'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, MapPin, DollarSign, User, Star, Camera, Phone, MessageSquare, AlertCircle, Calendar, Shield } from 'lucide-react';

const mockJob = {
  id: 1,
  title: 'Reparo de Torneira',
  description: 'Torneira da cozinha está vazando constantemente. Precisa de reparo urgente para evitar desperdício de água.',
  category: 'Encanamento',
  budget: 80,
  urgency: 'Urgente',
  location: {
    address: 'Rua das Flores, 123 - Centro',
    coordinates: { lat: -23.5505, lng: -46.6333 },
    distance: '2.1 km'
  },
  client: {
    name: 'Maria Silva',
    rating: 4.8,
    reviews: 23,
    verified: true,
    memberSince: '2023'
  },
  photos: [
    '/api/placeholder/600/400',
    '/api/placeholder/600/400',
    '/api/placeholder/600/400'
  ],
  createdAt: new Date('2025-09-24T10:30:00'),
  details: 'A torneira começou a vazar há 3 dias e está piorando. Já tentei apertar, mas não resolve. O vazamento está na base da torneira, onde ela se conecta com a pia. Preciso de alguém experiente pois tenho medo de piorar a situação.',
  requirements: [
    'Experiência em encanamento',
    'Ferramentas próprias',
    'Disponibilidade para hoje'
  ],
  timeline: 'Preferencialmente hoje pela manhã'
};

export default function JobDetails() {
  const params = useParams();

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
                  <h2 className="text-2xl font-bold text-white mb-2">{mockJob.title}</h2>
                  <p className="text-gray-300 text-lg mb-4">{mockJob.description}</p>
                  
                  <div className="flex items-center space-x-6 mb-4">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="h-5 w-5 text-green-400" />
                      <span className="text-xl font-bold text-white">R$ {mockJob.budget}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className={`h-5 w-5 ${
                        mockJob.urgency === 'Urgente' ? 'text-red-400' :
                        mockJob.urgency === 'Normal' ? 'text-yellow-400' : 'text-green-400'
                      }`} />
                      <span className={`font-semibold ${
                        mockJob.urgency === 'Urgente' ? 'text-red-400' :
                        mockJob.urgency === 'Normal' ? 'text-yellow-400' : 'text-green-400'
                      }`}>{mockJob.urgency}</span>
                    </div>
                    <span className="px-3 py-1 bg-orange-500/20 text-orange-400 rounded-full text-sm font-medium">
                      {mockJob.category}
                    </span>
                  </div>
                </div>
              </div>

              {/* Detailed Description */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-3">Descrição Detalhada</h3>
                <p className="text-gray-300 leading-relaxed">{mockJob.details}</p>
              </div>

              {/* Requirements */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-3">Requisitos</h3>
                <ul className="space-y-2">
                  {mockJob.requirements.map((req, index) => (
                    <li key={index} className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                      <span className="text-gray-300">{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Timeline */}
              <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-5 w-5 text-orange-400" />
                  <span className="font-semibold text-orange-400">Prazo:</span>
                  <span className="text-white">{mockJob.timeline}</span>
                </div>
              </div>
            </div>

            {/* Photos */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Fotos do Problema</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {mockJob.photos.map((photo, index) => (
                  <div key={index} className="aspect-square bg-gray-700 rounded-lg flex items-center justify-center hover:bg-gray-600 transition-colors cursor-pointer">
                    <Camera className="h-8 w-8 text-gray-400" />
                  </div>
                ))}
              </div>
            </div>

            {/* Location */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Localização</h3>
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-purple-400 mt-1" />
                <div>
                  <p className="text-white font-medium">{mockJob.location.address}</p>
                  <p className="text-gray-400 text-sm">Distância: {mockJob.location.distance}</p>
                </div>
              </div>
              
              {/* Map Placeholder */}
              <div className="mt-4 h-48 bg-gray-700 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-400">Mapa da localização</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Client Info */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Informações do Cliente</h3>
              
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center">
                  <User className="h-8 w-8 text-white" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-white font-semibold">{mockJob.client.name}</h4>
                    {mockJob.client.verified && (
                      <Shield className="h-4 w-4 text-green-400" />
                    )}
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-white">{mockJob.client.rating}</span>
                    </div>
                    <span className="text-gray-400">({mockJob.client.reviews} avaliações)</span>
                  </div>
                  <p className="text-gray-400 text-sm">Membro desde {mockJob.client.memberSince}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button className="flex items-center justify-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded-lg transition-all">
                  <Phone className="h-4 w-4" />
                  <span className="text-sm">Ligar</span>
                </button>
                <button className="flex items-center justify-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded-lg transition-all">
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

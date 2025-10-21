'use client';

import Link from 'next/link';
import { 
  Home,
  Paintbrush,
  Car,
  Laptop,
  Scissors,
  Zap,
  Wrench,
  Hammer,
  Brush,
  Camera,
  Heart,
  Book,
  Music,
  Gamepad2,
  Shirt,
  Coffee,
  Plane,
  Dog,
  ArrowLeft
} from 'lucide-react';

export default function Categorias() {
  const categories = [
    { icon: Home, name: 'Reformas', category: 'reformas', gradient: 'from-blue-500 to-cyan-500', description: 'Reformas completas e reparos' },
    { icon: Zap, name: 'Elétrica', category: 'eletrica', gradient: 'from-yellow-500 to-orange-500', description: 'Instalações e manutenção elétrica' },
    { icon: Paintbrush, name: 'Design', category: 'design', gradient: 'from-purple-500 to-pink-500', description: 'Design de interiores e decoração' },
    { icon: Car, name: 'Automotivo', category: 'automotivo', gradient: 'from-red-500 to-rose-500', description: 'Mecânica e serviços automotivos' },
    { icon: Laptop, name: 'Tecnologia', category: 'tecnologia', gradient: 'from-green-500 to-emerald-500', description: 'Suporte técnico e desenvolvimento' },
    { icon: Scissors, name: 'Beleza', category: 'beleza', gradient: 'from-pink-500 to-rose-500', description: 'Cabelo, maquiagem e estética' },
    { icon: Wrench, name: 'Encanamento', category: 'encanamento', gradient: 'from-blue-600 to-blue-400', description: 'Instalações hidráulicas' },
    { icon: Hammer, name: 'Marcenaria', category: 'marcenaria', gradient: 'from-amber-600 to-yellow-500', description: 'Móveis sob medida' },
    { icon: Brush, name: 'Pintura', category: 'pintura', gradient: 'from-indigo-500 to-purple-500', description: 'Pintura residencial e comercial' },
    { icon: Camera, name: 'Fotografia', category: 'fotografia', gradient: 'from-gray-600 to-gray-400', description: 'Eventos e ensaios fotográficos' },
    { icon: Heart, name: 'Saúde', category: 'saude', gradient: 'from-red-400 to-pink-400', description: 'Cuidados pessoais e bem-estar' },
    { icon: Book, name: 'Educação', category: 'educacao', gradient: 'from-blue-500 to-indigo-500', description: 'Aulas particulares e cursos' },
    { icon: Music, name: 'Música', category: 'musica', gradient: 'from-purple-400 to-pink-400', description: 'Aulas de instrumentos e eventos' },
    { icon: Gamepad2, name: 'Entretenimento', category: 'entretenimento', gradient: 'from-cyan-500 to-blue-500', description: 'Animação de festas e eventos' },
    { icon: Shirt, name: 'Moda', category: 'moda', gradient: 'from-rose-500 to-pink-500', description: 'Costura e consultoria de estilo' },
    { icon: Coffee, name: 'Gastronomia', category: 'gastronomia', gradient: 'from-amber-500 to-orange-500', description: 'Chef particular e catering' },
    { icon: Plane, name: 'Viagens', category: 'viagens', gradient: 'from-sky-500 to-cyan-500', description: 'Planejamento e guias turísticos' },
    { icon: Dog, name: 'Pet Care', category: 'petcare', gradient: 'from-green-400 to-emerald-500', description: 'Cuidados com animais de estimação' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black">
      <div className="px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Link href="/dashboard" className="p-2 rounded-xl bg-gray-800/50 hover:bg-gray-700/50 transition-all">
              <ArrowLeft className="w-6 h-6 text-white" />
            </Link>
            <div>
              <h1 className="text-3xl font-black text-white">🔧 Todas as Categorias</h1>
              <p className="text-gray-400 mt-1">Escolha o serviço que você precisa</p>
            </div>
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map(({ icon: Icon, name, category, gradient, description }) => (
            <div key={category} className="relative group">
              <div className={`absolute -inset-0.5 bg-gradient-to-r ${gradient} rounded-2xl opacity-40 group-hover:opacity-70 transition-opacity blur-sm`}></div>
              <Link
                href={`/pedidos/novo?categoria=${category}`}
                className="relative block bg-gray-800/90 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6 text-center hover:scale-105 transition-all duration-300"
              >
                <div className={`w-16 h-16 bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                  <Icon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-gray-200 transition-colors mb-2">{name}</h3>
                <p className="text-xs text-gray-400 group-hover:text-gray-300 transition-colors">{description}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

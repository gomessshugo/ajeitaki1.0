'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, MapPin, Phone, MessageSquare, User, CheckCircle, ChevronLeft, ChevronRight, Plus } from 'lucide-react';

const mockSchedule = [
  {
    id: 1,
    title: 'Reparo de Torneira',
    client: 'Maria Silva',
    date: '2025-09-24',
    time: '14:00',
    duration: '1-2 horas',
    location: 'Rua das Flores, 123',
    status: 'confirmado',
    price: 80
  },
  {
    id: 2,
    title: 'Instalação de Chuveiro',
    client: 'João Santos',
    date: '2025-09-25',
    time: '09:00',
    duration: '2-3 horas',
    location: 'Av. Principal, 456',
    status: 'pendente',
    price: 150
  },
  {
    id: 3,
    title: 'Troca de Lâmpadas',
    client: 'Ana Costa',
    date: '2025-09-26',
    time: '16:00',
    duration: '1 hora',
    location: 'Rua do Sol, 789',
    status: 'confirmado',
    price: 45
  }
];

export default function ProfessionalAgenda() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month');

  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const day = new Date(year, month, -i);
      days.push({ date: day, isCurrentMonth: false });
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      days.push({ date, isCurrentMonth: true });
    }
    
    const remainingDays = 42 - days.length;
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(year, month + 1, day);
      days.push({ date, isCurrentMonth: false });
    }
    
    return days;
  };

  const getAppointmentsForDate = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    return mockSchedule.filter(apt => apt.date === dateStr);
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <div className="max-w-6xl mx-auto px-4 lg:px-6 py-4 lg:py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 lg:mb-8 space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-3 lg:space-x-4">
            <Link href="/professional/dashboard" className="text-gray-400 hover:text-white transition-colors">
              <ArrowLeft className="h-5 w-5 lg:h-6 lg:w-6" />
            </Link>
            <div>
              <h1 className="text-xl lg:text-3xl font-bold text-white">Agenda</h1>
              <p className="text-sm lg:text-base text-gray-400 hidden sm:block">Gerencie seus compromissos</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="bg-blue-500/20 text-blue-400 px-3 lg:px-4 py-1 lg:py-2 rounded-full text-xs lg:text-sm font-medium">
              {mockSchedule.length} agendamentos
            </div>
            
            <div className="flex bg-gray-800 rounded-lg p-1">
              <button 
                onClick={() => setViewMode('month')}
                className={`px-3 py-1 rounded text-sm transition-all ${
                  viewMode === 'month' 
                    ? 'bg-orange-500 text-white' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Mês
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 rounded text-sm transition-all ${
                  viewMode === 'list' 
                    ? 'bg-orange-500 text-white' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Lista
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'month' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white">
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </h2>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => navigateMonth(-1)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-all"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button 
                    onClick={() => setCurrentDate(new Date())}
                    className="px-3 py-1 text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    Hoje
                  </button>
                  <button 
                    onClick={() => navigateMonth(1)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-all"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-2">
                {dayNames.map(day => (
                  <div key={day} className="text-center text-sm font-medium text-gray-400 p-2">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {getDaysInMonth(currentDate).map((day, index) => {
                  const appointments = getAppointmentsForDate(day.date);
                  const isToday = day.date.toDateString() === new Date().toDateString();
                  const isSelected = day.date.toDateString() === selectedDate.toDateString();
                  
                  return (
                    <button
                      key={index}
                      onClick={() => setSelectedDate(day.date)}
                      className={`p-2 min-h-[3rem] lg:min-h-[4rem] text-sm border border-gray-700/50 hover:border-orange-500/50 transition-all ${
                        !day.isCurrentMonth ? 'text-gray-600 bg-gray-800/30' :
                        isToday ? 'bg-orange-500/20 text-orange-400 border-orange-500/50' :
                        isSelected ? 'bg-orange-500/10 text-orange-300 border-orange-500/30' :
                        'text-gray-300 hover:bg-gray-700/50'
                      }`}
                    >
                      <div className="font-medium">{day.date.getDate()}</div>
                      {appointments.length > 0 && (
                        <div className="flex justify-center mt-1">
                          <div className="w-1.5 h-1.5 bg-blue-400 rounded-full"></div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6">
              <h3 className="text-lg font-semibold text-white mb-4">
                {selectedDate.toLocaleDateString('pt-BR', { 
                  weekday: 'long', 
                  day: 'numeric', 
                  month: 'long' 
                })}
              </h3>
              
              {getAppointmentsForDate(selectedDate).length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400">Nenhum agendamento</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {getAppointmentsForDate(selectedDate).map(apt => (
                    <div key={apt.id} className="bg-gray-700/50 rounded-lg p-3">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="text-white font-medium text-sm">{apt.title}</h4>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          apt.status === 'confirmado' ? 'bg-green-500/20 text-green-400' :
                          apt.status === 'pendente' ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          {apt.status}
                        </span>
                      </div>
                      <p className="text-gray-400 text-sm mb-2">{apt.client}</p>
                      <div className="flex items-center space-x-3 text-xs text-gray-400">
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{apt.time}</span>
                        </div>
                        <span>R$ {apt.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {mockSchedule.map((appointment) => (
              <div key={appointment.id} className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 lg:p-6 hover:border-orange-500/50 transition-all">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg lg:text-xl font-semibold text-white mb-2">{appointment.title}</h3>
                    <div className="flex items-center space-x-4 text-sm text-gray-400 mb-3 lg:mb-0">
                      <div className="flex items-center space-x-1">
                        <User className="h-4 w-4" />
                        <span>{appointment.client}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(appointment.date).toLocaleDateString('pt-BR')}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{appointment.time}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col lg:flex-row items-start lg:items-center space-y-3 lg:space-y-0 lg:space-x-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      appointment.status === 'confirmado' ? 'bg-green-500/20 text-green-400' :
                      appointment.status === 'pendente' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {appointment.status}
                    </span>
                    
                    <div className="text-lg font-bold text-green-400">
                      R$ {appointment.price}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm text-gray-400">
                    <MapPin className="h-4 w-4" />
                    <span>{appointment.location}</span>
                    <span>•</span>
                    <span>{appointment.duration}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-all">
                      <Phone className="h-4 w-4" />
                    </button>
                    <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-all">
                      <MessageSquare className="h-4 w-4" />
                    </button>
                    <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-all">
                      <MapPin className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Mock database usando localStorage para simular dados reais
export const DataService = {
  // Jobs/Pedidos
  getJobs: () => {
    if (typeof window === 'undefined') return [];
    const jobs = localStorage.getItem('ajeitaki_jobs');
    return jobs ? JSON.parse(jobs) : [
      {
        id: 1,
        title: 'Reparo de Torneira',
        description: 'Torneira da cozinha está vazando constantemente. Precisa de reparo urgente para evitar desperdício de água.',
        category: 'Encanamento',
        budget: 80,
        urgency: 'Urgente',
        location: {
          address: 'Rua das Flores, 123 - Centro',
          distance: '2.1 km',
          lat: -23.5505,
          lng: -46.6333
        },
        client: {
          id: 1,
          name: 'Maria Silva',
          rating: 4.8,
          reviews: 23,
          phone: '(11) 99999-1111',
          verified: true
        },
        photos: [
          '/api/placeholder/400/300',
          '/api/placeholder/400/300'
        ],
        createdAt: new Date('2025-09-24T10:30:00'),
        status: 'open', // open, assigned, in_progress, completed, cancelled
        details: 'A torneira começou a vazar há 3 dias e está piorando. Já tentei apertar, mas não resolve.',
        proposals: []
      },
      {
        id: 2,
        title: 'Instalação de Chuveiro Elétrico',
        description: 'Preciso instalar um chuveiro elétrico novo no banheiro da suíte.',
        category: 'Elétrica',
        budget: 150,
        urgency: 'Normal',
        location: {
          address: 'Av. Principal, 456 - Jardim',
          distance: '3.5 km',
          lat: -23.5615,
          lng: -46.6445
        },
        client: {
          id: 2,
          name: 'João Santos',
          rating: 4.9,
          reviews: 45,
          phone: '(11) 99999-2222',
          verified: true
        },
        photos: ['/api/placeholder/400/300'],
        createdAt: new Date('2025-09-24T09:15:00'),
        status: 'open',
        details: 'Chuveiro novo já comprado, preciso apenas da instalação. Banheiro já tem ponto elétrico.',
        proposals: []
      }
    ];
  },

  saveJobs: (jobs) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('ajeitaki_jobs', JSON.stringify(jobs));
  },

  addJob: (job) => {
    const jobs = DataService.getJobs();
    const newJob = {
      ...job,
      id: Date.now(),
      createdAt: new Date(),
      status: 'open',
      proposals: []
    };
    jobs.push(newJob);
    DataService.saveJobs(jobs);
    return newJob;
  },

  // Proposals/Propostas
  addProposal: (jobId, proposal) => {
    const jobs = DataService.getJobs();
    const jobIndex = jobs.findIndex(job => job.id === parseInt(jobId));
    
    if (jobIndex !== -1) {
      const newProposal = {
        ...proposal,
        id: Date.now(),
        createdAt: new Date(),
        status: 'pending' // pending, accepted, rejected
      };
      
      jobs[jobIndex].proposals.push(newProposal);
      DataService.saveJobs(jobs);
      return newProposal;
    }
    return null;
  },

  getProposals: (jobId) => {
    const jobs = DataService.getJobs();
    const job = jobs.find(job => job.id === parseInt(jobId));
    return job ? job.proposals : [];
  },

  // Chats/Mensagens
  getChats: () => {
    if (typeof window === 'undefined') return [];
    const chats = localStorage.getItem('ajeitaki_chats');
    return chats ? JSON.parse(chats) : [];
  },

  saveChats: (chats) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('ajeitaki_chats', JSON.stringify(chats));
  },

  addMessage: (chatId, message) => {
    const chats = DataService.getChats();
    let chat = chats.find(c => c.id === chatId);
    
    if (!chat) {
      chat = {
        id: chatId,
        messages: [],
        participants: message.participants || []
      };
      chats.push(chat);
    }
    
    const newMessage = {
      ...message,
      id: Date.now(),
      timestamp: new Date(),
      status: 'sent'
    };
    
    chat.messages.push(newMessage);
    chat.lastMessage = newMessage.content;
    chat.lastMessageTime = newMessage.timestamp;
    
    DataService.saveChats(chats);
    return newMessage;
  },

  // Professional Data
  getProfessionalProfile: () => {
    if (typeof window === 'undefined') return null;
    const profile = localStorage.getItem('ajeitaki_professional_profile');
    return profile ? JSON.parse(profile) : {
      id: 1,
      name: 'Profissional',
      email: 'profissional@ajeitaki.com',
      phone: '(11) 99999-0000',
      specialties: ['Encanamento', 'Elétrica'],
      rating: 4.8,
      reviews: 127,
      experience: '5 anos',
      description: 'Profissional experiente em reparos domésticos.',
      photos: [],
      verified: true
    };
  },

  saveProfessionalProfile: (profile) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('ajeitaki_professional_profile', JSON.stringify(profile));
  },

  // Transactions/Financeiro
  getTransactions: () => {
    if (typeof window === 'undefined') return [];
    const transactions = localStorage.getItem('ajeitaki_transactions');
    return transactions ? JSON.parse(transactions) : [
      {
        id: 1,
        type: 'receita',
        description: 'Reparo de torneira - Maria Silva',
        amount: 80,
        date: new Date('2025-09-23T14:30:00'),
        status: 'completed'
      },
      {
        id: 2,
        type: 'receita',
        description: 'Instalação elétrica - João Costa',
        amount: 120,
        date: new Date('2025-09-22T10:15:00'),
        status: 'completed'
      }
    ];
  },

  addTransaction: (transaction) => {
    const transactions = DataService.getTransactions();
    const newTransaction = {
      ...transaction,
      id: Date.now(),
      date: new Date()
    };
    transactions.push(newTransaction);
    localStorage.setItem('ajeitaki_transactions', JSON.stringify(transactions));
    return newTransaction;
  },

  // Utility functions
  clearAllData: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('ajeitaki_jobs');
    localStorage.removeItem('ajeitaki_chats');
    localStorage.removeItem('ajeitaki_professional_profile');
    localStorage.removeItem('ajeitaki_transactions');
  }
};

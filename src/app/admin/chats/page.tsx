'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { collection, query, orderBy, onSnapshot, doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Link from 'next/link';
import {
  MessageSquare, ArrowLeft, Search, Filter, Eye, Send,
  User, Clock, CheckCircle, AlertCircle, X
} from 'lucide-react';
import { listenToChatMessages, sendMessage } from '@/services/chat';
import { Chat, ChatMessage } from '@/services/chat';

interface ChatWithDetails extends Chat {
  clientName?: string;
  professionalName?: string;
  lastMessagePreview?: string;
}

export default function AdminChats() {
  const { user } = useAuth();
  const [chats, setChats] = useState<ChatWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Ouvir todos os chats
    const chatsQuery = query(
      collection(db, 'chats'),
      orderBy('lastMessageAt', 'desc')
    );

    const unsubscribe = onSnapshot(chatsQuery, async (snapshot) => {
      const chatsData = await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const chatData = { id: docSnap.id, ...docSnap.data() } as Chat;
          
          // Buscar nomes dos participantes
          try {
            const [clientDoc, professionalDoc] = await Promise.all([
              getDoc(doc(db, 'users', chatData.clientId)),
              getDoc(doc(db, 'users', chatData.professionalId))
            ]);
            
            return {
              ...chatData,
              clientName: clientDoc.data()?.displayName || clientDoc.data()?.name || 'Cliente',
              professionalName: professionalDoc.data()?.displayName || professionalDoc.data()?.name || 'Profissional',
              lastMessagePreview: chatData.lastMessage || 'Sem mensagens'
            };
          } catch {
            return {
              ...chatData,
              clientName: 'Cliente',
              professionalName: 'Profissional',
              lastMessagePreview: chatData.lastMessage || 'Sem mensagens'
            };
          }
        })
      );

      setChats(chatsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Ouvir mensagens do chat selecionado
  useEffect(() => {
    if (!selectedChat) {
      setChatMessages([]);
      return;
    }

    const unsubscribe = listenToChatMessages(selectedChat.id, (messages) => {
      setChatMessages(messages);
    });

    return () => unsubscribe();
  }, [selectedChat]);

  const handleSendMessage = async () => {
    if (!selectedChat || !newMessage.trim() || !user || sending) return;

    setSending(true);
    try {
      await sendMessage({
        chatId: selectedChat.id,
        senderId: user.uid,
        senderName: user.displayName || 'Admin',
        senderType: 'admin',
        message: newMessage.trim()
      });

      setNewMessage('');
      console.log('✅ Mensagem enviada como admin');
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem:', error);
      alert('Erro ao enviar mensagem. Tente novamente.');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return 'Hoje';
    }
    return date.toLocaleDateString('pt-BR');
  };

  const filteredChats = chats.filter(chat => {
    const search = searchTerm.toLowerCase();
    return (
      chat.clientName?.toLowerCase().includes(search) ||
      chat.professionalName?.toLowerCase().includes(search) ||
      chat.lastMessagePreview?.toLowerCase().includes(search)
    );
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-6 w-6" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Gerenciar Chats</h1>
              <p className="text-gray-400 text-sm">Intermediar conversas entre clientes e profissionais</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4">
        {selectedChat ? (
          // View de chat selecionado
          <div className="bg-gray-800 rounded-xl border border-gray-700 h-[calc(100vh-200px)] flex flex-col">
            {/* Header do chat */}
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedChat(null)}
                  className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div>
                  <h2 className="font-semibold text-lg">
                    {chats.find(c => c.id === selectedChat.id)?.clientName || 'Cliente'} ↔ {' '}
                    {chats.find(c => c.id === selectedChat.id)?.professionalName || 'Profissional'}
                  </h2>
                  <p className="text-gray-400 text-sm">Chat ID: {selectedChat.id.substring(0, 8)}...</p>
                </div>
              </div>
            </div>

            {/* Mensagens */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((message) => {
                const isAdmin = message.senderType === 'admin';
                return (
                  <div key={message.id} className={`flex ${isAdmin ? 'justify-center' : message.senderType === 'client' ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-md rounded-lg p-3 ${
                      isAdmin 
                        ? 'bg-yellow-600/20 border border-yellow-500/50 text-yellow-200'
                        : message.senderType === 'client'
                        ? 'bg-gray-700 text-white'
                        : 'bg-orange-600 text-white'
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold">{message.senderName}</span>
                        {isAdmin && <span className="text-xs bg-yellow-500/30 px-2 py-0.5 rounded">ADMIN</span>}
                      </div>
                      {message.imageUrl && (
                        <div className="mb-2 rounded-lg overflow-hidden">
                          <img src={message.imageUrl} alt="Imagem" className="max-w-full h-auto rounded-lg" />
                        </div>
                      )}
                      {message.fileUrl && (
                        <div className="mb-2 p-2 bg-black/20 rounded-lg">
                          <a href={message.fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm underline">
                            📎 {message.fileName || 'Arquivo'}
                          </a>
                        </div>
                      )}
                      <div className="break-words">{message.message}</div>
                      <div className="text-xs mt-1 opacity-70">{formatTime(message.createdAt)}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input para admin enviar mensagem */}
            <div className="p-4 border-t border-gray-700">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Digite uma mensagem como admin..."
                  className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || sending}
                  className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {sending ? (
                    <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Enviar</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2">💡 Você está enviando como administrador. Suas mensagens aparecerão destacadas.</p>
            </div>
          </div>
        ) : (
          // Lista de chats
          <div className="space-y-4">
            {/* Busca */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar chats por cliente, profissional ou mensagem..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Lista de chats */}
            <div className="bg-gray-800 rounded-xl border border-gray-700">
              <div className="p-4 border-b border-gray-700">
                <h2 className="text-lg font-semibold">Todas as Conversas ({filteredChats.length})</h2>
              </div>
              
              {filteredChats.length === 0 ? (
                <div className="p-8 text-center">
                  <MessageSquare className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">Nenhum chat encontrado</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-700">
                  {filteredChats.map((chat) => (
                    <button
                      key={chat.id}
                      onClick={() => setSelectedChat(chat)}
                      className="w-full p-4 hover:bg-gray-700/50 transition-colors text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white font-semibold">
                              {chat.clientName?.charAt(0).toUpperCase() || 'C'}
                            </div>
                            <div>
                              <h3 className="font-semibold text-white">
                                {chat.clientName || 'Cliente'} ↔ {chat.professionalName || 'Profissional'}
                              </h3>
                              <p className="text-gray-400 text-sm">{chat.lastMessagePreview}</p>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-gray-400 text-sm">
                            {chat.lastMessageAt ? formatDate(chat.lastMessageAt) : 'N/A'}
                          </p>
                          {(chat.unreadCountClient || 0) + (chat.unreadCountProfessional || 0) > 0 && (
                            <span className="inline-block mt-1 px-2 py-1 bg-orange-500 text-white text-xs rounded-full">
                              {(chat.unreadCountClient || 0) + (chat.unreadCountProfessional || 0)} não lidas
                            </span>
                          )}
                        </div>
                        <Eye className="h-5 w-5 text-gray-400 ml-4" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


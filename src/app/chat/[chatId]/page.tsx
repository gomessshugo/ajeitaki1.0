'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { chatsService, realtimeService } from '@/services/firebase';
import { Chat, ChatMessage } from '@/types/firebase';
import {
  Send, Phone, Video, Paperclip, Image, Smile,
  MoreVertical, Archive, Star, AlertCircle, 
  Check, CheckCheck, Mic, Camera, Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FadeIn, AnimatedList } from '@/components/ui/Animations';
import { useToast, ToastContainer } from '@/components/ui/Toast';
import { LoadingSpinner, FullPageLoader } from '@/components/ui/LoadingSpinner';
import { useParams } from 'next/navigation';

export default function ChatPage() {
  const params = useParams();
  const chatId = params.chatId as string;
  const { user } = useAuth();
  const { toasts, addToast, removeToast, success, error } = useToast();
  
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!chatId || !user) return;
    
    loadChat();
    setupRealtimeListeners();
    
    return () => {
      // Cleanup listeners se necessário
    };
  }, [chatId, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChat = async () => {
    try {
      setLoading(true);
      const chatData = await chatsService.getById(chatId);
      setChat(chatData);
      
      if (chatData) {
        const messagesData = await chatsService.getMessages(chatId);
        setMessages(messagesData);
        
        // Marcar mensagens como lidas
        await chatsService.markAsRead(chatId, user!.id);
      }
    } catch (error) {
      console.error('Erro ao carregar chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeListeners = () => {
    // Listener para novas mensagens
    const unsubscribeMessages = realtimeService.subscribeToMessages(
      chatId,
      (newMessages) => {
        setMessages(newMessages);
        if (user) {
          chatsService.markAsRead(chatId, user.id);
        }
      }
    );

    // Listener para status de typing
    const unsubscribeTyping = realtimeService.subscribeToTyping(
      chatId,
      (typingUserId) => {
        if (typingUserId !== user?.id) {
          setTyping(typingUserId);
          // Remove typing status após 3 segundos
          setTimeout(() => setTyping(null), 3000);
        }
      }
    );

    return () => {
      unsubscribeMessages();
      unsubscribeTyping();
    };
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || !chat || sending) return;

    setSending(true);
    try {
      const message: Omit<ChatMessage, 'id' | 'createdAt'> = {
        chatId,
        senderId: user.id,
        senderName: user.name || 'Usuário',
        content: newMessage.trim(),
        type: 'text',
        readBy: [user.id]
      };

      await chatsService.sendMessage(chatId, message);
      setNewMessage('');
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleTyping = () => {
    if (user) {
      realtimeService.updateTypingStatus(chatId, user.id);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (timestamp: any) => {
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (timestamp: any) => {
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Hoje';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem';
    } else {
      return date.toLocaleDateString('pt-BR');
    }
  };

  const getOtherParticipant = () => {
    if (!chat || !user) return null;
    return chat.participants.find(p => p.id !== user.id);
  };

  const otherParticipant = getOtherParticipant();

  if (loading) {
    return <FullPageLoader message="Carregando conversa..." />;
  }

  if (!chat) {
    return (
      <div className="h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Conversa não encontrada</h2>
          <p className="text-gray-400">Esta conversa pode ter sido removida ou você não tem acesso a ela.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex flex-col">
      {/* Header do Chat */}
      <div className="bg-gray-800/80 border-b border-gray-700 p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white font-semibold">
            {otherParticipant?.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-white font-semibold">{otherParticipant?.name}</h1>
            <p className="text-gray-400 text-sm">
              {chat.serviceRequest ? `Sobre: ${chat.serviceRequest.title}` : 'Conversa geral'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors">
            <Phone className="h-5 w-5" />
          </button>
          <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors">
            <Video className="h-5 w-5" />
          </button>
          <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors">
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Lista de Mensagens */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => {
          const isMyMessage = message.senderId === user?.id;
          const showDate = index === 0 || 
            formatDate(messages[index - 1].createdAt) !== formatDate(message.createdAt);

          return (
            <div key={message.id}>
              {showDate && (
                <div className="text-center py-2">
                  <span className="bg-gray-700 text-gray-300 text-xs px-3 py-1 rounded-full">
                    {formatDate(message.createdAt)}
                  </span>
                </div>
              )}

              <div className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs md:max-w-md ${
                  isMyMessage 
                    ? 'bg-orange-600 text-white' 
                    : 'bg-gray-700 text-white'
                } rounded-lg p-3 shadow-lg`}>
                  <div className="break-words">{message.content}</div>
                  <div className={`text-xs mt-1 ${
                    isMyMessage ? 'text-orange-200' : 'text-gray-400'
                  }`}>
                    {formatTime(message.createdAt)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {typing && (
          <div className="flex justify-start">
            <div className="bg-gray-700 text-gray-300 rounded-lg p-3 shadow-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input de Mensagem */}
      <div className="bg-gray-800/80 border-t border-gray-700 p-4">
        <div className="flex items-center space-x-2">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*,application/pdf,.doc,.docx"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Paperclip className="h-5 w-5" />
          </button>

          <div className="flex-1 relative">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                handleTyping();
              }}
              onKeyPress={handleKeyPress}
              placeholder="Digite sua mensagem..."
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 pr-12"
            />
            <button className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white">
              <Smile className="h-5 w-5" />
            </button>
          </div>

          <button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
            className="p-3 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white rounded-xl transition-colors"
          >
            {sending ? (
              <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

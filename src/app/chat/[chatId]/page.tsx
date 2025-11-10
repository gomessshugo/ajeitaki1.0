'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

// Para export estático (mobile)
export const dynamic = 'force-dynamic';
export const dynamicParams = true;
import {
  Send, Phone, Video, Paperclip, Image, Smile,
  MoreVertical, Archive, Star, AlertCircle, 
  Check, CheckCheck, Mic, Camera, Plus, ArrowLeft, User, X, File, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// 🔥 IMPORTAR NOVOS SERVICES
import { 
  listenToChat,
  listenToChatMessages,
  sendMessage,
  markAsRead
} from '@/services/chat';
import { Chat, ChatMessage } from '@/services/chat';

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const chatId = params.chatId as string;
  const { user } = useAuth();
  
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 🔥 OUVIR CHAT EM TEMPO REAL
  useEffect(() => {
    if (!chatId || !user) return;
    
    console.log('🔥 Iniciando listener de chat:', chatId);

    const unsubscribeChat = listenToChat(chatId, (chatData) => {
      console.log('📥 Chat recebido:', chatData);
      setChat(chatData);
      setLoading(false);
    });

    const unsubscribeMessages = listenToChatMessages(chatId, (messagesData) => {
      console.log('📥 Mensagens recebidas:', messagesData.length);
      setMessages(messagesData);
    });

    return () => {
      console.log('🛑 Removendo listeners de chat');
      unsubscribeChat();
      unsubscribeMessages();
    };
  }, [chatId, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 🔥 MARCAR COMO LIDO QUANDO ABRIR O CHAT
  useEffect(() => {
    if (chat && user) {
      const isClient = chat.clientId === user.uid;
      const userType = isClient ? 'client' : 'professional';
      markAsRead(chatId, user.uid, userType);
    }
  }, [chat, user, chatId]);

  // 🔥 FUNÇÃO PARA UPLOAD DE IMAGEM
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione apenas imagens');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('Imagem muito grande. Máximo 10MB');
      return;
    }

    setSelectedImage(file);
    setSelectedFile(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // 🔥 FUNÇÃO PARA UPLOAD DE ARQUIVO
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Máximo 20MB');
      return;
    }

    setSelectedFile(file);
    setSelectedImage(null);
    setImagePreview(null);
  };

  // 🔥 FUNÇÃO PARA REMOVER IMAGEM/ARQUIVO SELECIONADO
  const handleRemoveAttachment = () => {
    setSelectedImage(null);
    setSelectedFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  // 🔥 FUNÇÃO PARA ENVIAR MENSAGEM
  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !selectedImage && !selectedFile) || !user || !chat || sending || uploading) return;

    setSending(true);
    setUploading(true);
    try {
      let imageUrl: string | undefined;
      let fileUrl: string | undefined;
      let fileName: string | undefined;

      // Upload de imagem
      if (selectedImage) {
        try {
          const fileExtension = selectedImage.name.split('.').pop() || 'jpg';
          const fileName = `chat_${Date.now()}.${fileExtension}`;
          const storagePath = `chat_images/${chatId}/${fileName}`;
          const storageRef = ref(storage, storagePath);
          const snapshot = await uploadBytes(storageRef, selectedImage);
          imageUrl = await getDownloadURL(snapshot.ref);
          console.log('✅ Imagem enviada:', imageUrl);
        } catch (uploadError: any) {
          console.error('❌ Erro ao fazer upload da imagem:', uploadError);
          alert('Erro ao enviar imagem. Tente novamente.');
          setSending(false);
          setUploading(false);
          return;
        }
      }

      // Upload de arquivo
      if (selectedFile) {
        try {
          const fileExtension = selectedFile.name.split('.').pop() || 'file';
          const fileName = `chat_${Date.now()}.${fileExtension}`;
          const storagePath = `chat_files/${chatId}/${fileName}`;
          const storageRef = ref(storage, storagePath);
          const snapshot = await uploadBytes(storageRef, selectedFile);
          fileUrl = await getDownloadURL(snapshot.ref);
          fileName = selectedFile.name;
          console.log('✅ Arquivo enviado:', fileUrl);
        } catch (uploadError: any) {
          console.error('❌ Erro ao fazer upload do arquivo:', uploadError);
          alert('Erro ao enviar arquivo. Tente novamente.');
          setSending(false);
          setUploading(false);
          return;
        }
      }

      // Determinar tipo de sender
      const isClient = chat.clientId === user.uid;
      const senderType = isClient ? 'client' : 'professional';

      // Enviar mensagem
      await sendMessage({
        chatId,
        senderId: user.uid,
        senderName: user.displayName || 'Usuário',
        senderType,
        message: newMessage.trim() || (selectedImage ? '📷 Imagem' : selectedFile ? `📎 ${selectedFile.name}` : ''),
        imageUrl,
        fileUrl,
        fileName
      });

      setNewMessage('');
      handleRemoveAttachment();
      setTyping(false);
      console.log('✅ Mensagem enviada com sucesso');
      
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem:', error);
      setError('Erro ao enviar mensagem. Tente novamente.');
    } finally {
      setSending(false);
      setUploading(false);
    }
  };

  // 🔥 INDICADOR DE DIGITAÇÃO
  useEffect(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (newMessage.trim()) {
      setTyping(true);
      // Aqui você pode enviar um evento de "typing" para o Firestore se quiser
      // Por enquanto, apenas local
    } else {
      typingTimeoutRef.current = setTimeout(() => {
        setTyping(false);
      }, 1000);
    }

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [newMessage]);

  // 🔥 FUNÇÃO PARA ENVIAR COM ENTER
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // 🔥 FUNÇÃO PARA ROLAR PARA BAIXO
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 🔥 FUNÇÃO PARA FORMATAR HORÁRIO
  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // 🔥 FUNÇÃO PARA OBTER OUTRO PARTICIPANTE
  const getOtherParticipant = () => {
    if (!chat || !user) return null;
    return chat.participants.find(p => p.id !== user.uid);
  };

  const otherParticipant = getOtherParticipant();

  // 🔥 FUNÇÃO PARA FORMATAR DATA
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

  if (loading) {
    return (
      <div className="h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando conversa...</p>
        </div>
      </div>
    );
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
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-700 rounded-full transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-white" />
          </button>
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white font-semibold">
            {otherParticipant?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-white font-semibold">{otherParticipant?.name || 'Usuário'}</h1>
            <p className="text-gray-400 text-sm">
              {chat.serviceRequestId ? 'Conversa sobre serviço' : 'Conversa geral'}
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
          const isMyMessage = message.senderId === user?.uid;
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
                  {/* Exibir imagem se houver */}
                  {message.imageUrl && (
                    <div className="mb-2 rounded-lg overflow-hidden">
                      <img 
                        src={message.imageUrl} 
                        alt="Imagem enviada" 
                        className="max-w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => window.open(message.imageUrl, '_blank')}
                      />
                    </div>
                  )}
                  
                  {/* Exibir arquivo se houver */}
                  {message.fileUrl && (
                    <div className="mb-2 p-2 bg-black/20 rounded-lg flex items-center gap-2">
                      <File className="h-5 w-5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{message.fileName || 'Arquivo'}</p>
                        <a 
                          href={message.fileUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-xs underline hover:no-underline"
                        >
                          Baixar arquivo
                        </a>
                      </div>
                    </div>
                  )}
                  
                  {/* Exibir mensagem de texto se houver */}
                  {(message.message || (message as any).content) && (
                    <div className="break-words">{message.message || (message as any).content}</div>
                  )}
                  
                  <div className={`text-xs mt-1 flex items-center gap-1 ${
                    isMyMessage ? 'text-orange-200' : 'text-gray-400'
                  }`}>
                    {formatTime(message.createdAt)}
                    {isMyMessage && (
                      message.isRead ? (
                        <CheckCheck className="h-3 w-3" />
                      ) : (
                        <Check className="h-3 w-3" />
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Indicador de digitação */}
        {otherTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-700 text-white rounded-lg p-3 shadow-lg">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-xs text-gray-400">{otherParticipant?.name || 'Usuário'} está digitando...</span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-center">
            <div className="bg-red-600 text-white rounded-lg p-3 shadow-lg">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Preview de imagem/arquivo selecionado */}
      {(imagePreview || selectedFile) && (
        <div className="bg-gray-800/80 border-t border-gray-700 p-4">
          <div className="flex items-center gap-3 bg-gray-700/50 rounded-lg p-3">
            {imagePreview && (
              <div className="relative">
                <img src={imagePreview} alt="Preview" className="w-20 h-20 object-cover rounded-lg" />
                <button
                  onClick={handleRemoveAttachment}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            {selectedFile && (
              <div className="flex items-center gap-3 flex-1">
                <File className="h-8 w-8 text-orange-500" />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{selectedFile.name}</p>
                  <p className="text-gray-400 text-xs">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button
                  onClick={handleRemoveAttachment}
                  className="p-1 text-gray-400 hover:text-white transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Input de Mensagem */}
      <div className="bg-gray-800/80 border-t border-gray-700 p-4">
        <div className="flex items-center space-x-2">
          {/* Botões de anexo */}
          <div className="flex items-center gap-1">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => imageInputRef.current?.click()}
              className="p-2 text-gray-400 hover:text-orange-500 hover:bg-gray-700 rounded-lg transition-colors"
              title="Enviar imagem"
            >
              <Image className="h-5 w-5" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-gray-400 hover:text-orange-500 hover:bg-gray-700 rounded-lg transition-colors"
              title="Enviar arquivo"
            >
              <Paperclip className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Digite sua mensagem..."
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <button
            onClick={handleSendMessage}
            disabled={(!newMessage.trim() && !selectedImage && !selectedFile) || sending || uploading}
            className="p-3 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white rounded-xl transition-colors"
          >
            {sending || uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

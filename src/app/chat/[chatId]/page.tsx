'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import { storage, db } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, getDoc } from 'firebase/firestore';
import { hasPremiumPlan } from '@/services/subscriptions';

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
  markAsRead,
  updateChatTypingStatus,
  listenToChatTypingStatus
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
  const [clientTyping, setClientTyping] = useState(false);
  const [professionalTyping, setProfessionalTyping] = useState(false);
  const [adminTyping, setAdminTyping] = useState(false);
  const [clientPhoto, setClientPhoto] = useState<string | null>(null);
  const [professionalPhoto, setProfessionalPhoto] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sendTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isSendingRef = useRef(false); // Guard para evitar múltiplas chamadas simultâneas

  // 🔥 OUVIR CHAT EM TEMPO REAL
  useEffect(() => {
    if (!chatId || !user) return;

    const unsubscribeChat = listenToChat(chatId, (chatData) => {
      setChat(chatData);
      setLoading(false);
    });

    const unsubscribeMessages = listenToChatMessages(chatId, (messagesData) => {
      setMessages(messagesData);
    });

    // 🔥 OUVIR STATUS DE DIGITAÇÃO EM TEMPO REAL
    const unsubscribeTyping = listenToChatTypingStatus(
      chatId,
      (isClientTyping, isProfessionalTyping, isAdminTyping) => {
        setClientTyping(isClientTyping);
        setProfessionalTyping(isProfessionalTyping);
        setAdminTyping(isAdminTyping);
      }
    );

    return () => {
      unsubscribeChat();
      unsubscribeMessages();
      unsubscribeTyping();
    };
  }, [chatId, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Marcar como lido apenas uma vez quando o chat carregar
  const hasMarkedAsRead = useRef<string | null>(null);
  useEffect(() => {
    if (chat && user && hasMarkedAsRead.current !== chatId) {
      hasMarkedAsRead.current = chatId;
      const isClient = chat.clientId === user.uid;
      const userType = isClient ? 'client' : 'professional';
      markAsRead(chatId, user.uid, userType).catch(() => {
        // Silenciar erros - não crítico
      });
    }
  }, [chat?.id, user?.uid, chatId]);

  // 🔥 BUSCAR FOTOS DE PERFIL DOS PARTICIPANTES
  useEffect(() => {
    if (!chat) return;

    const loadPhotos = async () => {
      try {
        // Buscar foto do cliente
        if (chat.clientId) {
          const clientDoc = await getDoc(doc(db, 'users', chat.clientId));
          if (clientDoc.exists()) {
            const clientData = clientDoc.data();
            setClientPhoto(clientData.photoURL || clientData.avatar || null);
          } else {
            setClientPhoto(null);
          }
        } else {
          setClientPhoto(null);
        }

        // Buscar foto do profissional
        if (chat.professionalId) {
          const professionalDoc = await getDoc(doc(db, 'users', chat.professionalId));
          if (professionalDoc.exists()) {
            const professionalData = professionalDoc.data();
            setProfessionalPhoto(professionalData.photoURL || professionalData.avatar || null);
          } else {
            setProfessionalPhoto(null);
          }
        } else {
          setProfessionalPhoto(null);
        }
      } catch (error) {
        console.error('Erro ao carregar fotos de perfil:', error);
        setClientPhoto(null);
        setProfessionalPhoto(null);
      }
    };

    loadPhotos();
  }, [chat]);

  // 🔥 FUNÇÃO PARA UPLOAD DE IMAGEM
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    // Verificar se o usuário tem plano premium para enviar imagens
    if (user) {
      const isPremium = await hasPremiumPlan(user.uid);
      if (!isPremium) {
        alert('📸 Envio de imagens no chat é uma funcionalidade Premium!\n\nUpgrade para Premium ou Pro para enviar imagens e arquivos no chat.');
        if (imageInputRef.current) imageInputRef.current.value = '';
        router.push('/premium');
        return;
      }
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
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Máximo 20MB');
      return;
    }

    // Verificar se o usuário tem plano premium para enviar arquivos
    if (user) {
      const isPremium = await hasPremiumPlan(user.uid);
      if (!isPremium) {
        alert('📎 Envio de arquivos no chat é uma funcionalidade Premium!\n\nUpgrade para Premium ou Pro para enviar imagens e arquivos no chat.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        router.push('/premium');
        return;
      }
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
    if ((!newMessage.trim() && !selectedImage && !selectedFile) || !user || !chat || sending || uploading || isSendingRef.current) return;

    // Guard para evitar múltiplas chamadas simultâneas
    isSendingRef.current = true;

    // Limpar timeout anterior se existir
    if (sendTimeoutRef.current) {
      clearTimeout(sendTimeoutRef.current);
    }

    // Timeout de segurança para evitar travamento
    sendTimeoutRef.current = setTimeout(() => {
      setSending(false);
      setUploading(false);
      setError('Timeout ao enviar mensagem. Tente novamente.');
      sendTimeoutRef.current = null;
      isSendingRef.current = false;
    }, 30000); // 30 segundos

    setSending(true);
    setUploading(true);
    setError(null);
    
    try {
      let imageUrl: string | undefined;
      let fileUrl: string | undefined;
      let fileName: string | undefined;

      // Upload de imagem
      if (selectedImage) {
        try {
          const fileExtension = selectedImage.name.split('.').pop() || 'jpg';
          const storageFileName = `chat_${Date.now()}.${fileExtension}`;
          const storagePath = `chat_images/${chatId}/${storageFileName}`;
          const storageRef = ref(storage, storagePath);
          const snapshot = await uploadBytes(storageRef, selectedImage);
          imageUrl = await getDownloadURL(snapshot.ref);
        } catch (uploadError: any) {
          alert('Erro ao enviar imagem. Tente novamente.');
          setSending(false);
          setUploading(false);
          isSendingRef.current = false;
          if (sendTimeoutRef.current) {
            clearTimeout(sendTimeoutRef.current);
            sendTimeoutRef.current = null;
          }
          return;
        }
      }

      // Upload de arquivo
      if (selectedFile) {
        try {
          const fileExtension = selectedFile.name.split('.').pop() || 'file';
          const storageFileName = `chat_${Date.now()}.${fileExtension}`;
          const storagePath = `chat_files/${chatId}/${storageFileName}`;
          const storageRef = ref(storage, storagePath);
          const snapshot = await uploadBytes(storageRef, selectedFile);
          fileUrl = await getDownloadURL(snapshot.ref);
          fileName = selectedFile.name;
        } catch (uploadError: any) {
          alert('Erro ao enviar arquivo. Tente novamente.');
          setSending(false);
          setUploading(false);
          isSendingRef.current = false;
          if (sendTimeoutRef.current) {
            clearTimeout(sendTimeoutRef.current);
            sendTimeoutRef.current = null;
          }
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
      setError(null);
      if (sendTimeoutRef.current) {
        clearTimeout(sendTimeoutRef.current);
        sendTimeoutRef.current = null;
      }
      
    } catch (error: any) {
      const errorMessage = error?.message || 'Erro ao enviar mensagem. Tente novamente.';
      setError(errorMessage);
      alert(errorMessage);
    } finally {
      setSending(false);
      setUploading(false);
      isSendingRef.current = false;
    }
  };

  // Debounce para atualizar status de digitação
  useEffect(() => {
    if (!chat || !user) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Determinar tipo de usuário
    const isClient = chat.clientId === user.uid;
    const userType = isClient ? 'client' : (user.email?.includes('admin') ? 'admin' : 'professional');

    if (newMessage.trim()) {
      setTyping(true);
      // Debounce de 500ms para evitar muitas atualizações
      typingTimeoutRef.current = setTimeout(() => {
        updateChatTypingStatus(chatId, user.uid, userType, true).catch(() => {});
      }, 500);
    } else {
      typingTimeoutRef.current = setTimeout(() => {
        setTyping(false);
        updateChatTypingStatus(chatId, user.uid, userType, false).catch(() => {});
      }, 1000);
    }

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [newMessage, chat?.id, user?.uid, chatId]);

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

  // Memoizar otherParticipant para evitar recálculos
  const otherParticipant = useMemo(() => {
    if (!chat || !user) return null;
    
    // Se o usuário atual é o cliente, retornar dados do profissional
    if (chat.clientId === user.uid) {
      return {
        id: chat.professionalId,
        name: chat.professionalName,
        photo: professionalPhoto
      };
    }
    
    // Se o usuário atual é o profissional, retornar dados do cliente
    if (chat.professionalId === user.uid) {
      return {
        id: chat.clientId,
        name: chat.clientName,
        photo: clientPhoto
      };
    }
    
    return null;
  }, [chat, user, clientPhoto, professionalPhoto]);
  
  // 🔥 OBTER FOTO DO REMETENTE DA MENSAGEM
  const getSenderPhoto = (senderId: string) => {
    if (senderId === chat?.clientId) return clientPhoto;
    if (senderId === chat?.professionalId) return professionalPhoto;
    return null;
  };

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
      <div className="layout-client h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin w-12 h-12 border-4 border-[var(--primary-orange)] border-t-transparent rounded-full"></div>
          <p className="text-white">Carregando conversa...</p>
        </div>
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="layout-client h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Conversa não encontrada</h2>
          <p className="text-gray-400">Esta conversa pode ter sido removida ou você não tem acesso a ela.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="layout-client h-screen flex flex-col pb-0">
      {/* Header do Chat */}
      <div className="bg-neutral-black-light/95 border-b border-[var(--primary-orange)]/30 p-4 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-neutral-black-lighter rounded-full transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-white" />
          </button>
          {otherParticipant?.photo ? (
            <img 
              src={otherParticipant.photo} 
              alt={otherParticipant.name || 'Usuário'}
              className="w-10 h-10 rounded-full object-cover border-2 border-[var(--primary-orange)]"
            />
          ) : (
            <div className="w-10 h-10 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-full flex items-center justify-center text-white font-semibold">
              {otherParticipant?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
          )}
          <div>
            <h1 className="text-white font-semibold">{otherParticipant?.name || 'Usuário'}</h1>
            <p className="text-gray-400 text-sm">
              {chat.serviceRequestId ? 'Conversa sobre serviço' : 'Conversa geral'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button className="p-2 text-gray-400 hover:text-[var(--primary-orange)] hover:bg-neutral-black-lighter rounded-lg transition-colors">
            <Phone className="h-5 w-5" />
          </button>
          <button className="p-2 text-gray-400 hover:text-[var(--primary-orange)] hover:bg-neutral-black-lighter rounded-lg transition-colors">
            <Video className="h-5 w-5" />
          </button>
          <button className="p-2 text-gray-400 hover:text-[var(--primary-orange)] hover:bg-neutral-black-lighter rounded-lg transition-colors">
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
                  <span className="bg-neutral-black-light text-gray-300 text-xs px-3 py-1 rounded-full">
                    {formatDate(message.createdAt)}
                  </span>
                </div>
              )}

              <div className={`flex items-end gap-2 ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                {!isMyMessage && (
                  <div className="flex-shrink-0">
                    {getSenderPhoto(message.senderId) ? (
                      <img 
                        src={getSenderPhoto(message.senderId) || ''} 
                        alt={message.senderName}
                        className="w-8 h-8 rounded-full object-cover border border-[var(--primary-orange)]/30"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gradient-to-br from-[var(--primary-orange)] to-orange-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                        {message.senderName?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>
                )}
                <div className={`max-w-xs md:max-w-md ${
                  isMyMessage 
                    ? 'bg-[var(--primary-orange)] text-white' 
                    : 'bg-neutral-black-light text-white'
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
                    isMyMessage ? 'text-orange-100' : 'text-gray-400'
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
        {(clientTyping || professionalTyping || adminTyping) && (
          <div className="flex justify-start">
            <div className="bg-neutral-black-light text-white rounded-lg p-3 shadow-lg">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-xs text-gray-400">
                  {adminTyping 
                    ? 'Admin está digitando...' 
                    : clientTyping && professionalTyping
                      ? 'Cliente e Profissional estão digitando...'
                      : clientTyping
                        ? `${chat?.clientName || 'Cliente'} está digitando...`
                        : professionalTyping
                          ? `${chat?.professionalName || 'Profissional'} está digitando...`
                          : 'Alguém está digitando...'}
                </span>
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
        <div className="bg-neutral-black-light/95 border-t border-[var(--primary-orange)]/30 p-4">
          <div className="flex items-center gap-3 bg-neutral-black/50 rounded-lg p-3">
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
                <File className="h-8 w-8 text-[var(--primary-orange)]" />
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
      <div className="bg-neutral-black-light/95 border-t border-[var(--primary-orange)]/30 p-4 sticky bottom-0 z-10">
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
              className="p-2 text-gray-400 hover:text-[var(--primary-orange)] hover:bg-neutral-black-lighter rounded-lg transition-colors"
              title="Enviar imagem"
            >
              <Image className="h-5 w-5" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-gray-400 hover:text-[var(--primary-orange)] hover:bg-neutral-black-lighter rounded-lg transition-colors"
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
              className="w-full px-4 py-3 bg-neutral-black border border-[var(--primary-orange)]/30 rounded-xl text-white placeholder-gray-400 focus:border-[var(--primary-orange)] focus:outline-none"
            />
          </div>

          <button
            onClick={handleSendMessage}
            disabled={(!newMessage.trim() && !selectedImage && !selectedFile) || sending || uploading}
            className="p-3 bg-[var(--primary-orange)] hover:bg-orange-600 disabled:bg-gray-600 text-white rounded-xl transition-colors"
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

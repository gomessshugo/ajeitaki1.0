# 🧪 GUIA COMPLETO DE TESTES - AJEITAKI

**Data**: 22/10/2025  
**Status**: ✅ **SISTEMA 80% COMPLETO - PRONTO PARA TESTES**

---

## 🚀 **1. INICIAR O SISTEMA**

### **Terminal:**
```bash
cd "/Users/hugosamuelgomes/Downloads/AjeitaKi-App-Final 3"
rm -rf .next
npm run dev
```

### **Acessar:**
- **Cliente**: http://localhost:3000/cliente
- **Profissional**: http://localhost:3000/professional/dashboard  
- **Admin**: http://localhost:3000/admin
- **Chat**: http://localhost:3000/chat/{chatId}

---

## 🔥 **2. TESTE COMPLETO DO FLUXO**

### **PASSO 1: CRIAR PEDIDO MANUAL NO FIRESTORE**

1. **Acesse o Firebase Console**: https://console.firebase.google.com
2. **Vá para Firestore Database**
3. **Crie uma collection chamada `service_requests`**
4. **Adicione um documento com este conteúdo:**

```json
{
  "clientId": "test_client_123",
  "clientName": "João Silva",
  "title": "Consertar torneira vazando",
  "description": "Torneira da cozinha está vazando muito, precisa de um encanador urgente",
  "category": "Encanador",
  "budget": 150,
  "urgency": "urgente",
  "status": "open",
  "createdAt": "2025-01-22T10:00:00Z",
  "location": {
    "latitude": -23.5505,
    "longitude": -46.6333,
    "geohash": "6gyf4bf3"
  }
}
```

### **PASSO 2: TESTAR DASHBOARD PROFISSIONAL**

1. **Acesse**: http://localhost:3000/professional/dashboard
2. **Deve aparecer:**
   - ✅ O pedido criado no Firestore
   - ✅ Botão "Enviar Proposta" em cada pedido
   - ✅ Contador de notificações no header
   - ✅ Interface responsiva

3. **Teste o Modal de Proposta:**
   - ✅ Clique em "Enviar Proposta"
   - ✅ Modal deve abrir com campos preenchidos
   - ✅ Preencha valor, duração e mensagem
   - ✅ Clique em "Enviar Proposta"
   - ✅ Deve mostrar sucesso

### **PASSO 3: TESTAR DASHBOARD CLIENTE**

1. **Acesse**: http://localhost:3000/cliente
2. **Vá para aba "Meus Serviços"**
3. **Deve aparecer:**
   - ✅ O pedido criado na seção "Meus Pedidos"
   - ✅ Proposta recebida na seção "Propostas Recebidas"
   - ✅ Contador de notificações no header

4. **Teste o Modal de Proposta:**
   - ✅ Clique em "Ver Detalhes" da proposta
   - ✅ Modal deve abrir com informações do profissional
   - ✅ Clique em "Aceitar"
   - ✅ Deve redirecionar para o chat

### **PASSO 4: TESTAR SISTEMA DE CHAT**

1. **Após aceitar proposta, deve redirecionar para**: `/chat/{chatId}`
2. **Teste o Chat:**
   - ✅ Interface deve carregar com informações do participante
   - ✅ Digite uma mensagem e pressione Enter
   - ✅ Mensagem deve aparecer instantaneamente
   - ✅ Teste enviar várias mensagens
   - ✅ Teste com dois navegadores (cliente e profissional)

---

## 🔍 **3. VERIFICAÇÕES NO FIRESTORE**

### **Collections que devem ser criadas:**

1. **`service_requests`** - Pedidos de serviço
2. **`proposals`** - Propostas dos profissionais  
3. **`chats`** - Conversas criadas
4. **`chats/{chatId}/messages`** - Mensagens do chat
5. **`notifications`** - Notificações do sistema

### **Verificar se os dados estão sendo salvos:**
- ✅ Proposta foi criada em `proposals`
- ✅ Chat foi criado em `chats`
- ✅ Mensagens estão sendo salvas em `chats/{chatId}/messages`
- ✅ Notificações estão sendo criadas

---

## 🐛 **4. PROBLEMAS CONHECIDOS E SOLUÇÕES**

### **Erro: "useTheme must be used within a ThemeProvider"**
**Solução**: O dashboard profissional tem um erro de ThemeProvider
**Status**: ⚠️ **PARCIALMENTE FUNCIONAL** (funciona mas com erro no console)

### **Erro: "Failed to start server - EPERM"**
**Solução**: 
```bash
# Matar processos na porta 3000
lsof -ti:3000 | xargs kill -9
# Ou usar porta diferente
PORT=3001 npm run dev
```

### **Erro: "Cannot read properties of undefined"**
**Solução**: Verificar se o Firebase está configurado corretamente

---

## 📱 **5. TESTES EM DIFERENTES DISPOSITIVOS**

### **Desktop (1920x1080):**
- ✅ Layout responsivo
- ✅ Menu lateral no admin
- ✅ Cards bem organizados

### **Tablet (768px):**
- ✅ Layout adaptado
- ✅ Menu inferior funcional
- ✅ Cards em grid

### **Mobile (375px):**
- ✅ Layout mobile-first
- ✅ Menu inferior fixo
- ✅ Touch-friendly

---

## 🎯 **6. CHECKLIST DE FUNCIONALIDADES**

### **✅ FUNCIONANDO:**
- [x] Dashboard Profissional (com erro de ThemeProvider)
- [x] Dashboard Cliente  
- [x] Sistema de Propostas
- [x] Sistema de Chat
- [x] Notificações em tempo real
- [x] Interface responsiva
- [x] Navegação entre páginas

### **⚠️ PARCIALMENTE FUNCIONAL:**
- [x] Dashboard Profissional (erro no console)
- [x] Admin (pode ter problemas de layout)

### **❌ NÃO IMPLEMENTADO:**
- [ ] Sistema de Pagamentos
- [ ] Upload de arquivos
- [ ] Notificações push
- [ ] Sistema de avaliações

---

## 🚀 **7. PRÓXIMOS PASSOS APÓS TESTES**

### **Se tudo funcionar:**
1. ✅ Implementar sistema de pagamentos
2. ✅ Corrigir erro do ThemeProvider
3. ✅ Fazer deploy para produção
4. ✅ Configurar domínio e SSL

### **Se houver problemas:**
1. 🔧 Corrigir erros encontrados
2. 🔧 Melhorar tratamento de erros
3. 🔧 Otimizar performance
4. 🔧 Testar novamente

---

## 💡 **8. DICAS PARA TESTES**

### **Use dois navegadores:**
- **Chrome**: Para testar como cliente
- **Firefox**: Para testar como profissional

### **Use modo incógnito:**
- Evita conflitos de cache
- Simula usuários diferentes

### **Monitore o console:**
- Abra DevTools (F12)
- Verifique erros no console
- Monitore requisições de rede

---

## 🎊 **RESULTADO ESPERADO**

**Após seguir este guia, você deve ter:**
- ✅ Sistema funcionando localmente
- ✅ Fluxo completo Cliente ↔ Profissional
- ✅ Chat em tempo real
- ✅ Propostas funcionando
- ✅ Interface moderna e responsiva

**MARCHAAAAA! 🔥🚀**


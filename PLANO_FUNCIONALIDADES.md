# 🎯 PLANO DE IMPLEMENTAÇÃO - FUNCIONALIDADES

## ⚠️ REGRA DE OURO: **NÃO MEXER NO LAYOUT! APENAS FUNCIONALIDADES!**

---

## 🔧 **1. SISTEMA DE PEDIDOS E PROPOSTAS** (Prioridade Alta)

### **Cliente → Profissional**
- [ ] Cliente cria pedido de serviço
- [ ] Pedido fica visível para profissionais da categoria
- [ ] Profissional vê pedido no dashboard
- [ ] Profissional pode aceitar diretamente ou enviar proposta
- [ ] Cliente recebe notificação de nova proposta
- [ ] Cliente pode aceitar/recusar proposta
- [ ] Status do pedido atualiza em tempo real

### **Arquivos a modificar:**
```
src/services/serviceRequests.ts       (criar/atualizar)
src/services/proposals.ts              (criar/atualizar)
src/app/cliente/page.tsx               (adicionar lógica)
src/app/professional/dashboard/page.tsx (adicionar lógica)
src/app/pedidos/page.tsx               (adicionar lógica)
src/app/pedidos/novo/page.tsx          (adicionar lógica)
```

---

## 💬 **2. SISTEMA DE CHAT COMPLETO** (Prioridade Alta)

### **Cliente ↔ Profissional**
- [ ] Chat em tempo real entre cliente e profissional
- [ ] Mensagens com timestamp
- [ ] Status de leitura (lido/não lido)
- [ ] Notificações de novas mensagens
- [ ] Histórico de conversas

### **Admin pode intermediar**
- [ ] Admin vê todos os chats
- [ ] Admin pode entrar em qualquer conversa
- [ ] Admin pode enviar mensagens
- [ ] Sistema de "Admin entrou na conversa"
- [ ] Histórico de intervenções do admin

### **Arquivos a modificar:**
```
src/services/chat.ts                   (criar/atualizar)
src/app/chat/[chatId]/page.tsx        (adicionar lógica)
src/app/chats/page.tsx                (adicionar lógica)
src/app/professional/chat/page.tsx    (adicionar lógica)
src/app/admin/support/page.tsx        (adicionar funcionalidade de chat)
```

---

## 🔔 **3. SISTEMA DE NOTIFICAÇÕES** (Prioridade Alta)

### **Admin → Todos**
- [ ] Admin pode enviar notificações globais
- [ ] Admin pode enviar notificações para clientes
- [ ] Admin pode enviar notificações para profissionais
- [ ] Admin pode enviar notificações individuais

### **Sistema Automático**
- [ ] Notificação: Novo pedido (profissional)
- [ ] Notificação: Nova proposta (cliente)
- [ ] Notificação: Proposta aceita (profissional)
- [ ] Notificação: Nova mensagem (ambos)
- [ ] Notificação: Pagamento recebido (profissional)
- [ ] Notificação: Pagamento processado (cliente)

### **Arquivos a modificar:**
```
src/services/notifications.ts          (criar/atualizar)
src/context/NotificationContext.tsx    (adicionar lógica)
src/components/NotificationPanel.tsx   (adicionar lógica)
src/app/admin/notifications/page.tsx   (adicionar funcionalidade)
```

---

## 💰 **4. SISTEMA DE PAGAMENTOS E CARTEIRA** (Prioridade Média)

### **Cliente**
- [ ] Adicionar fundos à carteira
- [ ] Visualizar saldo
- [ ] Pagar por serviços
- [ ] Ver histórico de transações

### **Profissional**
- [ ] Receber pagamentos
- [ ] Visualizar saldo
- [ ] Solicitar saque
- [ ] Ver histórico de transações

### **Admin**
- [ ] Ver todas as transações
- [ ] Aprovar/recusar saques
- [ ] Ver estatísticas financeiras
- [ ] Configurar taxa da plataforma

### **Arquivos a modificar:**
```
src/services/wallet.ts                 (atualizar)
src/services/payments.ts               (criar)
src/app/carteira/page.tsx              (adicionar lógica)
src/app/professional/carteira/page.tsx (adicionar lógica)
src/app/admin/finances/page.tsx        (adicionar lógica)
src/app/api/payments/process/route.ts  (atualizar)
```

---

## 👨‍💼 **5. PAINEL ADMIN - CONTROLE TOTAL** (Prioridade Média)

### **Funcionalidades**
- [ ] Ver todos os usuários
- [ ] Banir/desbanir usuários
- [ ] Ver todos os profissionais
- [ ] Aprovar/reprovar profissionais
- [ ] Ver todos os pedidos
- [ ] Cancelar/resolver pedidos
- [ ] Ver todas as transações
- [ ] Gerar relatórios
- [ ] Enviar notificações em massa

### **Arquivos a modificar:**
```
src/app/admin/users/page.tsx           (adicionar lógica)
src/app/admin/professionals/page.tsx   (adicionar lógica)
src/app/admin/jobs/page.tsx            (adicionar lógica)
src/app/admin/finances/page.tsx        (adicionar lógica)
src/app/admin/reports/page.tsx         (adicionar lógica)
```

---

## 🎨 **6. MENU DESKTOP** (Prioridade Baixa - Ajuste Visual)

### **Ajuste APENAS do menu no desktop**
- [ ] Menu rodapé: perfeito no mobile (não mexer)
- [ ] Menu rodapé desktop: ajustar para ficar mais discreto/elegante
- [ ] **SEM MUDAR LAYOUT GERAL!** Apenas o tamanho/estilo do menu

### **Arquivos a modificar:**
```
src/components/BottomNav.tsx           (adicionar @media query)
src/components/ProfessionalBottomNav.tsx (adicionar @media query)
src/app/admin/layout.tsx               (adicionar @media query para menu)
src/app/globals.css                    (adicionar regras específicas)
```

---

## 📊 **ORDEM DE IMPLEMENTAÇÃO**

### **FASE 1: Base (Semana 1)**
1. Sistema de Pedidos e Propostas
2. Sistema de Chat Básico
3. Sistema de Notificações Básico

### **FASE 2: Avançado (Semana 2)**
4. Sistema de Pagamentos
5. Painel Admin Completo
6. Chat com Admin

### **FASE 3: Refinamento (Semana 3)**
7. Notificações Avançadas
8. Relatórios e Analytics
9. Ajuste do Menu Desktop

---

## 🔥 **FIRESTORE - ESTRUTURA DE DADOS**

### **Collections Principais**

#### **serviceRequests**
```javascript
{
  id: string,
  clientId: string,
  clientName: string,
  category: string,
  title: string,
  description: string,
  location: { lat, lng, address },
  budget: number,
  status: 'open' | 'in_negotiation' | 'accepted' | 'in_progress' | 'completed' | 'cancelled',
  createdAt: timestamp,
  updatedAt: timestamp,
  acceptedProposalId?: string,
  acceptedProfessionalId?: string
}
```

#### **proposals**
```javascript
{
  id: string,
  serviceRequestId: string,
  professionalId: string,
  professionalName: string,
  price: number,
  estimatedTime: string,
  message: string,
  status: 'pending' | 'accepted' | 'rejected',
  createdAt: timestamp,
  updatedAt: timestamp
}
```

#### **chats**
```javascript
{
  id: string,
  participants: [clientId, professionalId],
  serviceRequestId: string,
  lastMessage: string,
  lastMessageAt: timestamp,
  unreadCount: { [userId]: number },
  adminJoined: boolean,
  adminId?: string,
  createdAt: timestamp
}
```

#### **messages**
```javascript
{
  id: string,
  chatId: string,
  senderId: string,
  senderName: string,
  senderType: 'client' | 'professional' | 'admin',
  text: string,
  read: boolean,
  createdAt: timestamp
}
```

#### **notifications**
```javascript
{
  id: string,
  userId: string,
  type: 'new_proposal' | 'proposal_accepted' | 'new_message' | 'payment_received' | 'admin_message',
  title: string,
  message: string,
  read: boolean,
  link?: string,
  createdAt: timestamp
}
```

#### **transactions**
```javascript
{
  id: string,
  type: 'deposit' | 'payment' | 'withdrawal' | 'platform_fee',
  userId: string,
  amount: number,
  status: 'pending' | 'completed' | 'failed',
  serviceRequestId?: string,
  description: string,
  createdAt: timestamp
}
```

---

## 🚀 **IMPLEMENTAÇÃO GRADUAL**

### **Como vamos fazer:**

1. **Não mexer no layout existente**
2. **Adicionar apenas lógica nos arquivos existentes**
3. **Criar novos services quando necessário**
4. **Testar cada funcionalidade isoladamente**
5. **Deploy incremental (não precisa estar 100% para deployar)**

---

## 💡 **PRÓXIMO PASSO**

Você me diz:
1. **Qual funcionalidade começar primeiro?** (Recomendo: Sistema de Pedidos)
2. **Posso começar?** (Vou fazer com MUITO cuidado)

---

## ⚠️ **COMPROMISSO**

- ✅ NÃO vou mexer nas cores
- ✅ NÃO vou mexer no design system
- ✅ NÃO vou mudar componentes visuais
- ✅ NÃO vou alterar o layout
- ✅ APENAS vou adicionar funcionalidades
- ✅ APENAS vou ajustar o menu no desktop (quando chegar nessa fase)

---

**ESPERANDO SUA APROVAÇÃO PARA COMEÇAR!** 🚀



# 💳 INTEGRAÇÃO MERCADOPAGO - GUIA COMPLETO

**Data**: 10/11/2025  
**Status**: 📋 **AGUARDANDO CHAVES**

---

## 🔑 **CHAVES NECESSÁRIAS**

Para integrar o MercadoPago, você precisa fornecer as seguintes chaves:

### **1. Access Token (Obrigatório)**
- **Nome da variável**: `MERCADOPAGO_ACCESS_TOKEN`
- **Onde usar**: Backend (API routes) - para criar pagamentos
- **Formato**: `APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx`
- **Exemplo**: `APP_USR-1234567890123456-123456-abcdef1234567890abcdef1234567890-123456789`

### **2. Public Key (Opcional - para frontend)**
- **Nome da variável**: `NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY`
- **Onde usar**: Frontend (se usar MercadoPago Checkout Pro)
- **Formato**: `APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx`
- **Exemplo**: `APP_USR-1234567890123456-123456-abcdef1234567890abcdef1234567890-123456789`

### **3. Webhook Secret (Opcional - para validar webhooks)**
- **Nome da variável**: `MERCADOPAGO_WEBHOOK_SECRET`
- **Onde usar**: Backend - para validar webhooks recebidos
- **Formato**: String aleatória que você define
- **Exemplo**: `webhook_secret_abc123xyz`

---

## 📋 **COMO OBTER AS CHAVES**

### **Passo 1: Criar Conta no MercadoPago**
1. Acesse: https://www.mercadopago.com.br/developers
2. Faça login ou crie uma conta
3. Vá para "Suas integrações"

### **Passo 2: Criar Aplicação**
1. Clique em "Criar aplicação"
2. Preencha:
   - **Nome**: AjeitaKi
   - **Descrição**: Plataforma de serviços domésticos
   - **Plataforma**: Web
   - **URL de retorno**: `https://seu-dominio.com/api/payments/mercadopago/callback`
   - **URL de webhook**: `https://seu-dominio.com/api/payments/webhook?gateway=mercadopago`

### **Passo 3: Obter Credenciais**
1. Após criar a aplicação, você verá:
   - **Access Token** (Teste e Produção)
   - **Public Key** (Teste e Produção)
2. **IMPORTANTE**: Use as credenciais de **TESTE** primeiro para desenvolvimento

### **Passo 4: Configurar Webhook**
1. Vá em "Webhooks" na aplicação
2. Configure a URL: `https://seu-dominio.com/api/payments/webhook?gateway=mercadopago`
3. Selecione os eventos:
   - `payment`
   - `payment.updated`
   - `merchant_order`
4. Defina um **Webhook Secret** (uma string aleatória)

---

## 🔧 **CONFIGURAÇÃO NO PROJETO**

### **1. Adicionar ao `.env.local`**

```env
# MercadoPago - Credenciais de TESTE (desenvolvimento)
MERCADOPAGO_ACCESS_TOKEN=APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx
MERCADOPAGO_WEBHOOK_SECRET=webhook_secret_abc123xyz

# MercadoPago - Ambiente (test ou production)
MERCADOPAGO_ENV=test
```

### **2. Para Produção**

Quando for para produção, substitua por:
```env
# MercadoPago - Credenciais de PRODUÇÃO
MERCADOPAGO_ACCESS_TOKEN=APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx
MERCADOPAGO_WEBHOOK_SECRET=webhook_secret_production_xyz789
MERCADOPAGO_ENV=production
```

---

## 📝 **FORMATO PARA ENVIAR AS CHAVES**

Envie as chaves no seguinte formato:

```
MERCADOPAGO_ACCESS_TOKEN=APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=APP_USR-xxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxx
MERCADOPAGO_WEBHOOK_SECRET=webhook_secret_abc123xyz
MERCADOPAGO_ENV=test
```

**⚠️ IMPORTANTE**: 
- Use credenciais de **TESTE** primeiro
- Não compartilhe as chaves publicamente
- Mantenha as chaves seguras

---

## 🎯 **O QUE SERÁ IMPLEMENTADO**

Após receber as chaves, implementarei:

1. ✅ **Criação de pagamento PIX**
   - Gerar QR Code real
   - Link de pagamento

2. ✅ **Criação de pagamento com Cartão**
   - Checkout Pro do MercadoPago
   - Processamento seguro

3. ✅ **Webhook para confirmação**
   - Receber confirmações automáticas
   - Atualizar status do pagamento
   - Adicionar fundos automaticamente

4. ✅ **Verificação de status**
   - Polling para verificar pagamento
   - Atualização em tempo real

---

## 🔒 **SEGURANÇA**

- ✅ Access Token apenas no backend (não exposto no frontend)
- ✅ Validação de webhook com secret
- ✅ Verificação de assinatura do MercadoPago
- ✅ Tratamento de erros robusto

---

## 📚 **DOCUMENTAÇÃO**

- **MercadoPago Developers**: https://www.mercadopago.com.br/developers/pt/docs
- **API de Pagamentos**: https://www.mercadopago.com.br/developers/pt/reference/payments/_payments/post
- **Webhooks**: https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks

---

**Aguardando as chaves para implementação! 🚀**


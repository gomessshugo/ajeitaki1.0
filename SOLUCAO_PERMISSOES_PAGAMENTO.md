# ✅ SOLUÇÃO - Erro de Permissões no Pagamento

## 🔍 **PROBLEMA IDENTIFICADO**

O erro "Missing or insufficient permissions" ocorria porque:
1. A API route tentava criar o payment intent no Firestore **sem autenticação do usuário**
2. As regras do Firestore exigem que o usuário esteja autenticado para criar payment intents
3. A query de transações usava `orderBy('date')` que requer índice composto

## ✅ **CORREÇÕES APLICADAS**

### **1. Query de Transações**
- ✅ Alterado de `orderBy('date', 'desc')` para `orderBy('createdAt', 'desc')`
- ✅ Evita necessidade de índice composto

### **2. Fluxo de Criação de Payment Intent**
- ✅ **Cliente cria payment intent no Firestore PRIMEIRO** (com autenticação)
- ✅ Cliente chama API route com `paymentIntentId`
- ✅ API route cria pagamento no MercadoPago e retorna dados
- ✅ Cliente atualiza payment intent com dados do MercadoPago

### **3. Envio de Token de Autenticação**
- ✅ Cliente envia token de autenticação no header `Authorization: Bearer <token>`
- ✅ API route recebe e valida token (preparado para validação completa)

## 📋 **FLUXO ATUALIZADO**

```
1. Cliente clica em "Adicionar Fundos"
2. Cliente cria payment intent no Firestore (status: 'pending')
3. Cliente chama API route com paymentIntentId
4. API route cria pagamento no MercadoPago
5. API route retorna dados do MercadoPago
6. Cliente atualiza payment intent com dados do MercadoPago
7. Se PIX: Mostra QR Code
8. Se Cartão: Redireciona para URL de pagamento
```

## 🔄 **PRÓXIMOS PASSOS**

1. **Testar criação de pagamento PIX**
2. **Testar criação de pagamento Cartão**
3. **Verificar se QR Code aparece corretamente**
4. **Verificar se transações aparecem na carteira**

---

**As correções foram aplicadas! Teste novamente criando um pagamento.**


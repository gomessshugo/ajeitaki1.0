# 🔍 DEBUG - Erro ao Criar Pagamento

## ❌ **ERRO ATUAL**

```
POST http://localhost:3001/api/payments/create-intent 500 (Internal Server Error)
Erro ao criar pagamento
```

## 🔍 **POSSÍVEIS CAUSAS**

### **1. Access Token não carregado**
- O servidor precisa ser **reiniciado** após adicionar as credenciais ao `.env.local`
- Verificar se o Access Token está no arquivo `.env.local`

### **2. Credenciais inválidas**
- Verificar se o Access Token está correto
- Verificar se as credenciais são de TESTE (não produção)

### **3. Erro na API do MercadoPago**
- Verificar logs do servidor para ver o erro específico
- Pode ser problema de permissões ou formato de dados

## ✅ **SOLUÇÃO**

### **Passo 1: Verificar .env.local**

```bash
cat .env.local | grep MERCADOPAGO
```

Deve mostrar:
```
MERCADOPAGO_ACCESS_TOKEN=APP_USR-22709975474602-111015-...
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=APP_USR-34ec8d96-69c5-4b64-...
```

### **Passo 2: Reiniciar o Servidor**

```bash
# Parar o servidor (Ctrl+C)
# Reiniciar
npm run dev
```

### **Passo 3: Verificar Logs do Servidor**

Ao tentar criar um pagamento, verifique os logs no terminal do servidor. Você deve ver:

```
🔥 Criando pagamento MercadoPago: { method: 'pix', amount: 100, ... }
🔍 Verificando Access Token: { hasToken: true, tokenLength: 100, ... }
📡 Enviando requisição para MercadoPago PIX: { ... }
```

Se aparecer `hasToken: false`, o Access Token não está sendo carregado.

### **Passo 4: Verificar Erro Específico**

Os logs agora mostram:
- ✅ Se o Access Token está presente
- ✅ O erro específico do MercadoPago
- ✅ Mensagens de erro mais detalhadas

## 🐛 **PRÓXIMOS PASSOS**

1. **Reiniciar o servidor** (obrigatório)
2. **Tentar criar pagamento novamente**
3. **Verificar logs do servidor** para ver o erro específico
4. **Compartilhar os logs** se o erro persistir

---

**Após reiniciar o servidor, os logs mostrarão exatamente qual é o problema!**


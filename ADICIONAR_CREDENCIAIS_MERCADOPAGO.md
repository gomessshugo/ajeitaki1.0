# 🔑 ADICIONAR CREDENCIAIS MERCADOPAGO

**Data**: 10/11/2025  
**Status**: ⚠️ **AÇÃO NECESSÁRIA**

---

## 📋 **INSTRUÇÕES**

Você precisa adicionar as credenciais do MercadoPago ao arquivo `.env.local`.

### **1. Localizar o arquivo `.env.local`**

O arquivo está na raiz do projeto:
```
/Users/hugosamuelgomes/Downloads/AjeitaKi-App-Final 3/.env.local
```

### **2. Adicionar as seguintes linhas ao final do arquivo:**

```env
# MercadoPago - Credenciais de TESTE
MERCADOPAGO_ACCESS_TOKEN=APP_USR-22709975474602-111015-a72fad5d1de82718b86ef2d3069c9d01-291755482
NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY=APP_USR-34ec8d96-69c5-4b64-acc3-14aa5f20e681
MERCADOPAGO_CLIENT_ID=22709975474602
MERCADOPAGO_CLIENT_SECRET=wwcY1iGCICNgnJiieZ5AmSgdhN6lQkOF
MERCADOPAGO_WEBHOOK_SECRET=ajeitaki_webhook_secret_2025_abc123xyz
MERCADOPAGO_ENV=test
```

### **3. Salvar o arquivo**

### **4. Reiniciar o servidor**

Após adicionar as credenciais, **reinicie o servidor** para carregar as novas variáveis:

```bash
# Parar o servidor (Ctrl+C)
# Reiniciar
npm run dev
```

---

## ✅ **VERIFICAÇÃO**

Após reiniciar, você deve ver nos logs:
- ✅ `MERCADOPAGO_ACCESS_TOKEN` configurado
- ✅ Integração MercadoPago ativa

---

## 🧪 **TESTAR**

1. Ir para `/carteira`
2. Clicar em "Adicionar"
3. Escolher valor (ex: R$ 100)
4. Selecionar "PIX"
5. Clicar em "Adicionar"
6. Ver QR Code real aparecer
7. Escanear com app do banco
8. Aguardar confirmação automática

---

## 📝 **CREDENCIAIS FORNECIDAS**

- **Access Token**: `APP_USR-22709975474602-111015-a72fad5d1de82718b86ef2d3069c9d01-291755482`
- **Public Key**: `APP_USR-34ec8d96-69c5-4b64-acc3-14aa5f20e681`
- **Client ID**: `22709975474602`
- **Client Secret**: `wwcY1iGCICNgnJiieZ5AmSgdhN6lQkOF`
- **Webhook Secret**: `ajeitaki_webhook_secret_2025_abc123xyz` (gerado automaticamente)

---

**Após adicionar as credenciais e reiniciar, a integração estará 100% funcional! 🚀**


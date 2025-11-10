# 🔥 Criar Arquivo .env.local

## ⚠️ IMPORTANTE

O arquivo `.env.local` **NÃO EXISTE** no seu projeto! Por isso o Firebase não funciona no mobile.

## ✅ Solução

### 1. Criar o arquivo `.env.local` na raiz do projeto

Crie um arquivo chamado `.env.local` na raiz do projeto (mesmo nível do `package.json`) com o seguinte conteúdo:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=sua_api_key_aqui
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ajeki-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ajeki-app
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ajeki-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=719000395762
NEXT_PUBLIC_FIREBASE_APP_ID=seu_app_id_aqui
```

### 2. Obter os Valores do Firebase Console

1. Acesse: https://console.firebase.google.com/
2. Selecione o projeto `ajeki-app`
3. Vá em **Configurações do Projeto** (ícone de engrenagem)
4. Role até **Seus apps** → Selecione o app web
5. Copie os valores:
   - **apiKey**: Chave da API
   - **appId**: ID do app
   - Os outros valores já estão acima

### 3. Rebuild Após Criar o Arquivo

```bash
# Rebuild com as variáveis
npm run build:mobile

# Sincronizar
npm run cap:sync

# Abrir no Xcode
npm run cap:ios
```

---

## 📝 Exemplo de .env.local

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ajeki-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ajeki-app
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ajeki-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=719000395762
NEXT_PUBLIC_FIREBASE_APP_ID=1:719000395762:web:XXXXXXXXXXXXXXXX
```

---

## ✅ Verificar se Funcionou

Após criar o arquivo e rebuildar, no Console do Xcode você deve ver:

```
🔥 Firebase Config Check: {
  apiKey: '✅ Configurado',
  authDomain: 'ajeki-app.firebaseapp.com',
  ...
}
```

**Se ainda aparecer "❌ Ausente":**
- Verifique se o arquivo `.env.local` está na raiz do projeto
- Verifique se tem todas as variáveis
- Rebuild: `npm run build:mobile && npm run cap:sync`

---

## 🎯 Próximos Passos

1. ✅ Criar arquivo `.env.local` com as variáveis do Firebase
2. ✅ Rebuild: `npm run build:mobile && npm run cap:sync`
3. ✅ Testar login no simulador

**Depois disso, o login deve funcionar!** 🚀


# 🔥 Como Obter as Chaves do Firebase que Funcionam

## ⚠️ PROBLEMA

O arquivo `.env.local` está com `apiKey` e `appId` vazios, por isso o login não funciona.

## ✅ SOLUÇÃO: Obter do Navegador (Onde Funciona)

### Passo 1: Abrir o App no Navegador

1. Abra o app no navegador: `http://localhost:3000`
2. Faça login (se necessário)

### Passo 2: Abrir o Console do Navegador

1. Pressione `F12` ou `Cmd + Option + I` (Mac)
2. Vá para a aba **Console**

### Passo 3: Executar este Código

Cole este código no console e pressione Enter:

```javascript
// Verificar configuração do Firebase
const firebaseConfig = window.__NEXT_DATA__?.env || {};
console.log('Firebase Config:', {
  apiKey: firebaseConfig.NEXT_PUBLIC_FIREBASE_API_KEY || 'NÃO ENCONTRADO',
  appId: firebaseConfig.NEXT_PUBLIC_FIREBASE_APP_ID || 'NÃO ENCONTRADO',
  authDomain: firebaseConfig.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'NÃO ENCONTRADO',
  projectId: firebaseConfig.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'NÃO ENCONTRADO'
});
```

### Passo 4: Copiar os Valores

Copie os valores que aparecerem no console.

### Passo 5: Editar .env.local

Abra o arquivo `.env.local` e cole os valores:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=COLE_AQUI_O_VALOR_DO_CONSOLE
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ajeki-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ajeki-app
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ajeki-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=719000395762
NEXT_PUBLIC_FIREBASE_APP_ID=COLE_AQUI_O_VALOR_DO_CONSOLE
```

### Passo 6: Rebuild

```bash
npm run build:mobile
npm run cap:sync
npm run cap:ios
```

---

## 🔄 ALTERNATIVA: Obter do Firebase Console

Se não conseguir pelo navegador:

1. Acesse: https://console.firebase.google.com/
2. Selecione o projeto **ajeki-app**
3. Clique no **ícone de engrenagem** (⚙️) → **Configurações do projeto**
4. Role até **Seus apps** → Clique no app web
5. Copie os valores de `apiKey` e `appId`

---

**Depois de preencher o .env.local, o login deve funcionar novamente!** 🚀


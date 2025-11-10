# 🔥 Como Obter as Variáveis do Firebase

## 📍 Passo a Passo

### 1. Acessar Firebase Console

1. Vá para: https://console.firebase.google.com/
2. Faça login com sua conta Google
3. Selecione o projeto **ajeki-app**

### 2. Obter as Variáveis

1. Clique no **ícone de engrenagem** (⚙️) no canto superior esquerdo
2. Selecione **Configurações do projeto**
3. Role até a seção **Seus apps**
4. Se houver um app web, clique nele
5. Se não houver, clique em **Adicionar app** → **Web** (ícone `</>`)

### 3. Copiar os Valores

No código de configuração do Firebase, você verá algo assim:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "ajeki-app.firebaseapp.com",
  projectId: "ajeki-app",
  storageBucket: "ajeki-app.appspot.com",
  messagingSenderId: "719000395762",
  appId: "1:719000395762:web:XXXXXXXXXXXXXXXX"
};
```

### 4. Adicionar ao .env.local

Abra o arquivo `.env.local` (que acabei de criar) e preencha:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ajeki-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ajeki-app
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ajeki-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=719000395762
NEXT_PUBLIC_FIREBASE_APP_ID=1:719000395762:web:XXXXXXXXXXXXXXXX
```

**Substitua:**
- `AIzaSy...` pelo valor real da `apiKey`
- `1:719000395762:web:...` pelo valor real do `appId`

### 5. Rebuild

```bash
npm run build:mobile
npm run cap:sync
npm run cap:ios
```

---

## ✅ Verificar se Funcionou

No Console do Xcode, você deve ver:

```
🔥 Firebase Config Check: {
  apiKey: '✅ Configurado',
  authDomain: 'ajeki-app.firebaseapp.com',
  ...
}
```

**Agora o login deve funcionar!** 🚀


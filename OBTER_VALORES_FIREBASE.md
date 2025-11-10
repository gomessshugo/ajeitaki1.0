# 🔥 Como Obter os Valores Reais do Firebase

## ⚠️ PROBLEMA

O arquivo `.env.local` está com `apiKey` e `appId` vazios, por isso o login não funciona mais.

## ✅ SOLUÇÃO RÁPIDA

### Opção 1: Obter do Console do Navegador (MAIS RÁPIDO)

1. Abra o app no navegador (onde funciona)
2. Abra o Console do navegador (F12 → Console)
3. Digite:
   ```javascript
   console.log(window.__NEXT_DATA__.env || 'Não encontrado');
   ```
4. Ou digite:
   ```javascript
   // Verificar se Firebase está inicializado
   import { initializeApp } from 'firebase/app';
   // Depois verifique no console
   ```

### Opção 2: Obter do Firebase Console

1. Acesse: https://console.firebase.google.com/
2. Selecione o projeto **ajeki-app**
3. Clique no **ícone de engrenagem** (⚙️) → **Configurações do projeto**
4. Role até **Seus apps** → Clique no app web
5. Copie os valores:
   - **apiKey**: Começa com `AIzaSy...`
   - **appId**: Formato `1:719000395762:web:...`

### Opção 3: Verificar no Código Fonte

Se você já tinha essas chaves antes, elas podem estar em:
- Arquivo `.env` (não `.env.local`)
- Variáveis de ambiente do sistema
- Configuração do Vercel (se estiver deployado)

---

## 📝 EDITAR .env.local

Abra o arquivo `.env.local` e preencha:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=COLE_AQUI_O_VALOR_REAL
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ajeki-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ajeki-app
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ajeki-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=719000395762
NEXT_PUBLIC_FIREBASE_APP_ID=COLE_AQUI_O_VALOR_REAL
```

**Substitua:**
- `COLE_AQUI_O_VALOR_REAL` pelo valor real da `apiKey` (começa com `AIzaSy...`)
- `COLE_AQUI_O_VALOR_REAL` pelo valor real do `appId` (formato `1:719000395762:web:...`)

---

## 🔄 REBUILD APÓS PREENCHER

```bash
npm run build:mobile
npm run cap:sync
npm run cap:ios
```

---

## ✅ VERIFICAR

No Console do Xcode, você deve ver:

```
🔥 Firebase Config Check: {
  apiKey: '✅ Configurado',
  authDomain: 'ajeki-app.firebaseapp.com',
  ...
}
```

**Agora o login deve funcionar!** 🚀


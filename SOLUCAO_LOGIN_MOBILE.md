# 🔧 Solução: Login Não Funciona no Simulador iOS

## 🔍 Problema

O login funciona no navegador, mas não funciona no simulador do iPhone. Isso geralmente acontece porque:

1. **Variáveis de ambiente não estão sendo carregadas** no build estático
2. **Firebase não está inicializado corretamente** no ambiente mobile
3. **Erros silenciosos** que não aparecem na tela

---

## ✅ Solução Passo a Passo

### 1. Verificar Variáveis de Ambiente

Primeiro, verifique se o arquivo `.env.local` existe e tem as variáveis do Firebase:

```bash
cat .env.local | grep FIREBASE
```

**Deve mostrar:**
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

**Se não existir ou estiver incompleto:**
1. Crie o arquivo `.env.local` na raiz do projeto
2. Adicione todas as variáveis do Firebase (obtenha no Firebase Console)

---

### 2. Rebuild com Variáveis de Ambiente

**IMPORTANTE:** As variáveis de ambiente precisam estar disponíveis durante o build!

```bash
# Limpar build anterior
npm run clean

# Rebuild com variáveis de ambiente
npm run build:mobile

# Sincronizar com Capacitor
npm run cap:sync
```

---

### 3. Verificar Logs no Console do Xcode

No Xcode:
1. Abra o **Console** (View → Debug Area → Activate Console ou `Shift + Cmd + C`)
2. Procure por:
   - `🔥 Firebase Config Check:` - Deve mostrar todas as variáveis como "✅ Configurado"
   - `🔐 Tentando fazer login com:` - Quando você tentar fazer login
   - `❌ Erro no login:` - Se houver erro

**Se aparecer "❌ Ausente" nas variáveis:**
- As variáveis não foram carregadas no build
- Verifique se o `.env.local` existe e tem todas as variáveis
- Rebuild: `npm run build:mobile && npm run cap:sync`

---

### 4. Verificar Erros Específicos

No console do Xcode, procure por erros como:

**"auth/network-request-failed"**
- Problema: Firebase não consegue se conectar
- Solução: Verificar `allowNavigation` no `capacitor.config.ts`

**"Firebase: Error (auth/invalid-api-key)"**
- Problema: API Key inválida ou ausente
- Solução: Verificar se `NEXT_PUBLIC_FIREBASE_API_KEY` está correto no `.env.local`

**"Firebase: Error (auth/unauthorized-domain)"**
- Problema: Domínio não autorizado no Firebase
- Solução: Adicionar domínio no Firebase Console → Authentication → Settings → Authorized domains

---

### 5. Adicionar Domínio no Firebase (IMPORTANTE!)

No Firebase Console:
1. Vá em **Authentication → Settings → Authorized domains**
2. Adicione:
   - `localhost` (já deve estar)
   - `capacitor://localhost` (para Capacitor)
   - `ionic://localhost` (para Capacitor)
   - Seu domínio de produção (se tiver)

---

## 🔧 Comandos para Debug

### Verificar se as variáveis estão no build:
```bash
# Verificar se as variáveis foram substituídas no build
grep -r "NEXT_PUBLIC_FIREBASE" out/_next/static/chunks/ | head -5
```

Se aparecer `NEXT_PUBLIC_FIREBASE_API_KEY` (literalmente), as variáveis **NÃO** foram substituídas.

### Rebuild completo:
```bash
# Limpar tudo
npm run clean
rm -rf ios/App/App/public

# Rebuild
npm run build:mobile
npm run cap:sync

# Abrir no Xcode
npm run cap:ios
```

---

## 📝 Checklist

- [ ] Arquivo `.env.local` existe na raiz do projeto
- [ ] Todas as variáveis `NEXT_PUBLIC_FIREBASE_*` estão no `.env.local`
- [ ] Build foi feito: `npm run build:mobile`
- [ ] Sincronizado: `npm run cap:sync`
- [ ] Console do Xcode aberto para ver logs
- [ ] Domínios autorizados no Firebase Console
- [ ] `allowNavigation` no `capacitor.config.ts` inclui Firebase

---

## 🆘 Se Ainda Não Funcionar

1. **Verifique os logs do console do Xcode:**
   - Copie a mensagem de erro completa
   - Procure por "Firebase Config Check" e veja quais variáveis estão ausentes

2. **Teste no navegador primeiro:**
   ```bash
   npm run preview:mobile
   ```
   Abra `http://localhost:3000/auth/login` e tente fazer login.
   Se funcionar no navegador mas não no simulador, é problema de configuração do Capacitor.

3. **Verifique se o Firebase está acessível:**
   - No simulador, abra o Safari
   - Tente acessar: `https://firebase.googleapis.com`
   - Se não carregar, há problema de rede/CORS

---

## 🎯 Próximos Passos

1. Execute: `npm run build:mobile && npm run cap:sync`
2. Abra o Xcode: `npm run cap:ios`
3. Abra o Console do Xcode
4. Tente fazer login
5. Veja os logs e me envie o que aparece (especialmente erros em vermelho)

**Os logs vão mostrar exatamente qual é o problema!** 🔍


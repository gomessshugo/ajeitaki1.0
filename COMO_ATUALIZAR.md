# 🚀 Como Atualizar o Projeto (GitHub + Vercel)

## 📋 **Resumo Rápido**

Sempre que você fizer mudanças no código com ajuda do Cursor:

```bash
npm run deploy
```

✅ Pronto! Seu código será enviado para GitHub e Vercel fará deploy automático!

---

## 🔄 **Fluxo Completo**

```
1. Você edita código no Cursor (com minha ajuda)
2. Roda: npm run deploy
3. GitHub recebe as mudanças
4. Vercel detecta automaticamente
5. Vercel faz build e publica
6. Site atualizado em ~3 minutos
```

---

## 💻 **Comandos Disponíveis**

### **Opção 1: Deploy Rápido (Recomendado)**
```bash
npm run deploy
```
- Adiciona todas as mudanças
- Cria commit automático com data/hora
- Envia para GitHub
- Vercel faz deploy automático

### **Opção 2: Deploy com Mensagem Personalizada**
```bash
npm run deploy:msg
```
- Adiciona todas as mudanças
- Abre editor para você escrever a mensagem do commit
- Envia para GitHub
- Vercel faz deploy automático

### **Opção 3: Deploy Manual (Avançado)**
```bash
git add .
git commit -m "Sua mensagem aqui"
git push origin main
```

---

## 🎯 **Exemplo Prático**

**Cenário:** Você me pediu para mudar a cor do botão

1. **Eu faço a mudança no código** ✅
2. **Você roda:**
   ```bash
   npm run deploy
   ```
3. **Resultado:**
   ```
   ✓ Mudanças adicionadas
   ✓ Commit criado: "Update: 2025-01-21 18:30"
   ✓ Enviado para GitHub
   ✓ Vercel começou o build
   ```
4. **Aguarde 2-5 minutos** ⏱️
5. **Site atualizado!** 🎉

---

## 🔗 **Links Importantes**

- **GitHub:** https://github.com/gomessshugo/ajeitaki1.0
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Seu Site:** (será gerado após primeiro deploy na Vercel)

---

## ⚙️ **Primeira Vez - Conectar Vercel ao GitHub**

### **1. Criar conta na Vercel**
1. Acesse: https://vercel.com
2. Clique em "Sign Up"
3. Escolha "Continue with GitHub"
4. Autorize a Vercel

### **2. Importar o Projeto**
1. No Dashboard, clique em "Add New"
2. Escolha "Project"
3. Selecione: `gomessshugo/ajeitaki1.0`
4. Clique em "Import"

### **3. Configurar Variáveis de Ambiente**
**IMPORTANTE!** Adicione estas variáveis:

```
NEXT_PUBLIC_FIREBASE_API_KEY=sua_chave_aqui
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ajeki-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ajeki-app
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ajeki-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=719000395762
NEXT_PUBLIC_FIREBASE_APP_ID=sua_app_id_aqui
```

### **4. Deploy!**
- Clique em "Deploy"
- Aguarde ~3 minutos
- Pronto! Seu site está no ar! 🎉

---

## 🔄 **A partir da segunda vez**

**Depois que conectar uma vez, é AUTOMÁTICO:**

1. Você faz mudanças no código
2. Roda: `npm run deploy`
3. Vercel detecta e publica automaticamente
4. Você recebe notificação (email/dashboard)

**Não precisa fazer NADA na Vercel!** Tudo automático! ✨

---

## 📧 **Notificações**

A Vercel pode te notificar:
- ✅ Deploy com sucesso
- ❌ Erro no deploy
- 📊 Performance do site

Configure em: Vercel Dashboard → Settings → Notifications

---

## 🆘 **Problemas Comuns**

### **"Erro ao fazer push"**
```bash
# Puxar mudanças primeiro
git pull origin main

# Depois fazer push
npm run deploy
```

### **"Deploy falhou na Vercel"**
- Verifique o log no Dashboard da Vercel
- Geralmente é variável de ambiente faltando
- Ou erro de build (me chame que resolvo!)

### **"Site não atualizou"**
- Limpe o cache do navegador (Ctrl+Shift+R)
- Ou acesse em modo anônimo
- Ou aguarde mais 1-2 minutos

---

## 💡 **Dicas Pro**

### **Ver o que vai ser enviado:**
```bash
git status
```

### **Ver histórico de mudanças:**
```bash
git log --oneline
```

### **Voltar para versão anterior:**
```bash
git revert HEAD
npm run deploy
```

### **Ver branches:**
```bash
git branch
```

---

## 🎓 **Para Aprender Mais**

- **Git Básico:** https://git-scm.com/book/pt-br/v2
- **Vercel Docs:** https://vercel.com/docs
- **Next.js Deploy:** https://nextjs.org/docs/deployment

---

## 🤖 **Workflow Recomendado**

```bash
# 1. Desenvolvimento
npm run dev

# 2. Testar mudanças localmente
# (navegar no localhost:3000)

# 3. Tudo funcionando? Deploy!
npm run deploy

# 4. Aguardar ~3 minutos

# 5. Conferir no site publicado
```

---

## 📊 **Resumo dos Scripts**

| Comando | O que faz |
|---------|-----------|
| `npm run dev` | Inicia servidor local |
| `npm run build` | Testa se o build funciona |
| `npm run deploy` | Deploy automático |
| `npm run deploy:msg` | Deploy com mensagem custom |
| `git status` | Ver o que mudou |
| `git log` | Ver histórico |

---

## ✅ **Checklist para Deploy**

Antes de fazer deploy, verifique:

- [ ] Código testado localmente (`npm run dev`)
- [ ] Sem erros no console
- [ ] Todas as páginas funcionando
- [ ] Firebase configurado (se usar)
- [ ] Variáveis de ambiente na Vercel

Tudo OK? **Deploy!** 🚀

```bash
npm run deploy
```

---

**Dúvidas?** Me chame que eu te ajudo! 😊



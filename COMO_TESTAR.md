# 📱 Como Visualizar e Testar o App AjeitaKi

Este guia explica como visualizar e testar o app antes de publicar nas lojas.

## 🎯 3 Formas de Visualizar o App

### 1️⃣ **No Navegador (PWA) - Mais Rápido** ⚡

A forma mais rápida de testar é como PWA (Progressive Web App) no navegador:

```bash
# 1. Fazer build para mobile
npm run build:mobile

# 2. Servir os arquivos estáticos
npx serve out

# Ou usar o servidor do Next.js
npm run start
```

**Como visualizar:**
1. Abra `http://localhost:3000` (ou a porta que aparecer)
2. No Chrome/Edge: Menu → "Instalar app" ou ícone de instalação na barra de endereço
3. O app será instalado como PWA e funcionará como app nativo

**Vantagens:**
- ✅ Mais rápido de testar
- ✅ Não precisa de Xcode/Android Studio
- ✅ Funciona em qualquer computador
- ✅ Testa todas as funcionalidades web

---

### 2️⃣ **No Simulador/Emulador** 📱

#### **iOS (macOS apenas):**

```bash
# 1. Adicionar plataforma iOS (primeira vez)
npx cap add ios

# 2. Build e sincronizar
npm run mobile:build

# 3. Abrir no Xcode
npm run cap:ios
```

**No Xcode:**
1. Aguarde o projeto carregar
2. Selecione um simulador no topo (iPhone 15, iPhone 14, etc.)
3. Clique no botão ▶️ (Run) ou pressione `Cmd + R`
4. O simulador abrirá e o app será instalado automaticamente

**Simuladores disponíveis:**
- iPhone 15 Pro
- iPhone 14
- iPhone SE
- iPad
- etc.

#### **Android:**

```bash
# 1. Adicionar plataforma Android (primeira vez)
npx cap add android

# 2. Build e sincronizar
npm run mobile:build

# 3. Abrir no Android Studio
npm run cap:android
```

**No Android Studio:**
1. Aguarde o Gradle sync finalizar
2. Crie um emulador se não tiver:
   - Tools → Device Manager → Create Device
   - Escolha um dispositivo (Pixel 5, Galaxy S21, etc.)
   - Escolha uma imagem do sistema (Android 13, 14, etc.)
3. Selecione o emulador no topo
4. Clique no botão ▶️ (Run) ou pressione `Shift + F10`
5. O emulador abrirá e o app será instalado

**Emuladores disponíveis:**
- Pixel 5, 6, 7
- Galaxy S21, S22
- Nexus 5X
- etc.

---

### 3️⃣ **No Dispositivo Físico** 📲

#### **iOS (iPhone/iPad):**

**Requisitos:**
- Mac com Xcode
- iPhone/iPad conectado via USB
- Conta Apple Developer (gratuita funciona para testes)

**Passos:**
1. Conecte o iPhone/iPad ao Mac via USB
2. No iPhone: Confie no computador quando aparecer
3. No Xcode:
   ```bash
   npm run cap:ios
   ```
4. Selecione seu dispositivo no topo (em vez do simulador)
5. Clique em ▶️ (Run)
6. No iPhone: Vá em Configurações → Geral → Gerenciamento de Dispositivos → Confie no desenvolvedor

**Primeira vez:**
- Xcode pode pedir para configurar "Signing"
- Selecione seu Team (conta Apple)
- Xcode criará um certificado automaticamente

#### **Android:**

**Requisitos:**
- Android Studio
- Android com modo desenvolvedor ativado

**Ativar Modo Desenvolvedor:**
1. Vá em Configurações → Sobre o telefone
2. Toque 7 vezes em "Número da versão"
3. Volte e vá em Configurações → Opções do desenvolvedor
4. Ative "Depuração USB"

**Passos:**
1. Conecte o Android ao computador via USB
2. No Android: Autorize a depuração USB quando aparecer
3. No Android Studio:
   ```bash
   npm run cap:android
   ```
4. Selecione seu dispositivo no topo
5. Clique em ▶️ (Run)

---

## 🚀 Passo a Passo Rápido (Primeira Vez)

### Para iOS:

```bash
# 1. Instalar dependências (se ainda não fez)
npm install

# 2. Build para mobile
npm run build:mobile

# 3. Adicionar plataforma iOS
npx cap add ios

# 4. Sincronizar
npm run cap:sync

# 5. Abrir no Xcode
npx cap open ios

# 6. No Xcode: Selecionar simulador e clicar Run (▶️)
```

### Para Android:

```bash
# 1. Instalar dependências (se ainda não fez)
npm install

# 2. Build para mobile
npm run build:mobile

# 3. Adicionar plataforma Android
npx cap add android

# 4. Sincronizar
npm run cap:sync

# 5. Abrir no Android Studio
npx cap open android

# 6. No Android Studio: Criar emulador (se necessário) e clicar Run (▶️)
```

---

## 🔄 Atualizar o App Após Mudanças

Sempre que fizer mudanças no código:

```bash
# 1. Build novamente
npm run build:mobile

# 2. Sincronizar com Capacitor
npm run cap:sync

# 3. No Xcode/Android Studio: Clicar Run novamente (▶️)
```

**Dica:** Você pode deixar o Xcode/Android Studio aberto e apenas rodar `npm run cap:sync` após mudanças.

---

## 🧪 Testar Funcionalidades

### ✅ O que testar:

1. **Autenticação:**
   - Login de cliente
   - Login de profissional
   - Login de admin

2. **Cliente:**
   - Dashboard
   - Solicitar serviço
   - Ver pedidos
   - Chat
   - Carteira
   - Perfil

3. **Profissional:**
   - Dashboard
   - Ver trabalhos disponíveis
   - Enviar propostas
   - Chat
   - Carteira
   - Perfil

4. **Admin:**
   - Dashboard
   - Analytics
   - Gerenciar usuários
   - Gerenciar trabalhos
   - Suporte

5. **Recursos Mobile:**
   - Câmera (tirar fotos)
   - Localização (GPS)
   - Notificações push
   - Teclado (ajuste automático)

---

## 🐛 Problemas Comuns

### "Capacitor not found"
```bash
npm install @capacitor/core @capacitor/cli
```

### "Platform not found"
```bash
npx cap add ios
npx cap add android
npm run cap:sync
```

### App não atualiza após mudanças
```bash
npm run build:mobile
npm run cap:sync
# Depois clique Run novamente no Xcode/Android Studio
```

### Erro de certificado iOS
- No Xcode: Vá em Signing & Capabilities
- Selecione seu Team
- Xcode criará o certificado automaticamente

### Android não aparece na lista
- Verifique se o modo desenvolvedor está ativado
- Verifique se a depuração USB está ativada
- Tente desconectar e reconectar o cabo USB

---

## 📝 Notas Importantes

1. **Primeira vez:** Pode demorar alguns minutos para baixar dependências
2. **iOS:** Requer macOS e Xcode (apenas para desenvolvimento)
3. **Android:** Funciona em Windows, macOS e Linux
4. **Build:** Sempre faça `npm run build:mobile` antes de `cap:sync`
5. **Hot Reload:** Não funciona nativamente, precisa fazer build e sync novamente

---

## 🎉 Pronto!

Agora você pode visualizar e testar o app em:
- ✅ Navegador (PWA)
- ✅ Simulador iOS
- ✅ Emulador Android
- ✅ Dispositivo físico

Qualquer dúvida, consulte o `MOBILE_SETUP.md` para mais detalhes!


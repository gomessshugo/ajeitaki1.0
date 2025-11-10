# 📱 Passo a Passo - Build iOS (Resolvido!)

## ✅ Solução Rápida: Use o Simulador!

**Você tem simuladores disponíveis!** Use eles para testar sem precisar de provisioning.

### Passo 1: Abrir no Xcode
```bash
npm run cap:ios
```

### Passo 2: Selecionar Simulador
No Xcode, no **topo da tela**, onde mostra o dispositivo:
1. **Clique** no dispositivo atual
2. **Selecione**: **iPhone 17 Pro Simulator** (ou qualquer outro)
3. **NÃO** selecione seu iPhone físico ainda

### Passo 3: Configurar Signing (IMPORTANTE!)
1. No Xcode, clique no projeto **"App"** (ícone azul no topo esquerdo)
2. Selecione o target **"App"**
3. Vá na aba **"Signing & Capabilities"**
4. Marque **"Automatically manage signing"** ✅
5. Em **Team**, selecione:
   - Se aparecer sua conta → Selecione
   - Se não aparecer → Clique em **"Add Account..."**
   - Faça login com sua conta Apple (pode ser conta pessoal gratuita)

### Passo 4: Build e Run
1. **Product → Clean Build Folder** (ou `Shift + Cmd + K`)
2. **Product → Run** (ou `Cmd + R`)
3. O simulador abrirá automaticamente! 🎉

---

## 📲 Se Quiser Usar o iPhone Físico

Você tem um iPhone conectado: **"iPhone de Hugo (4)"**

### Passo 1: Configurar Conta Apple no Xcode
1. **Xcode → Preferences** (ou `Cmd + ,`)
2. Aba **Accounts**
3. Clique no **+** (canto inferior esquerdo)
4. Selecione **Apple ID**
5. Faça login com sua conta Apple

### Passo 2: Configurar Signing
1. No Xcode: Projeto **App** → Target **App** → **Signing & Capabilities**
2. Marque **"Automatically manage signing"** ✅
3. Selecione seu **Team** (sua conta Apple)
4. O Xcode criará o provisioning automaticamente

### Passo 3: Selecionar seu iPhone
1. No topo do Xcode, clique no dispositivo
2. Selecione **"iPhone de Hugo (4)"**
3. Se aparecer erro de confiança:
   - No iPhone: **Configurações → Geral → Gerenciamento de Dispositivos**
   - Toque no perfil do desenvolvedor
   - Toque em **"Confiar"**

### Passo 4: Build e Run
1. **Product → Clean Build Folder**
2. **Product → Run**
3. O app será instalado no seu iPhone! 📱

---

## 🎯 Resumo dos Passos

### Para Simulador (Recomendado para começar):
1. ✅ `npm run cap:ios`
2. ✅ Selecionar **iPhone 17 Pro Simulator** no topo
3. ✅ Configurar **Team** em Signing & Capabilities
4. ✅ **Run** (▶️)

### Para iPhone Físico:
1. ✅ Adicionar conta Apple no Xcode (Preferences → Accounts)
2. ✅ Configurar **Team** em Signing & Capabilities
3. ✅ Selecionar **"iPhone de Hugo (4)"** no topo
4. ✅ **Confiar no desenvolvedor** no iPhone
5. ✅ **Run** (▶️)

---

## ⚠️ Erro: "0 Provisioned Devices"

Isso significa que você precisa:
1. **Adicionar sua conta Apple** no Xcode (Preferences → Accounts)
2. **Selecionar o Team** em Signing & Capabilities
3. **Usar o Simulador** (não precisa de provisioning!)

**Solução mais rápida: USE O SIMULADOR!** 🚀

---

## 🔍 Verificar se Está Funcionando

Após configurar o Team:
- No Xcode, vá em **Signing & Capabilities**
- Deve aparecer: **"Provisioning Profile: Xcode Managed Profile"**
- Deve aparecer: **"Signing Certificate: Apple Development"**

Se aparecer isso, está tudo certo! ✅

---

## 🎉 Pronto!

Agora você pode:
- ✅ Testar no **Simulador** (mais rápido)
- ✅ Testar no **iPhone físico** (mais realista)

**Comece pelo simulador para testar rapidamente!** 📱


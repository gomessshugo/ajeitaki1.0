# 🔧 Solução Rápida - Build Failed iOS

## ⚡ Solução Rápida (Mais Comum)

O erro mais comum é **"Signing requires a development team"**. Siga estes passos:

### 1. Abrir o Projeto no Xcode
```bash
npm run cap:ios
```

### 2. Configurar Signing (IMPORTANTE!)

No Xcode:
1. **Clique no projeto "App"** no navegador à esquerda (ícone azul no topo)
2. **Selecione o target "App"** (abaixo do projeto)
3. **Vá na aba "Signing & Capabilities"**
4. **Marque "Automatically manage signing"** ✅
5. **Selecione seu Team:**
   - Se aparecer sua conta Apple → Selecione
   - Se não aparecer → Clique em "Add Account..."
   - Faça login com sua conta Apple (pode ser conta pessoal gratuita)

### 3. Limpar e Buildar Novamente
No Xcode:
1. **Product → Clean Build Folder** (ou `Shift + Cmd + K`)
2. **Selecione um simulador** no topo (iPhone 15, iPhone 14, etc.)
3. **Product → Run** (ou `Cmd + R`)

---

## 🔍 Outros Erros Comuns

### Erro: "No such module 'Capacitor'"

**Solução:**
```bash
cd ios/App
pod install
cd ../..
npm run cap:sync
```

Depois, no Xcode: **Product → Clean Build Folder** e tente novamente.

---

### Erro: "Command PhaseScriptExecution failed"

**Solução:**
```bash
# Limpar tudo
cd ios/App
rm -rf build
rm -rf Pods
rm Podfile.lock
pod install
cd ../..

# Rebuild
npm run build:mobile
npm run cap:sync
```

---

### Erro: "Bundle identifier is already in use"

**Solução:**
No Xcode:
1. Projeto → Target "App" → General
2. Mude o **Bundle Identifier** para algo único:
   - `com.ajeitaki.app` → `com.ajeitaki.app.dev`
   - Ou: `com.seunome.ajeitaki.app`

---

## ✅ Checklist Antes de Buildar

Execute estes comandos na ordem:

```bash
# 1. Build mobile
npm run build:mobile

# 2. Sincronizar
npm run cap:sync

# 3. Verificar pods (se necessário)
cd ios/App
pod install
cd ../..

# 4. Abrir no Xcode
npm run cap:ios
```

**No Xcode:**
- [ ] Team selecionado (Signing & Capabilities)
- [ ] Simulador selecionado (iPhone 15, etc.)
- [ ] Product → Clean Build Folder
- [ ] Product → Run

---

## 🆘 Se Ainda Não Funcionar

### Opção 1: Recriar Plataforma iOS
```bash
rm -rf ios
npx cap add ios
npm run build:mobile
npm run cap:sync
npm run cap:ios
```

### Opção 2: Verificar Versões
```bash
node --version    # Deve ser 18+
npm --version     # Deve ser 9+
xcodebuild -version  # Deve ser 14+
```

### Opção 3: Limpar Cache do Xcode
```bash
rm -rf ~/Library/Developer/Xcode/DerivedData
rm -rf ~/Library/Caches/com.apple.dt.Xcode
```

Depois, abra o Xcode novamente e tente buildar.

---

## 📝 Informações do Erro

Se ainda não funcionar, me envie:
1. **Mensagem de erro completa** do Xcode
2. **Screenshot** do erro (se possível)
3. **Versão do Xcode**: `xcodebuild -version`
4. **Versão do macOS**: `sw_vers`

---

## 🎯 Resumo dos Passos

1. ✅ `npm run build:mobile`
2. ✅ `npm run cap:sync`
3. ✅ `npm run cap:ios`
4. ✅ No Xcode: Configurar Team (Signing & Capabilities)
5. ✅ No Xcode: Clean Build Folder
6. ✅ No Xcode: Run

**99% dos erros são resolvidos configurando o Team no Signing!** 🎯


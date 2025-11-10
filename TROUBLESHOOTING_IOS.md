# 🔧 Troubleshooting - Build iOS

## Erros Comuns e Soluções

### 1. **Erro: "Signing for 'App' requires a development team"**

**Solução:**
1. Abra o projeto no Xcode: `npm run cap:ios`
2. No Xcode, selecione o projeto "App" no navegador à esquerda
3. Selecione o target "App"
4. Vá na aba "Signing & Capabilities"
5. Marque "Automatically manage signing"
6. Selecione seu Team (sua conta Apple)
7. Se não aparecer, clique em "Add Account..." e faça login

**Se não tiver conta Apple Developer:**
- Use sua conta Apple pessoal (gratuita)
- Funciona para testes em simulador e dispositivo físico
- Limite: 3 apps por vez

---

### 2. **Erro: "No such module 'Capacitor'"**

**Solução:**
```bash
cd ios/App
pod install
cd ../..
npm run cap:sync
```

---

### 3. **Erro: "Build failed" - Problemas de Permissões**

**Solução:**
Adicione as permissões no `Info.plist`. Já foram adicionadas automaticamente, mas verifique:

1. Abra `ios/App/App/Info.plist` no Xcode
2. Verifique se existem as chaves:
   - `NSCameraUsageDescription`
   - `NSPhotoLibraryUsageDescription`
   - `NSLocationWhenInUseUsageDescription`
   - `NSLocationAlwaysUsageDescription`

Se não existirem, adicione manualmente no Xcode ou edite o arquivo.

---

### 4. **Erro: "Command PhaseScriptExecution failed"**

**Solução:**
```bash
# Limpar build
cd ios/App
rm -rf build
rm -rf ~/Library/Developer/Xcode/DerivedData/App-*

# Reinstalar pods
pod deintegrate
pod install

# Sincronizar novamente
cd ../..
npm run cap:sync
```

---

### 5. **Erro: "Unable to boot simulator"**

**Solução:**
1. No Xcode: Window → Devices and Simulators
2. Selecione o simulador
3. Clique com botão direito → Delete
4. Crie um novo: + → Escolha dispositivo e versão iOS

---

### 6. **App não abre no simulador/dispositivo**

**Solução:**
1. Verifique se o build foi feito: `npm run build:mobile`
2. Sincronize: `npm run cap:sync`
3. No Xcode: Product → Clean Build Folder (Shift + Cmd + K)
4. Tente novamente: Product → Run (Cmd + R)

---

### 7. **Erro: "Bundle identifier is already in use"**

**Solução:**
1. No Xcode: Selecione o projeto → Target "App" → General
2. Mude o Bundle Identifier para algo único:
   - Exemplo: `com.ajeitaki.app` → `com.ajeitaki.app.dev`
   - Ou: `com.seunome.ajeitaki.app`

---

### 8. **Erro: "Code signing is required"**

**Solução:**
1. No Xcode: Signing & Capabilities
2. Selecione seu Team
3. Se não aparecer, adicione sua conta Apple:
   - Xcode → Preferences → Accounts
   - Clique em + → Apple ID
   - Faça login

---

## ✅ Checklist Antes de Build

- [ ] Build mobile feito: `npm run build:mobile`
- [ ] Sincronizado: `npm run cap:sync`
- [ ] Pods instalados: `cd ios/App && pod install`
- [ ] Team selecionado no Xcode (Signing & Capabilities)
- [ ] Simulador/dispositivo selecionado
- [ ] Xcode atualizado (versão 14+)

---

## 🔍 Verificar Logs de Erro

No Xcode, quando der erro:
1. Abra o painel de erros (botão vermelho no topo)
2. Clique no erro para ver detalhes
3. Verifique a aba "Report Navigator" (ícone de lista no topo)
4. Selecione o build que falhou para ver logs completos

---

## 📝 Comandos Úteis

```bash
# Limpar tudo e começar do zero
npm run clean
npm run build:mobile
npm run cap:sync

# Reinstalar pods
cd ios/App
pod deintegrate
pod install
cd ../..

# Verificar configuração
npx cap doctor

# Abrir no Xcode
npm run cap:ios
```

---

## 🆘 Se Nada Funcionar

1. **Remover e recriar plataforma iOS:**
```bash
rm -rf ios
npx cap add ios
npm run cap:sync
npm run cap:ios
```

2. **Verificar versões:**
```bash
node --version  # Deve ser 18+
npm --version   # Deve ser 9+
xcodebuild -version  # Deve ser 14+
```

3. **Limpar cache do Xcode:**
```bash
rm -rf ~/Library/Developer/Xcode/DerivedData
rm -rf ~/Library/Caches/com.apple.dt.Xcode
```

---

## 📞 Informações para Debug

Se precisar de ajuda, forneça:
- Versão do macOS
- Versão do Xcode (`xcodebuild -version`)
- Versão do Node (`node --version`)
- Mensagem de erro completa do Xcode
- Screenshot do erro (se possível)


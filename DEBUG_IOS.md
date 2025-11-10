# 🐛 Debug - App Fica Carregando no Simulador

## 🔍 Como Ver os Logs

### No Xcode:
1. Abra o **Console** do Xcode (View → Debug Area → Activate Console ou `Shift + Cmd + C`)
2. Veja os logs em tempo real
3. Procure por erros em vermelho

### No Terminal:
```bash
# Ver logs do simulador
xcrun simctl spawn booted log stream --level=debug
```

---

## ✅ Verificações Rápidas

### 1. Verificar se o Build Foi Feito
```bash
ls -la out/ | head -10
```

Se a pasta `out/` estiver vazia ou não existir, faça:
```bash
npm run build:mobile
npm run cap:sync
```

### 2. Verificar Console do Xcode

No Xcode, abra o Console e procure por:
- ✅ `🚀 Inicializando Capacitor...`
- ✅ `✅ Status Bar configurada`
- ✅ `✅ Splash screen escondido`
- ❌ Erros em vermelho

### 3. Verificar Erros Comuns

**Erro: "Failed to load resource"**
- Problema: Arquivos não foram copiados
- Solução: `npm run build:mobile && npm run cap:sync`

**Erro: "Firebase not initialized"**
- Problema: Variáveis de ambiente não estão disponíveis
- Solução: Verificar se `.env.local` existe e tem as variáveis do Firebase

**Erro: "CORS" ou "Network request failed"**
- Problema: Firebase bloqueado
- Solução: Verificar `allowNavigation` no `capacitor.config.ts`

---

## 🔧 Soluções

### Solução 1: Rebuild Completo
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

### Solução 2: Verificar Variáveis de Ambiente

O Firebase precisa das variáveis de ambiente. Verifique se existe `.env.local`:

```bash
cat .env.local | grep FIREBASE
```

Se não existir, crie com as credenciais do Firebase.

### Solução 3: Verificar Console do Simulador

No Xcode:
1. Abra o Console (View → Debug Area → Activate Console)
2. Veja os logs em tempo real
3. Procure por erros específicos

### Solução 4: Testar no Navegador Primeiro

Antes de testar no simulador, teste no navegador:
```bash
npm run preview:mobile
```

Abra `http://localhost:3000` e veja se funciona.

---

## 📝 Checklist de Debug

- [ ] Build mobile foi feito: `npm run build:mobile`
- [ ] Sincronizado: `npm run cap:sync`
- [ ] Console do Xcode aberto (para ver logs)
- [ ] Variáveis de ambiente configuradas (`.env.local`)
- [ ] Firebase configurado corretamente
- [ ] Sem erros no console do Xcode

---

## 🆘 Se Ainda Não Funcionar

1. **Verifique os logs do Xcode:**
   - Abra o Console
   - Procure por erros em vermelho
   - Copie a mensagem de erro completa

2. **Teste no navegador:**
   ```bash
   npm run preview:mobile
   ```
   Se funcionar no navegador mas não no simulador, é problema de configuração do Capacitor.

3. **Recriar plataforma iOS:**
   ```bash
   rm -rf ios
   npx cap add ios
   npm run build:mobile
   npm run cap:sync
   npm run cap:ios
   ```

---

## 📸 O Que Procurar nos Logs

### Logs Normais (Tudo OK):
```
🚀 Inicializando Capacitor...
✅ Status Bar configurada (iOS)
✅ Splash screen escondido
Firebase Config: { apiKey: 'Configurado', ... }
```

### Logs de Erro (Problema):
```
❌ Erro ao inicializar Capacitor: ...
Failed to load resource: ...
Network request failed: ...
```

**Me envie os logs do console do Xcode para eu ajudar melhor!** 🔍


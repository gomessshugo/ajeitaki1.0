# 🔧 Solução: "0 Provisioned Devices"

Este erro aparece quando o Xcode não consegue provisionar dispositivos para desenvolvimento.

## ⚡ Solução Rápida

### Opção 1: Usar Simulador (Mais Fácil) ✅

**Não precisa de dispositivos provisionados!**

1. No Xcode, **selecione um Simulador** no topo (não um dispositivo físico)
2. Escolha: **iPhone 15 Pro**, **iPhone 14**, etc.
3. Clique em **Run** (▶️)

O simulador funciona perfeitamente para testes e não precisa de provisioning!

---

### Opção 2: Adicionar Dispositivo Físico

Se quiser testar no iPhone/iPad físico:

#### Passo 1: Conectar o Dispositivo
1. Conecte seu iPhone/iPad ao Mac via USB
2. No iPhone: **Confie no computador** quando aparecer
3. Desbloqueie o iPhone

#### Passo 2: Configurar no Xcode

1. **Abra o Xcode** (se não estiver aberto):
   ```bash
   npm run cap:ios
   ```

2. **Adicionar sua conta Apple:**
   - Xcode → **Preferences** (ou `Cmd + ,`)
   - Aba **Accounts**
   - Clique no **+** (canto inferior esquerdo)
   - Selecione **Apple ID**
   - Faça login com sua conta Apple (pode ser conta pessoal gratuita)

3. **Configurar Signing:**
   - No Xcode, selecione o projeto **App** (ícone azul)
   - Selecione o target **App**
   - Aba **Signing & Capabilities**
   - Marque **"Automatically manage signing"** ✅
   - Selecione seu **Team** (sua conta Apple)
   - O Xcode criará automaticamente o provisioning profile

4. **Selecionar o Dispositivo:**
   - No topo do Xcode, clique no dispositivo atual
   - Seu iPhone/iPad deve aparecer na lista
   - Selecione seu dispositivo

5. **Build e Run:**
   - Clique em **Run** (▶️) ou `Cmd + R`
   - O Xcode instalará o app no seu dispositivo

#### Passo 3: Confiar no Desenvolvedor (Primeira Vez)

No iPhone/iPad:
1. Vá em **Configurações → Geral → Gerenciamento de Dispositivos**
2. Toque no perfil do desenvolvedor
3. Toque em **"Confiar em [seu nome]"**
4. Confirme

---

## 🔍 Verificar Dispositivos Conectados

### No Terminal:
```bash
# Ver dispositivos iOS conectados
xcrun xctrace list devices
```

### No Xcode:
1. **Window → Devices and Simulators** (ou `Shift + Cmd + 2`)
2. Veja a lista de dispositivos conectados

---

## ❌ Se o Dispositivo Não Aparecer

### 1. Verificar Conexão
- Desconecte e reconecte o cabo USB
- Tente outro cabo USB
- Tente outra porta USB

### 2. Verificar no iPhone
- Desbloqueie o iPhone
- Toque em **"Confiar neste computador"** quando aparecer
- Vá em **Configurações → Geral → Gerenciamento de Dispositivos** e confie

### 3. Verificar Xcode
- Xcode → Preferences → Accounts
- Verifique se sua conta está logada
- Clique em **"Download Manual Profiles"** se aparecer

### 4. Limpar e Tentar Novamente
```bash
# Limpar cache do Xcode
rm -rf ~/Library/Developer/Xcode/DerivedData

# No Xcode: Product → Clean Build Folder (Shift + Cmd + K)
```

---

## ✅ Solução Recomendada: Usar Simulador

Para testes, **use o simulador** - é mais fácil e não precisa de provisioning:

1. No Xcode, no topo, clique onde está escrito o dispositivo
2. Selecione **iPhone 15 Pro** (ou qualquer simulador)
3. Clique em **Run** (▶️)

**Vantagens do Simulador:**
- ✅ Não precisa conectar dispositivo
- ✅ Não precisa de provisioning
- ✅ Funciona imediatamente
- ✅ Testa todas as funcionalidades
- ✅ Mais rápido para desenvolvimento

**Limitações:**
- ❌ Não testa câmera real (usa simulador)
- ❌ Não testa GPS real (usa localização simulada)
- ❌ Não testa notificações push reais

---

## 📝 Resumo

**Para testar rapidamente:**
1. Use o **Simulador** (iPhone 15 Pro, etc.)
2. Não precisa de provisioning
3. Funciona imediatamente

**Para testar no dispositivo físico:**
1. Conecte o iPhone via USB
2. Configure sua conta Apple no Xcode
3. Configure Signing & Capabilities
4. Selecione seu dispositivo
5. Build e Run

---

## 🎯 Próximos Passos

1. **Agora:** Use o simulador para testar
2. **Depois:** Configure dispositivo físico se necessário
3. **Para publicar:** Precisa de conta Apple Developer ($99/ano)

**Para começar a testar AGORA, use o simulador!** 🚀


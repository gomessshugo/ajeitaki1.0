# 🔍 Como Verificar o Problema do Login no Mobile

## 📋 Checklist de Debug

### 1. Verificar Logs do Xcode

No Console do Xcode, procure por:

**✅ Se aparecer:**
```
🔥 Firebase Config Check: {
  apiKey: 'AIzaSyA5Tyy...',
  hasApiKey: true,
  apiKeyLength: 39
}
```
→ As variáveis estão configuradas corretamente!

**❌ Se aparecer:**
```
🔥 Firebase Config Check: {
  apiKey: '❌ Ausente',
  hasApiKey: false,
  apiKeyLength: 0
}
```
→ As variáveis NÃO foram substituídas no build!

---

### 2. Verificar Erro Específico

No Console do Xcode, procure por:

**Erro: `auth/api-key-not-valid`**
- Problema: API Key inválida ou não substituída
- Solução: Verificar se `.env.local` tem os valores corretos

**Erro: `auth/network-request-failed`**
- Problema: Firebase não consegue se conectar
- Solução: Verificar `allowNavigation` no `capacitor.config.ts`

**Erro: `auth/invalid-credential`**
- Problema: Email ou senha incorretos
- Solução: Verificar credenciais

---

### 3. Verificar se as Variáveis Foram Substituídas

Execute:
```bash
# Verificar se as variáveis foram substituídas no bundle
grep -r "AIzaSyA5TyyGQ5WXIlvDzECAHoqB3DPB-EGuXgY" out/_next/static/chunks/ | head -1
```

**Se aparecer o valor:**
→ ✅ Variáveis foram substituídas corretamente!

**Se não aparecer:**
→ ❌ Variáveis NÃO foram substituídas - problema no build!

---

### 4. Rebuild Completo

Se as variáveis não foram substituídas:

```bash
# Limpar tudo
npm run clean
rm -rf out/

# Rebuild
npm run build:mobile

# Sincronizar
npm run cap:sync

# Abrir no Xcode
npm run cap:ios
```

---

## 🎯 Próximos Passos

1. Abra o Console do Xcode
2. Tente fazer login
3. Copie TODOS os logs que aparecerem (especialmente erros)
4. Me envie os logs para eu identificar o problema exato

**Os logs vão mostrar exatamente qual é o problema!** 🔍


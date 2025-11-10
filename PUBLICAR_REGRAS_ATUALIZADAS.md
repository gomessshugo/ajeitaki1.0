# 🔥 PUBLICAR REGRAS DO FIRESTORE ATUALIZADAS

## ⚠️ **IMPORTANTE**

As regras do Firestore foram atualizadas para corrigir os erros de permissões. **Você PRECISA publicar essas regras no Firebase Console para que funcionem.**

## 📋 **PASSO A PASSO**

### 1. **Acesse o Firebase Console**
- Vá para: https://console.firebase.google.com/
- Selecione o projeto `ajeki-app`

### 2. **Abra o Firestore Database**
- No menu lateral, clique em **Firestore Database**
- Clique na aba **Rules** (Regras)

### 3. **Copie e Cole as Regras Atualizadas**
- Abra o arquivo `firestore.rules` neste projeto
- Copie **TODO** o conteúdo
- Cole no editor de regras do Firebase Console
- **Substitua completamente** as regras antigas

### 4. **Publique as Regras**
- Clique no botão **Publish** (Publicar)
- Aguarde a confirmação de que as regras foram publicadas

## ✅ **O QUE FOI CORRIGIDO**

### **Regras de Carteira (wallets)**
- ✅ Agora permite leitura mesmo quando o documento não existe
- ✅ Permite leitura se o `walletId` corresponder ao `userId`
- ✅ Permite criação se o `walletId` corresponder ao `userId`

### **Regras de Payment Intents**
- ✅ Permite criação se o `userId` corresponder ao usuário autenticado
- ✅ Permite leitura e atualização se o usuário for o dono

## 🔍 **VERIFICAÇÃO**

Após publicar, teste:
1. ✅ Carregar a página de carteira (não deve mais dar erro de permissões)
2. ✅ Criar um pagamento (não deve mais dar erro de permissões)

## ⚠️ **SE AINDA HOUVER ERRO**

1. Verifique se as regras foram publicadas corretamente
2. Verifique se está logado com a conta correta
3. Verifique os logs do console do navegador para mais detalhes
4. Certifique-se de que o `userId` no documento corresponde ao `auth.uid`


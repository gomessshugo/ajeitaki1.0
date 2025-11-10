# 🔥 PUBLICAR REGRAS DO FIREBASE STORAGE - URGENTE

O erro `storage/unauthorized` indica que as regras de segurança do Storage não estão publicadas ou estão incorretas.

## 🚀 Solução Rápida

### Opção 1: Publicar via Firebase Console (Recomendado)

1. **Acesse o Firebase Console**:
   - Vá para: https://console.firebase.google.com/
   - Selecione o projeto `ajeki-app`

2. **Abra o Storage**:
   - No menu lateral, clique em **Storage**
   - Clique na aba **Rules** (Regras)

3. **Cole as regras abaixo**:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Permitir upload de imagens de pedidos de serviço
    match /service-requests/{userId}/{allPaths=**} {
      // Permitir leitura para usuários autenticados
      allow read: if request.auth != null;
      // Permitir upload apenas para o próprio usuário
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Permitir upload de avatares de usuários
    match /avatars/{userId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Permitir upload de documentos de profissionais
    match /professional-documents/{userId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Permitir upload de portfólio de profissionais
    match /professional-portfolio/{userId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

4. **Clique em "Publish" (Publicar)**

### Opção 2: Publicar via Firebase CLI

Se você tiver o Firebase CLI instalado:

```bash
firebase deploy --only storage
```

## ✅ Verificar se Funcionou

Após publicar as regras:

1. Recarregue a página do app
2. Tente criar um novo pedido com imagem
3. O upload deve funcionar agora!

## 📝 Nota

As regras permitem que:
- ✅ Usuários autenticados leiam imagens de pedidos
- ✅ Usuários façam upload apenas em suas próprias pastas (`service-requests/{userId}/...`)
- ✅ Usuários façam upload de avatares e documentos

Isso garante segurança: cada usuário só pode fazer upload em sua própria pasta.


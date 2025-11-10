# Como Configurar o Firebase Storage

O Firebase Storage precisa ser habilitado no console do Firebase. O bucket padrão (`ajeki-app.appspot.com`) é criado automaticamente quando você habilita o Storage.

## Passo a Passo

### 1. Habilitar Firebase Storage

1. **Acesse o Firebase Console**:
   - Vá para: https://console.firebase.google.com/
   - Selecione o projeto `ajeki-app`

2. **Abra o Storage**:
   - No menu lateral, clique em **Storage** (Armazenamento)
   - Se você ver uma mensagem "Get started" ou "Começar", clique nela

3. **Configure o Storage**:
   - Escolha o modo de segurança:
     - **Production mode** (Modo de produção) - Mais seguro, usa regras do Firestore
     - **Test mode** (Modo de teste) - Permite leitura/escrita por 30 dias (apenas para desenvolvimento)
   
   **⚠️ IMPORTANTE**: Para desenvolvimento, você pode escolher "Test mode" temporariamente, mas depois configure as regras de segurança.

4. **Selecione a localização**:
   - Escolha a localização do bucket (ex: `us-central`, `southamerica-east1` para Brasil)
   - Clique em **Done** (Concluído)

### 2. Verificar o Nome do Bucket

Após habilitar, o bucket padrão será criado automaticamente com o nome:
- `ajeki-app.firebasestorage.app` (padrão do Firebase - formato novo)
- Ou `ajeki-app.appspot.com` (formato antigo, se o projeto foi criado antes)

Você pode verificar o nome exato:
1. No Firebase Console, vá em **Storage**
2. Clique na aba **Files** (Arquivos)
3. O nome do bucket aparecerá no topo

### 3. Configurar Regras de Segurança do Storage

1. No Firebase Console, vá em **Storage** > **Rules**
2. Cole as seguintes regras:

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
  }
}
```

3. Clique em **Publish** (Publicar)

### 4. Configurar CORS (Opcional, mas Recomendado)

Para permitir uploads do localhost durante desenvolvimento:

1. **Instale o gsutil** (se ainda não tiver):
   ```bash
   # macOS
   brew install gsutil
   ```

2. **Autentique-se**:
   ```bash
   gcloud auth login
   ```

3. **Configure o CORS**:
   ```bash
   gsutil cors set storage-cors.json gs://ajeki-app.firebasestorage.app
   ```

   O arquivo `storage-cors.json` já está criado neste projeto.

### 5. Verificar a Configuração

Após configurar, teste criando um novo pedido com imagem. O upload deve funcionar.

## Solução de Problemas

### "Bucket não existe"
- Certifique-se de que o Storage foi habilitado no Firebase Console
- O bucket é criado automaticamente quando você habilita o Storage pela primeira vez

### "Permission denied"
- Verifique se as regras de segurança do Storage foram publicadas
- Certifique-se de que o usuário está autenticado

### "CORS error"
- Configure o CORS usando o arquivo `storage-cors.json` (veja passo 4)
- Ou use o modo de teste temporariamente para desenvolvimento

## Nota Importante

O bucket padrão do Firebase (`ajeki-app.firebasestorage.app` ou `ajeki-app.appspot.com`) é criado automaticamente quando você habilita o Storage. **Você não precisa criar um bucket manualmente** - apenas habilite o Storage no console.

**⚠️ IMPORTANTE**: Verifique o nome exato do seu bucket no Firebase Console (Storage > Files). O nome pode variar dependendo de quando o projeto foi criado.


# 🔥 CONFIGURAR CORS - PASSO A PASSO SIMPLES

A configuração de CORS **NÃO aparece** no Google Cloud Console para buckets do Firebase. Use o `gsutil` via terminal.

## ⚡ Método Rápido (gsutil)

### Passo 1: Instalar Google Cloud SDK (se não tiver)

**macOS:**
```bash
brew install --cask google-cloud-sdk
```

**Ou baixe manualmente:**
- Acesse: https://cloud.google.com/sdk/docs/install
- Baixe e instale o Google Cloud SDK

### Passo 2: Autenticar

```bash
gcloud auth login
```

Isso vai abrir o navegador para você fazer login com sua conta Google.

### Passo 3: Configurar o CORS

No terminal, dentro da pasta do projeto, execute:

```bash
gsutil cors set storage-cors.json gs://ajeki-app.firebasestorage.app
```

**OU se o bucket for diferente (verifique no Firebase Console):**

```bash
# Tente primeiro com o bucket do Firebase Storage
gsutil cors set storage-cors.json gs://ajeki-app.firebasestorage.app

# Se der erro, tente com o bucket principal
gsutil cors set storage-cors.json gs://ajeki-app
```

### Passo 4: Verificar se funcionou

```bash
gsutil cors get gs://ajeki-app.firebasestorage.app
```

Você deve ver o JSON com as regras CORS.

## 📄 Arquivo storage-cors.json

O arquivo `storage-cors.json` já está criado no projeto com este conteúdo:

```json
[
  {
    "origin": ["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001"],
    "method": ["GET", "HEAD", "PUT", "POST", "DELETE"],
    "maxAgeSeconds": 3600,
    "responseHeader": ["Content-Type", "Authorization"]
  }
]
```

## 🔍 Descobrir o Nome Correto do Bucket

Se não souber qual é o bucket correto:

1. Acesse o [Firebase Console](https://console.firebase.google.com/)
2. Vá em **Storage** > **Files**
3. O nome do bucket aparece no topo da página
4. Use esse nome no comando `gsutil`

## ✅ Teste

Após configurar, teste criando um novo pedido com imagem. O upload deve funcionar sem erro de CORS.

## ❌ Erros Comuns

### "Command not found: gsutil"
- Instale o Google Cloud SDK (Passo 1)

### "Access Denied"
- Certifique-se de estar autenticado: `gcloud auth login`
- Verifique se você tem permissão no projeto

### "Bucket not found"
- Verifique o nome do bucket no Firebase Console
- Tente com `gs://ajeki-app` em vez de `gs://ajeki-app.firebasestorage.app`


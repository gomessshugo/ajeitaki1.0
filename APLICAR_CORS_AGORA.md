# 🔧 APLICAR CORS NO FIREBASE STORAGE - URGENTE

O upload de imagens está falhando por causa de CORS. Siga estes passos:

## 📋 Pré-requisitos

1. **Instalar Google Cloud SDK** (se ainda não tiver):
   ```bash
   # macOS
   brew install google-cloud-sdk
   
   # Ou baixar de: https://cloud.google.com/sdk/docs/install
   ```

2. **Autenticar no Google Cloud**:
   ```bash
   gcloud auth login
   ```

3. **Configurar o projeto**:
   ```bash
   gcloud config set project ajeki-app
   ```

## 🚀 Aplicar CORS

Execute este comando no terminal (na pasta do projeto):

```bash
gsutil cors set storage-cors.json gs://ajeki-app.appspot.com
```

**OU** se o bucket for `ajeki-app.firebasestorage.app`:

```bash
gsutil cors set storage-cors.json gs://ajeki-app.firebasestorage.app
```

## ✅ Verificar se funcionou

```bash
gsutil cors get gs://ajeki-app.appspot.com
```

Você deve ver as regras de CORS aplicadas.

## 🔄 Depois de aplicar

1. Recarregue a página
2. Tente criar um novo pedido com imagem
3. O upload deve funcionar agora!

---

**NOTA**: Se você não tiver o `gsutil` instalado, pode usar o Google Cloud Console:
1. Acesse: https://console.cloud.google.com/storage/browser
2. Selecione o bucket `ajeki-app.appspot.com` ou `ajeki-app.firebasestorage.app`
3. Vá em "Configurações" → "CORS"
4. Cole o conteúdo do arquivo `storage-cors.json`


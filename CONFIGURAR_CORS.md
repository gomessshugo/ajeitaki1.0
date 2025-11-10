# Como Configurar CORS no Firebase Storage

O erro de CORS ocorre porque o Firebase Storage não está configurado para aceitar requisições do localhost durante o desenvolvimento.

## Solução Rápida (Já Implementada)

O código já foi ajustado para **continuar criando o pedido mesmo se o upload de imagem falhar**. Você pode criar pedidos normalmente, mas as imagens não serão enviadas até configurar o CORS.

## Solução Completa (Configurar CORS)

### Opção 1: Via gsutil (Linha de Comando) - RECOMENDADO

1. **Instale o gsutil** (se ainda não tiver):
   ```bash
   # macOS
   brew install gsutil
   
   # Ou baixe do Google Cloud SDK
   ```

2. **Autentique-se**:
   ```bash
   gcloud auth login
   ```

3. **Configure o CORS** usando o arquivo `storage-cors.json`:
   ```bash
   gsutil cors set storage-cors.json gs://ajeki-app.firebasestorage.app
   ```

4. **Verifique a configuração**:
   ```bash
   gsutil cors get gs://ajeki-app.firebasestorage.app
   ```

**📄 Conteúdo do arquivo `storage-cors.json`:**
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

### Opção 2: Via Google Cloud Console (Pode não estar disponível)

**⚠️ NOTA**: A configuração de CORS pode não estar visível na interface web do Google Cloud Console para buckets do Firebase. **Use a Opção 1 (gsutil)** que é mais confiável.

Se você quiser tentar:
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/)
2. Selecione o projeto `ajeki-app`
3. Vá em **Cloud Storage** > **Buckets**
4. Clique no bucket `ajeki-app` (não o `.firebasestorage.app`, mas o bucket principal)
5. Procure por **CORS** ou **Configuration** > **CORS**
6. Se encontrar, cole o JSON abaixo

**Se não encontrar a opção CORS, use a Opção 1 (gsutil) que sempre funciona.**

## Nota Importante

Para produção, você precisará adicionar o domínio do seu site nas origens permitidas:
- Exemplo: `https://seu-dominio.com`
- Exemplo: `https://app.ajeitaki.com`

## Teste

Após configurar o CORS, teste criando um novo pedido com imagem. O upload deve funcionar sem erros.


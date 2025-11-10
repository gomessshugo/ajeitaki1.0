# Atualizar Bucket do Firebase Storage

O bucket do Firebase Storage foi atualizado para: `ajeki-app.firebasestorage.app`

## Atualizar .env.local

Se você tem um arquivo `.env.local`, atualize a variável `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`:

```env
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ajeki-app.firebasestorage.app
```

## Verificar Configuração

Após atualizar, reinicie o servidor de desenvolvimento:

```bash
# Parar o servidor (Ctrl+C)
# Depois iniciar novamente
npm run dev
```

## Teste

Agora você pode testar criando um novo pedido com imagem. O upload deve funcionar corretamente.

## Nota

O código já foi atualizado para usar o bucket correto como fallback, mas é recomendado atualizar o `.env.local` para garantir que está usando o valor correto.


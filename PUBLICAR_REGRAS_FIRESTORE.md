# Como Publicar as Regras do Firestore

As regras de segurança do Firestore foram atualizadas para permitir a criação de pedidos de serviço. **Você precisa publicar essas regras no Firebase Console para que funcionem.**

## Passo a Passo

1. **Acesse o Firebase Console**:
   - Vá para: https://console.firebase.google.com/
   - Selecione o projeto `ajeki-app`

2. **Abra o Firestore Database**:
   - No menu lateral, clique em **Firestore Database**
   - Clique na aba **Rules** (Regras)

3. **Copie e Cole as Regras**:
   - Abra o arquivo `firestore.rules` neste projeto
   - Copie todo o conteúdo
   - Cole no editor de regras do Firebase Console

4. **Publique as Regras**:
   - Clique no botão **Publish** (Publicar)
   - Aguarde a confirmação de que as regras foram publicadas

## Verificação

Após publicar, teste criando um novo pedido de serviço. O erro "Missing or insufficient permissions" não deve mais aparecer.

## Importante

- As regras são aplicadas imediatamente após a publicação
- Certifique-se de que está logado no Firebase Console com a conta correta
- Se houver erros de sintaxe, o Firebase mostrará uma mensagem de erro antes de permitir a publicação


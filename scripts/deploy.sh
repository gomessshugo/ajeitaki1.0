#!/bin/bash

# Script de deploy para produção
# Usage: ./scripts/deploy.sh [environment]

set -e

ENVIRONMENT=${1:-production}
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BUILD_DIR="dist"
BACKUP_DIR="backups"

echo "🚀 Iniciando deploy para $ENVIRONMENT - $TIMESTAMP"

# Verificar se estamos em um repositório git limpo
if [ -n "$(git status --porcelain)" ]; then
  echo "❌ Há alterações não commitadas. Commit todas as alterações antes do deploy."
  exit 1
fi

# Criar backup do build anterior
echo "📦 Criando backup..."
mkdir -p $BACKUP_DIR
if [ -d $BUILD_DIR ]; then
  tar -czf "$BACKUP_DIR/backup_$TIMESTAMP.tar.gz" $BUILD_DIR
  echo "✅ Backup criado: $BACKUP_DIR/backup_$TIMESTAMP.tar.gz"
fi

# Instalar dependências
echo "📚 Instalando dependências..."
npm ci --production=false

# Executar testes
echo "🧪 Executando testes..."
npm run test

# Executar lint
echo "🔍 Executando lint..."
npm run lint

# Build da aplicação
echo "🔨 Construindo aplicação..."
if [ "$ENVIRONMENT" = "production" ]; then
  NODE_ENV=production npm run build
else
  NODE_ENV=staging npm run build
fi

# Verificar se o build foi bem-sucedido
if [ ! -d ".next" ]; then
  echo "❌ Build falhou - diretório .next não encontrado"
  exit 1
fi

# Executar análise de bundle (opcional)
if [ "$ANALYZE" = "true" ]; then
  echo "📊 Analisando bundle..."
  ANALYZE=true npm run build
fi

# Health check do build
echo "🏥 Executando health check..."
npm run health-check

# Deploy baseado no ambiente
if [ "$ENVIRONMENT" = "production" ]; then
  echo "🌐 Fazendo deploy para produção..."
  
  # Exemplo com Vercel
  if command -v vercel &> /dev/null; then
    vercel --prod
  fi
  
  # Exemplo com Docker
  if [ -f "Dockerfile" ]; then
    docker build -t ajeitaki:$TIMESTAMP .
    docker tag ajeitaki:$TIMESTAMP ajeitaki:latest
    echo "🐳 Imagem Docker criada: ajeitaki:$TIMESTAMP"
  fi
  
elif [ "$ENVIRONMENT" = "staging" ]; then
  echo "🧪 Fazendo deploy para staging..."
  
  # Deploy para staging
  if command -v vercel &> /dev/null; then
    vercel
  fi
  
else
  echo "❌ Ambiente desconhecido: $ENVIRONMENT"
  echo "Ambientes válidos: production, staging"
  exit 1
fi

# Limpar builds antigos (manter últimos 5)
echo "🧹 Limpando backups antigos..."
cd $BACKUP_DIR
ls -t backup_*.tar.gz | tail -n +6 | xargs rm -f 2>/dev/null || true
cd ..

echo "✅ Deploy concluído com sucesso!"
echo "📋 Resumo:"
echo "   - Ambiente: $ENVIRONMENT"
echo "   - Timestamp: $TIMESTAMP"
echo "   - Build size: $(du -sh .next 2>/dev/null || echo 'N/A')"
echo "   - Backup: $BACKUP_DIR/backup_$TIMESTAMP.tar.gz"

# Notificar equipe (exemplo com webhook)
if [ -n "$SLACK_WEBHOOK" ]; then
  curl -X POST -H 'Content-type: application/json' \
    --data "{\"text\":\"🚀 Deploy realizado: $ENVIRONMENT - $TIMESTAMP\"}" \
    $SLACK_WEBHOOK
fi

echo "🎉 Deploy finalizado!"

#!/bin/bash

# Script de monitoramento e health check
# Usage: ./scripts/monitor.sh [url]

URL=${1:-http://localhost:3000}
TIMEOUT=10
MAX_RETRIES=3
ALERT_EMAIL=${ALERT_EMAIL:-"admin@ajeitaki.com"}

echo "🔍 Iniciando monitoramento de $URL"

# Função para enviar alerta
send_alert() {
  local message=$1
  local severity=$2
  
  echo "🚨 ALERTA [$severity]: $message"
  
  # Log para arquivo
  echo "$(date): [$severity] $message" >> monitoring.log
  
  # Enviar email (exemplo com sendmail)
  if command -v sendmail &> /dev/null; then
    echo "Subject: [AjeitaKi] $severity - $message" | sendmail $ALERT_EMAIL
  fi
  
  # Webhook para Slack/Discord (exemplo)
  if [ -n "$WEBHOOK_URL" ]; then
    curl -X POST -H 'Content-type: application/json' \
      --data "{\"text\":\"🚨 [$severity] $message\"}" \
      $WEBHOOK_URL 2>/dev/null
  fi
}

# Função para verificar HTTP status
check_http_status() {
  local url=$1
  local expected_status=${2:-200}
  
  local status_code=$(curl -o /dev/null -s -w "%{http_code}" --connect-timeout $TIMEOUT "$url")
  
  if [ "$status_code" = "$expected_status" ]; then
    return 0
  else
    echo "❌ Status HTTP inválido: $status_code (esperado: $expected_status)"
    return 1
  fi
}

# Função para verificar tempo de resposta
check_response_time() {
  local url=$1
  local max_time=${2:-2000} # 2 segundos em ms
  
  local response_time=$(curl -o /dev/null -s -w "%{time_total}" --connect-timeout $TIMEOUT "$url")
  local response_time_ms=$(echo "$response_time * 1000" | bc -l | cut -d. -f1)
  
  if [ "$response_time_ms" -le "$max_time" ]; then
    echo "✅ Tempo de resposta: ${response_time_ms}ms"
    return 0
  else
    echo "⚠️ Tempo de resposta lento: ${response_time_ms}ms (máximo: ${max_time}ms)"
    return 1
  fi
}

# Função para verificar conteúdo específico
check_content() {
  local url=$1
  local pattern=$2
  
  local content=$(curl -s --connect-timeout $TIMEOUT "$url")
  
  if echo "$content" | grep -q "$pattern"; then
    echo "✅ Conteúdo esperado encontrado"
    return 0
  else
    echo "❌ Conteúdo esperado não encontrado: $pattern"
    return 1
  fi
}

# Função para verificar health endpoint
check_health_endpoint() {
  local base_url=$1
  local health_url="$base_url/api/health"
  
  echo "🏥 Verificando health endpoint..."
  
  local response=$(curl -s --connect-timeout $TIMEOUT "$health_url")
  local status_code=$(curl -o /dev/null -s -w "%{http_code}" --connect-timeout $TIMEOUT "$health_url")
  
  if [ "$status_code" = "200" ]; then
    local overall_status=$(echo "$response" | jq -r '.overall' 2>/dev/null || echo "unknown")
    
    case $overall_status in
      "healthy")
        echo "✅ Sistema saudável"
        return 0
        ;;
      "degraded")
        echo "⚠️ Sistema com degradação"
        send_alert "Sistema com performance degradada" "WARNING"
        return 1
        ;;
      "unhealthy")
        echo "❌ Sistema não saudável"
        send_alert "Sistema em estado crítico" "CRITICAL"
        return 2
        ;;
      *)
        echo "❓ Status desconhecido: $overall_status"
        return 1
        ;;
    esac
  else
    echo "❌ Health endpoint inacessível (status: $status_code)"
    return 2
  fi
}

# Função para verificar SSL
check_ssl() {
  local url=$1
  
  if [[ $url == https://* ]]; then
    echo "🔒 Verificando certificado SSL..."
    
    local ssl_info=$(echo | openssl s_client -servername $(echo $url | sed 's|https://||' | cut -d'/' -f1) -connect $(echo $url | sed 's|https://||' | cut -d'/' -f1):443 2>/dev/null | openssl x509 -noout -dates 2>/dev/null)
    
    if [ $? -eq 0 ]; then
      local expiry_date=$(echo "$ssl_info" | grep "notAfter" | cut -d'=' -f2)
      local expiry_timestamp=$(date -d "$expiry_date" +%s 2>/dev/null || echo "0")
      local current_timestamp=$(date +%s)
      local days_until_expiry=$(( (expiry_timestamp - current_timestamp) / 86400 ))
      
      if [ "$days_until_expiry" -gt 30 ]; then
        echo "✅ SSL válido (expira em $days_until_expiry dias)"
        return 0
      elif [ "$days_until_expiry" -gt 7 ]; then
        echo "⚠️ SSL expira em breve ($days_until_expiry dias)"
        send_alert "Certificado SSL expira em $days_until_expiry dias" "WARNING"
        return 1
      else
        echo "❌ SSL expira muito em breve ($days_until_expiry dias)"
        send_alert "Certificado SSL expira em $days_until_expiry dias - URGENTE" "CRITICAL"
        return 2
      fi
    else
      echo "❌ Erro ao verificar SSL"
      return 1
    fi
  else
    echo "ℹ️ URL não usa HTTPS, pulando verificação SSL"
    return 0
  fi
}

# Função principal de monitoramento
monitor_site() {
  local url=$1
  local retry_count=0
  local overall_status=0
  
  echo "🔍 Monitorando: $url"
  echo "📅 $(date)"
  echo "----------------------------------------"
  
  # Loop de retry para verificações críticas
  while [ $retry_count -lt $MAX_RETRIES ]; do
    echo "🔄 Tentativa $((retry_count + 1))/$MAX_RETRIES"
    
    # Verificação básica de conectividade
    if check_http_status "$url" 200; then
      echo "✅ Site acessível"
      break
    else
      echo "❌ Site inacessível"
      retry_count=$((retry_count + 1))
      
      if [ $retry_count -lt $MAX_RETRIES ]; then
        echo "⏳ Aguardando 30 segundos antes da próxima tentativa..."
        sleep 30
      else
        echo "❌ Site inacessível após $MAX_RETRIES tentativas"
        send_alert "Site inacessível: $url" "CRITICAL"
        overall_status=2
      fi
    fi
  done
  
  # Se site está acessível, fazer verificações adicionais
  if [ $retry_count -lt $MAX_RETRIES ]; then
    # Verificar tempo de resposta
    if ! check_response_time "$url" 3000; then
      send_alert "Tempo de resposta alto em $url" "WARNING"
      overall_status=1
    fi
    
    # Verificar conteúdo básico
    if ! check_content "$url" "AjeitaKi"; then
      send_alert "Conteúdo esperado não encontrado em $url" "WARNING"
      overall_status=1
    fi
    
    # Verificar health endpoint
    health_status=0
    check_health_endpoint "$url" || health_status=$?
    if [ $health_status -gt $overall_status ]; then
      overall_status=$health_status
    fi
    
    # Verificar SSL
    ssl_status=0
    check_ssl "$url" || ssl_status=$?
    if [ $ssl_status -gt $overall_status ]; then
      overall_status=$ssl_status
    fi
  fi
  
  echo "----------------------------------------"
  case $overall_status in
    0)
      echo "✅ Monitoramento concluído - Tudo funcionando normalmente"
      ;;
    1)
      echo "⚠️ Monitoramento concluído - Alertas de atenção detectados"
      ;;
    2)
      echo "❌ Monitoramento concluído - Problemas críticos detectados"
      ;;
  esac
  
  return $overall_status
}

# Função para monitoramento contínuo
continuous_monitor() {
  local url=$1
  local interval=${2:-300} # 5 minutos por padrão
  
  echo "🔄 Iniciando monitoramento contínuo (intervalo: ${interval}s)"
  
  while true; do
    monitor_site "$url"
    echo ""
    echo "😴 Aguardando ${interval} segundos..."
    sleep $interval
  done
}

# Verificar se bc está instalado (necessário para cálculos de tempo)
if ! command -v bc &> /dev/null; then
  echo "⚠️ 'bc' não está instalado. Algumas verificações podem não funcionar corretamente."
fi

# Verificar se jq está instalado (necessário para parsing JSON)
if ! command -v jq &> /dev/null; then
  echo "⚠️ 'jq' não está instalado. Parsing de JSON pode não funcionar."
fi

# Menu principal
case ${2:-"single"} in
  "continuous")
    continuous_monitor "$URL" ${3:-300}
    ;;
  "single"|*)
    monitor_site "$URL"
    ;;
esac

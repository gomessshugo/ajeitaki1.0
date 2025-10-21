type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  id: string;
  level: LogLevel;
  message: string; 
  data?: any;
  timestamp: Date;
  userId?: string;
  sessionId: string;
  component?: string;
  action?: string;
  metadata?: Record<string, any>;
  performanceMetrics?: {
    memoryUsage?: number;
    loadTime?: number;
    renderTime?: number;
  };
}

interface ErrorReport {
  error: string | Error;
  context?: {
    componentStack?: string;
    url?: string;
    userAgent?: string;
    timestamp?: string;
  };
  timestamp: Date;
  userId?: string;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000;
  private sessionId: string;
  private currentUserId?: string;
  private isEnabled = true;
  private logLevel: LogLevel = 'debug';

  constructor() {
    this.sessionId = this.generateSessionId();
    
    // Configurar nivel de log baseado no ambiente
    if (typeof window !== 'undefined') {
      const envLogLevel = localStorage.getItem('logLevel') as LogLevel;
      if (envLogLevel) {
        this.logLevel = envLogLevel;
      }
    }

    // Capturar erros globais não tratados
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        this.error('Erro global capturado', {
          message: event.message,
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack,
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        this.error('Promise rejection não tratada', {
          reason: event.reason,
          stack: event.reason?.stack,
        });
      });
    }
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private shouldLog(level: LogLevel): boolean {
    if (!this.isEnabled) return false;
    
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    
    return messageLevelIndex >= currentLevelIndex;
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    data?: any,
    component?: string,
    action?: string
  ): LogEntry {
    return {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      level,
      message,
      data,
      timestamp: new Date(),
      userId: this.currentUserId,
      sessionId: this.sessionId,
      component,
      action,
      metadata: {
        url: typeof window !== 'undefined' ? window.location.href : '',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      },
    };
  }

  private addLog(entry: LogEntry) {
    this.logs.push(entry);
    
    // Manter apenas os últimos logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Enviar log para servidor se for erro ou warn
    if (entry.level === 'error' || entry.level === 'warn') {
      this.sendLog(entry);
    }

    // Console output baseado no nível
    this.consoleOutput(entry);
  }

  private consoleOutput(entry: LogEntry) {
    const timestamp = entry.timestamp.toISOString();
    const prefix = `[${timestamp}] [${entry.level.toUpperCase()}] [${entry.sessionId}]`;
    
    switch (entry.level) {
      case 'debug':
        console.debug(prefix, entry.message, entry.data);
        break;
      case 'info':
        console.info(prefix, entry.message, entry.data);
        break;
      case 'warn':
        console.warn(prefix, entry.message, entry.data);
        break;
      case 'error':
        console.error(prefix, entry.message, entry.data);
        break;
    }
  }

  private async sendLog(entry: LogEntry) {
    try {
      await fetch('/api/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(entry),
      });
    } catch (error) {
      // Silencioso para evitar loops infinitos
      console.error('Erro ao enviar log:', error);
    }
  }

  // Métodos públicos para logging
  debug(message: string, data?: any, component?: string, action?: string) {
    if (this.shouldLog('debug')) {
      const entry = this.createLogEntry('debug', message, data, component, action);
      this.addLog(entry);
    }
  }

  info(message: string, data?: any, component?: string, action?: string) {
    if (this.shouldLog('info')) {
      const entry = this.createLogEntry('info', message, data, component, action);
      this.addLog(entry);
    }
  }

  warn(message: string, data?: any, component?: string, action?: string) {
    if (this.shouldLog('warn')) {
      const entry = this.createLogEntry('warn', message, data, component, action);
      this.addLog(entry);
    }
  }

  error(message: string, data?: any, component?: string, action?: string) {
    if (this.shouldLog('error')) {
      const entry = this.createLogEntry('error', message, data, component, action);
      this.addLog(entry);
    }
  }

  // Configurações
  setUserId(userId: string) {
    this.currentUserId = userId;
    this.info('User ID definido', { userId });
  }

  setLogLevel(level: LogLevel) {
    this.logLevel = level;
    if (typeof window !== 'undefined') {
      localStorage.setItem('logLevel', level);
    }
    this.info('Nível de log alterado', { level });
  }

  enable() {
    this.isEnabled = true;
    this.info('Logger habilitado');
  }

  disable() {
    this.isEnabled = false;
  }

  // Obter logs
  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  getLogsByLevel(level: LogLevel): LogEntry[] {
    return this.logs.filter(log => log.level === level);
  }

  getLogsByComponent(component: string): LogEntry[] {
    return this.logs.filter(log => log.component === component);
  }

  // Limpar logs
  clearLogs() {
    this.logs = [];
    this.info('Logs limpos');
  }

  // Exportar logs
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }
}

// Hook para capturar erros em componentes funcionais
export function useErrorHandler() {
  return (error: Error, context?: Record<string, any>) => {
    logger.error('Erro capturado por useErrorHandler', {
      error: error.message,
      stack: error.stack,
      ...context,
    });

    // Enviar para serviço de monitoramento
    if (typeof window !== 'undefined') {
      fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          error: error.message,
          stack: error.stack,
          context: {
            ...context,
            url: window.location.href,
            userAgent: navigator.userAgent,
            timestamp: new Date().toISOString(),
          },
        }),
      }).catch(reportingError => {
        console.error('Erro ao reportar erro:', reportingError);
      });
    }
  };
}

// Instância global do logger
export const logger = new Logger();
export default logger;

// Re-export ErrorBoundary from components
export { ErrorBoundary } from '@/components/ErrorBoundary';

// Sistema de logs e rastreamento de erros
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  context?: Record<string, any>;
  userId?: string;
  sessionId?: string;
  stack?: string;
  url?: string;
  userAgent?: string;
}

export interface ErrorReport {
  error: Error;
  context: Record<string, any>;
  userId?: string;
  component?: string;
  action?: string;
  timestamp: Date;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000;
  private sessionId: string;

  constructor() {
    this.sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.setupGlobalErrorHandling();
  }

  private setupGlobalErrorHandling() {
    if (typeof window === 'undefined') return;

    // Capturar erros JavaScript não tratados
    window.addEventListener('error', (event) => {
      this.error('Erro JavaScript não tratado', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack,
      });
    });

    // Capturar promises rejeitadas não tratadas
    window.addEventListener('unhandledrejection', (event) => {
      this.error('Promise rejeitada não tratada', {
        reason: event.reason,
        stack: event.reason?.stack,
      });
    });

    // Capturar erros de recursos (imagens, scripts, etc.)
    window.addEventListener('error', (event) => {
      if (event.target !== window) {
        this.warn('Erro de recurso', {
          element: event.target?.tagName,
          source: (event.target as any)?.src || (event.target as any)?.href,
        });
      }
    }, true);
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    context?: Record<string, any>
  ): LogEntry {
    return {
      level,
      message,
      timestamp: new Date(),
      context,
      sessionId: this.sessionId,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    };
  }

  private addLog(entry: LogEntry) {
    this.logs.push(entry);
    
    // Manter apenas os logs mais recentes
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Enviar log crítico imediatamente
    if (entry.level === 'error' || entry.level === 'fatal') {
      this.sendLog(entry);
    }

    // Console local (apenas em desenvolvimento)
    if (process.env.NODE_ENV === 'development') {
      const consoleMethod = entry.level === 'fatal' ? 'error' : entry.level;
      console[consoleMethod as keyof Console](
        `[${entry.level.toUpperCase()}] ${entry.message}`,
        entry.context
      );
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
      console.warn('Erro ao enviar log:', error);
    }
  }

  debug(message: string, context?: Record<string, any>) {
    const entry = this.createLogEntry('debug', message, context);
    this.addLog(entry);
  }

  info(message: string, context?: Record<string, any>) {
    const entry = this.createLogEntry('info', message, context);
    this.addLog(entry);
  }

  warn(message: string, context?: Record<string, any>) {
    const entry = this.createLogEntry('warn', message, context);
    this.addLog(entry);
  }

  error(message: string, context?: Record<string, any>) {
    const entry = this.createLogEntry('error', message, context);
    this.addLog(entry);
  }

  fatal(message: string, context?: Record<string, any>) {
    const entry = this.createLogEntry('fatal', message, context);
    this.addLog(entry);
  }

  setUserId(userId: string) {
    this.logs.forEach(log => {
      if (!log.userId) log.userId = userId;
    });
  }

  getLogs(level?: LogLevel): LogEntry[] {
    if (!level) return [...this.logs];
    return this.logs.filter(log => log.level === level);
  }

  clearLogs() {
    this.logs = [];
  }

  // Exportar logs para análise
  exportLogs(startDate?: Date, endDate?: Date): LogEntry[] {
    let filtered = [...this.logs];
    
    if (startDate) {
      filtered = filtered.filter(log => log.timestamp >= startDate);
    }
    
    if (endDate) {
      filtered = filtered.filter(log => log.timestamp <= endDate);
    }
    
    return filtered;
  }
}

// Error Boundary para React
import React, { Component, ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo });
    
    // Log do erro
    logger.error('Erro capturado pelo Error Boundary', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });

    // Callback personalizado
    this.props.onError?.(error, errorInfo);

    // Enviar para serviço de monitoramento
    this.reportError(error, errorInfo);
  }

  private async reportError(error: Error, errorInfo: React.ErrorInfo) {
    const errorReport: ErrorReport = {
      error,
      context: {
        componentStack: errorInfo.componentStack,
        url: window.location.href,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
      },
      timestamp: new Date(),
    };

    try {
      await fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(errorReport),
      });
    } catch (reportingError) {
      console.error('Erro ao reportar erro:', reportingError);
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                <svg className="h-8 w-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900">
                  Ops! Algo deu errado
                </h3>
              </div>
            </div>
            <div className="text-sm text-gray-600 mb-4">
              Encontramos um erro inesperado. Nossa equipe foi notificada e está trabalhando para resolver o problema.
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Recarregar página
              </button>
              <button
                onClick={() => window.history.back()}
                className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Voltar
              </button>
            </div>
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
                  Detalhes do erro (dev)
                </summary>
                <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-auto">
                  {this.state.error.stack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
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
    fetch('/api/errors', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        error,
        context: {
          ...context,
          url: window.location.href,
          userAgent: navigator.userAgent,
        },
        timestamp: new Date(),
      }),
    }).catch(reportingError => {
      console.error('Erro ao reportar erro:', reportingError);
    });
  };
}

// Instância global do logger
export const logger = new Logger();
export default logger;

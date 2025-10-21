// Sistema de health check e monitoramento de saúde da aplicação
export interface HealthCheckResult {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime: number;
  message?: string;
  details?: Record<string, any>;
  timestamp: Date;
}

export interface SystemHealth {
  overall: 'healthy' | 'degraded' | 'unhealthy';
  services: HealthCheckResult[];
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  timestamp: Date;
}

class HealthMonitor {
  private checks: Map<string, () => Promise<HealthCheckResult>> = new Map();
  private results: Map<string, HealthCheckResult> = new Map();
  private startTime: number = Date.now();

  constructor() {
    this.registerDefaultChecks();
    this.startPeriodicChecks();
  }

  private registerDefaultChecks() {
    // Health check do Firebase
    this.register('firebase', this.checkFirebase.bind(this));
    
    // Health check da API
    this.register('api', this.checkAPI.bind(this));
    
    // Health check de geolocalização
    this.register('geolocation', this.checkGeolocation.bind(this));
    
    // Health check de uploads
    this.register('file-upload', this.checkFileUpload.bind(this));
    
    // Health check da memória
    this.register('memory', this.checkMemory.bind(this));
    
    // Health check de conectividade
    this.register('connectivity', this.checkConnectivity.bind(this));
  }

  register(name: string, checkFn: () => Promise<HealthCheckResult>) {
    this.checks.set(name, checkFn);
  }

  private async checkFirebase(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      // Simular uma consulta simples ao Firestore
      const response = await fetch('/api/health/firebase', {
        method: 'GET',
        timeout: 5000,
      } as any);
      
      const responseTime = Date.now() - startTime;
      
      if (response.ok) {
        return {
          service: 'firebase',
          status: 'healthy',
          responseTime,
          message: 'Firebase conectado com sucesso',
          timestamp: new Date(),
        };
      } else {
        return {
          service: 'firebase',
          status: 'degraded',
          responseTime,
          message: `Erro HTTP ${response.status}`,
          timestamp: new Date(),
        };
      }
    } catch (error) {
      return {
        service: 'firebase',
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        message: `Erro de conexão: ${(error as Error).message}`,
        timestamp: new Date(),
      };
    }
  }

  private async checkAPI(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      const response = await fetch('/api/health/ping', {
        method: 'GET',
        timeout: 3000,
      } as any);
      
      const responseTime = Date.now() - startTime;
      
      if (response.ok) {
        return {
          service: 'api',
          status: responseTime < 1000 ? 'healthy' : 'degraded',
          responseTime,
          message: `API respondendo em ${responseTime}ms`,
          timestamp: new Date(),
        };
      } else {
        return {
          service: 'api',
          status: 'unhealthy',
          responseTime,
          message: `API retornou status ${response.status}`,
          timestamp: new Date(),
        };
      }
    } catch (error) {
      return {
        service: 'api',
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        message: `Erro na API: ${(error as Error).message}`,
        timestamp: new Date(),
      };
    }
  }

  private async checkGeolocation(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        return {
          service: 'geolocation',
          status: 'degraded',
          responseTime: Date.now() - startTime,
          message: 'Geolocalização não disponível no ambiente',
          timestamp: new Date(),
        };
      }

      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          resolve({
            service: 'geolocation',
            status: 'degraded',
            responseTime: Date.now() - startTime,
            message: 'Timeout na geolocalização',
            timestamp: new Date(),
          });
        }, 5000);

        navigator.geolocation.getCurrentPosition(
          () => {
            clearTimeout(timeout);
            resolve({
              service: 'geolocation',
              status: 'healthy',
              responseTime: Date.now() - startTime,
              message: 'Geolocalização funcionando',
              timestamp: new Date(),
            });
          },
          (error) => {
            clearTimeout(timeout);
            resolve({
              service: 'geolocation',
              status: 'degraded',
              responseTime: Date.now() - startTime,
              message: `Erro de geolocalização: ${error.message}`,
              timestamp: new Date(),
            });
          },
          { timeout: 4000 }
        );
      });
    } catch (error) {
      return {
        service: 'geolocation',
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        message: `Erro crítico na geolocalização: ${(error as Error).message}`,
        timestamp: new Date(),
      };
    }
  }

  private async checkFileUpload(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      // Verificar se as APIs necessárias estão disponíveis
      const hasFileAPI = typeof File !== 'undefined';
      const hasCanvasAPI = typeof HTMLCanvasElement !== 'undefined';
      const hasBlobAPI = typeof Blob !== 'undefined';
      
      const responseTime = Date.now() - startTime;
      
      if (hasFileAPI && hasCanvasAPI && hasBlobAPI) {
        return {
          service: 'file-upload',
          status: 'healthy',
          responseTime,
          message: 'APIs de upload disponíveis',
          details: {
            fileAPI: hasFileAPI,
            canvasAPI: hasCanvasAPI,
            blobAPI: hasBlobAPI,
          },
          timestamp: new Date(),
        };
      } else {
        return {
          service: 'file-upload',
          status: 'degraded',
          responseTime,
          message: 'Algumas APIs de upload não estão disponíveis',
          details: {
            fileAPI: hasFileAPI,
            canvasAPI: hasCanvasAPI,
            blobAPI: hasBlobAPI,
          },
          timestamp: new Date(),
        };
      }
    } catch (error) {
      return {
        service: 'file-upload',
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        message: `Erro no sistema de upload: ${(error as Error).message}`,
        timestamp: new Date(),
      };
    }
  }

  private async checkMemory(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      let memoryInfo = { used: 0, total: 0, percentage: 0 };
      
      if (typeof window !== 'undefined' && 'memory' in performance) {
        const perfMemory = (performance as any).memory;
        memoryInfo = {
          used: perfMemory.usedJSHeapSize,
          total: perfMemory.totalJSHeapSize,
          percentage: (perfMemory.usedJSHeapSize / perfMemory.totalJSHeapSize) * 100,
        };
      }
      
      const responseTime = Date.now() - startTime;
      const status = memoryInfo.percentage > 90 ? 'unhealthy' : 
                   memoryInfo.percentage > 70 ? 'degraded' : 'healthy';
      
      return {
        service: 'memory',
        status,
        responseTime,
        message: `Uso de memória: ${memoryInfo.percentage.toFixed(1)}%`,
        details: memoryInfo,
        timestamp: new Date(),
      };
    } catch (error) {
      return {
        service: 'memory',
        status: 'degraded',
        responseTime: Date.now() - startTime,
        message: 'Não foi possível verificar uso de memória',
        timestamp: new Date(),
      };
    }
  }

  private async checkConnectivity(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      if (typeof navigator === 'undefined' || !('onLine' in navigator)) {
        return {
          service: 'connectivity',
          status: 'degraded',
          responseTime: Date.now() - startTime,
          message: 'Status de conectividade não disponível',
          timestamp: new Date(),
        };
      }

      const isOnline = navigator.onLine;
      const responseTime = Date.now() - startTime;
      
      return {
        service: 'connectivity',
        status: isOnline ? 'healthy' : 'unhealthy',
        responseTime,
        message: isOnline ? 'Conectado à internet' : 'Sem conexão com a internet',
        details: {
          online: isOnline,
          connection: (navigator as any).connection?.effectiveType || 'unknown',
        },
        timestamp: new Date(),
      };
    } catch (error) {
      return {
        service: 'connectivity',
        status: 'degraded',
        responseTime: Date.now() - startTime,
        message: `Erro ao verificar conectividade: ${(error as Error).message}`,
        timestamp: new Date(),
      };
    }
  }

  private startPeriodicChecks() {
    // Executar checks a cada 2 minutos
    setInterval(async () => {
      await this.runAllChecks();
    }, 2 * 60 * 1000);

    // Executar checks iniciais
    setTimeout(() => this.runAllChecks(), 1000);
  }

  async runAllChecks(): Promise<SystemHealth> {
    const promises = Array.from(this.checks.entries()).map(async ([name, checkFn]) => {
      try {
        const result = await checkFn();
        this.results.set(name, result);
        return result;
      } catch (error) {
        const errorResult: HealthCheckResult = {
          service: name,
          status: 'unhealthy',
          responseTime: 0,
          message: `Erro inesperado: ${(error as Error).message}`,
          timestamp: new Date(),
        };
        this.results.set(name, errorResult);
        return errorResult;
      }
    });

    const results = await Promise.all(promises);
    
    // Determinar status geral
    const unhealthyCount = results.filter(r => r.status === 'unhealthy').length;
    const degradedCount = results.filter(r => r.status === 'degraded').length;
    
    const overall = unhealthyCount > 0 ? 'unhealthy' : 
                   degradedCount > 0 ? 'degraded' : 'healthy';

    const systemHealth: SystemHealth = {
      overall,
      services: results,
      uptime: Date.now() - this.startTime,
      memory: await this.getMemoryUsage(),
      timestamp: new Date(),
    };

    // Enviar métricas para monitoramento
    this.reportHealth(systemHealth);

    return systemHealth;
  }

  private async getMemoryUsage() {
    if (typeof window !== 'undefined' && 'memory' in performance) {
      const perfMemory = (performance as any).memory;
      return {
        used: perfMemory.usedJSHeapSize,
        total: perfMemory.totalJSHeapSize,
        percentage: (perfMemory.usedJSHeapSize / perfMemory.totalJSHeapSize) * 100,
      };
    }
    
    return { used: 0, total: 0, percentage: 0 };
  }

  private async reportHealth(health: SystemHealth) {
    try {
      await fetch('/api/health/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(health),
      });
    } catch (error) {
      console.warn('Erro ao reportar health check:', error);
    }
  }

  getLastResults(): SystemHealth | null {
    if (this.results.size === 0) return null;
    
    return {
      overall: 'healthy', // Será recalculado
      services: Array.from(this.results.values()),
      uptime: Date.now() - this.startTime,
      memory: { used: 0, total: 0, percentage: 0 }, // Será recalculado
      timestamp: new Date(),
    };
  }

  getServiceStatus(serviceName: string): HealthCheckResult | null {
    return this.results.get(serviceName) || null;
  }
}

// Instância global do monitor
export const healthMonitor = new HealthMonitor();
export default healthMonitor;

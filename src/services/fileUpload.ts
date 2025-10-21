'use client';

import { FileUpload, ServiceAttachment } from '@/types/firebase';

interface UploadOptions {
  maxSize?: number; // em bytes
  allowedTypes?: string[];
  compress?: boolean;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

class FileUploadService {
  private readonly DEFAULT_MAX_SIZE = 5 * 1024 * 1024; // 5MB
  private readonly DEFAULT_ALLOWED_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  // Validar arquivo
  validateFile(file: File, options: UploadOptions = {}): { valid: boolean; error?: string } {
    const maxSize = options.maxSize || this.DEFAULT_MAX_SIZE;
    const allowedTypes = options.allowedTypes || this.DEFAULT_ALLOWED_TYPES;

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `Arquivo muito grande. Máximo permitido: ${this.formatFileSize(maxSize)}`
      };
    }

    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `Tipo de arquivo não permitido: ${file.type}`
      };
    }

    return { valid: true };
  }

  // Comprimir imagem se necessário
  async compressImage(file: File, options: UploadOptions = {}): Promise<File> {
    if (!file.type.startsWith('image/') || !options.compress) {
      return file;
    }

    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();

      img.onload = () => {
        const maxWidth = options.maxWidth || 1920;
        const maxHeight = options.maxHeight || 1080;
        const quality = options.quality || 0.8;

        let { width, height } = img;

        // Calcular novas dimensões mantendo proporção
        if (width > height) {
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        // Desenhar imagem redimensionada
        ctx.drawImage(img, 0, 0, width, height);

        // Converter para blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now()
              });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          },
          file.type,
          quality
        );
      };

      img.src = URL.createObjectURL(file);
    });
  }

  // Gerar thumbnail para imagem
  async generateThumbnail(file: File, size: number = 200): Promise<string | null> {
    if (!file.type.startsWith('image/')) {
      return null;
    }

    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();

      img.onload = () => {
        const { width, height } = img;
        
        // Calcular dimensões do thumbnail (quadrado)
        const minDimension = Math.min(width, height);
        const scale = size / minDimension;
        
        canvas.width = size;
        canvas.height = size;

        // Calcular posição para centralizar a imagem
        const sourceX = (width - minDimension) / 2;
        const sourceY = (height - minDimension) / 2;

        ctx.drawImage(
          img,
          sourceX, sourceY, minDimension, minDimension,
          0, 0, size, size
        );

        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };

      img.onerror = () => resolve(null);
      img.src = URL.createObjectURL(file);
    });
  }

  // Simular upload (substituir por integração real com storage)
  async uploadFile(
    file: File,
    options: UploadOptions = {},
    onProgress?: (progress: UploadProgress) => void
  ): Promise<FileUpload> {
    // Validar arquivo
    const validation = this.validateFile(file, options);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Comprimir se necessário
    const processedFile = await this.compressImage(file, options);

    // Gerar thumbnail se for imagem
    const thumbnailUrl = await this.generateThumbnail(processedFile);

    // Simular progresso de upload
    await this.simulateUploadProgress(onProgress);

    // Simular URL do arquivo (na implementação real, usar Firebase Storage ou similar)
    const fileUrl = URL.createObjectURL(processedFile);

    const uploadedFile: FileUpload = {
      id: this.generateId(),
      name: processedFile.name,
      type: processedFile.type,
      size: processedFile.size,
      url: fileUrl,
      thumbnailUrl: thumbnailUrl || undefined,
      uploadedBy: 'current-user-id', // Substituir pelo ID real do usuário
      uploadedAt: new Date()
    };

    return uploadedFile;
  }

  // Upload múltiplo
  async uploadMultipleFiles(
    files: File[],
    options: UploadOptions = {},
    onProgress?: (fileIndex: number, progress: UploadProgress) => void,
    onFileComplete?: (fileIndex: number, result: FileUpload) => void
  ): Promise<FileUpload[]> {
    const results: FileUpload[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await this.uploadFile(
          files[i],
          options,
          (progress) => onProgress?.(i, progress)
        );
        
        results.push(result);
        onFileComplete?.(i, result);
      } catch (error) {
        console.error(`Erro ao fazer upload do arquivo ${files[i].name}:`, error);
        throw error;
      }
    }

    return results;
  }

  // Anexar arquivo a um serviço
  async attachToService(
    serviceRequestId: string,
    file: FileUpload,
    category: ServiceAttachment['category'],
    description?: string
  ): Promise<ServiceAttachment> {
    const attachment: ServiceAttachment = {
      ...file,
      serviceRequestId,
      category,
      description
    };

    // Salvar no Firebase/banco de dados
    // await saveAttachmentToDatabase(attachment);

    return attachment;
  }

  // Utilitários
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getFileIcon(type: string): string {
    if (type.startsWith('image/')) return '🖼️';
    if (type === 'application/pdf') return '📄';
    if (type.includes('word')) return '📝';
    if (type.includes('excel') || type.includes('spreadsheet')) return '📊';
    if (type.includes('video/')) return '🎥';
    if (type.includes('audio/')) return '🎵';
    return '📎';
  }

  private async simulateUploadProgress(onProgress?: (progress: UploadProgress) => void): Promise<void> {
    if (!onProgress) return;

    const total = 100;
    for (let loaded = 0; loaded <= total; loaded += 10) {
      await new Promise(resolve => setTimeout(resolve, 100));
      onProgress({
        loaded,
        total,
        percentage: Math.round((loaded / total) * 100)
      });
    }
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
  }

  // Remover arquivo
  async deleteFile(fileId: string): Promise<void> {
    // Implementar remoção do storage
    console.log('Removendo arquivo:', fileId);
  }

  // Obter URL de download
  getDownloadUrl(file: FileUpload): string {
    return file.url;
  }

  // Verificar se é imagem
  isImage(file: File | FileUpload): boolean {
    return file.type.startsWith('image/');
  }

  // Verificar se é documento
  isDocument(file: File | FileUpload): boolean {
    return file.type === 'application/pdf' || 
           file.type.includes('word') || 
           file.type.includes('excel') || 
           file.type.includes('spreadsheet');
  }
}

export const fileUploadService = new FileUploadService();

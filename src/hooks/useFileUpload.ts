'use client';

import { useState, useCallback } from 'react';
import { FileUpload } from '@/types/firebase';
import { fileUploadService } from '@/services/fileUpload';

interface UploadState {
  files: FileUpload[];
  uploading: boolean;
  progress: { [key: string]: number };
  errors: { [key: string]: string };
}

interface UseFileUploadOptions {
  maxSize?: number;
  allowedTypes?: string[];
  compress?: boolean;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  multiple?: boolean;
}

interface UseFileUploadReturn {
  state: UploadState;
  uploadFiles: (files: File[]) => Promise<FileUpload[]>;
  removeFile: (fileId: string) => void;
  clearAll: () => void;
  validateFile: (file: File) => { valid: boolean; error?: string };
  formatFileSize: (bytes: number) => string;
  getFileIcon: (type: string) => string;
  isImage: (file: File | FileUpload) => boolean;
  isDocument: (file: File | FileUpload) => boolean;
}

export function useFileUpload(options: UseFileUploadOptions = {}): UseFileUploadReturn {
  const [state, setState] = useState<UploadState>({
    files: [],
    uploading: false,
    progress: {},
    errors: {}
  });

  const uploadFiles = useCallback(async (files: File[]): Promise<FileUpload[]> => {
    if (!options.multiple && files.length > 1) {
      throw new Error('Upload múltiplo não permitido');
    }

    setState(prev => ({
      ...prev,
      uploading: true,
      errors: {}
    }));

    const uploadedFiles: FileUpload[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Validar arquivo
        const validation = fileUploadService.validateFile(file, options);
        if (!validation.valid) {
          setState(prev => ({
            ...prev,
            errors: { ...prev.errors, [file.name]: validation.error! }
          }));
          continue;
        }

        // Upload do arquivo
        const uploadedFile = await fileUploadService.uploadFile(
          file,
          options,
          (progress) => {
            setState(prev => ({
              ...prev,
              progress: { ...prev.progress, [file.name]: progress.percentage }
            }));
          }
        );

        uploadedFiles.push(uploadedFile);
        
        setState(prev => ({
          ...prev,
          files: [...prev.files, uploadedFile],
          progress: { ...prev.progress, [file.name]: 100 }
        }));
      }

      return uploadedFiles;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro no upload';
      setState(prev => ({
        ...prev,
        errors: { ...prev.errors, general: errorMessage }
      }));
      throw error;
    } finally {
      setState(prev => ({
        ...prev,
        uploading: false
      }));
    }
  }, [options]);

  const removeFile = useCallback((fileId: string) => {
    setState(prev => ({
      ...prev,
      files: prev.files.filter(f => f.id !== fileId)
    }));
    
    // Remover do storage
    fileUploadService.deleteFile(fileId);
  }, []);

  const clearAll = useCallback(() => {
    setState({
      files: [],
      uploading: false,
      progress: {},
      errors: {}
    });
  }, []);

  const validateFile = useCallback((file: File) => {
    return fileUploadService.validateFile(file, options);
  }, [options]);

  const formatFileSize = useCallback((bytes: number) => {
    return fileUploadService.formatFileSize(bytes);
  }, []);

  const getFileIcon = useCallback((type: string) => {
    return fileUploadService.getFileIcon(type);
  }, []);

  const isImage = useCallback((file: File | FileUpload) => {
    return fileUploadService.isImage(file);
  }, []);

  const isDocument = useCallback((file: File | FileUpload) => {
    return fileUploadService.isDocument(file);
  }, []);

  return {
    state,
    uploadFiles,
    removeFile,
    clearAll,
    validateFile,
    formatFileSize,
    getFileIcon,
    isImage,
    isDocument
  };
}

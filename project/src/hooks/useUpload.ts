/**
 * @fileoverview Hook personalizado para manejar la subida de fotos
 */

import { useState, useRef, useEffect } from 'react';
import { Photo } from '../types';
import { generatePhotoId } from '../utils/ids';
import { useSession } from '../context/SessionContext';

// Configuración de validación
const UPLOAD_CONFIG = {
  maxFiles: 20,
  maxSizeBytes: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic']
};

interface ValidationError {
  file: string;
  message: string;
}

/**
 * Hook personalizado para manejar la subida de fotos con validación.
 */
export function useUpload() {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { state, actions } = useSession();

  // Limpieza de ObjectURLs
  useEffect(() => {
    return () => {
      previews.forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

  /**
   * Valida un archivo individual.
   */
  const validateFile = (file: File): string | null => {
    if (!UPLOAD_CONFIG.allowedTypes.includes(file.type)) {
      return `Tipo no válido: ${file.type}`;
    }
    if (file.size > UPLOAD_CONFIG.maxSizeBytes) {
      return `Muy grande: ${(file.size / 1024 / 1024).toFixed(1)}MB (máx. 2MB)`;
    }
    return null;
  };

  /**
   * Maneja la selección de archivos con validación.
   */
  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;

    const fileArray = Array.from(files);
    const newErrors: ValidationError[] = [];
    const validFiles: File[] = [];
    const newPreviews: string[] = [];

    // Verificar límite total
    if (selectedFiles.length + fileArray.length > UPLOAD_CONFIG.maxFiles) {
      setErrors([{
        file: 'general',
        message: `Máximo ${UPLOAD_CONFIG.maxFiles} fotos permitidas`
      }]);
      return;
    }

    // Validar cada archivo
    fileArray.forEach(file => {
      const error = validateFile(file);
      if (error) {
        newErrors.push({ file: file.name, message: error });
      } else {
        validFiles.push(file);
        newPreviews.push(URL.createObjectURL(file));
      }
    });

    setErrors(newErrors);
    setSelectedFiles(prev => [...prev, ...validFiles]);
    setPreviews(prev => [...prev, ...newPreviews]);
  };

  /**
   * Elimina una foto seleccionada.
   */
  const removePhoto = (index: number) => {
    URL.revokeObjectURL(previews[index]);
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
    setErrors([]); // Limpiar errores
  };

  /**
   * Convierte archivos a fotos y las sube.
   */
  const uploadPhotos = async () => {
    if (selectedFiles.length === 0 || !state.currentUser) return;

    setIsUploading(true);

    try {
      const photos: Photo[] = await Promise.all(
        selectedFiles.map(async (file) => {
          return new Promise<Photo>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve({
                id: generatePhotoId(),
                url: reader.result as string,
                uploadedBy: state.currentUser!.id,
                votes: {},
                likeCount: 0,
                ultraLikes: []
              });
            };
            reader.readAsDataURL(file);
          });
        })
      );

      actions.addPhotos(photos);
      
      // Limpiar estado después de subir
      previews.forEach(url => URL.revokeObjectURL(url));
      setSelectedFiles([]);
      setPreviews([]);
      setErrors([]);
      
    } catch (error) {
      console.error('Error uploading photos:', error);
      setErrors([{
        file: 'general',
        message: 'Error al subir las fotos. Inténtalo de nuevo.'
      }]);
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Abre el selector de archivos.
   */
  const openFileSelector = () => {
    fileInputRef.current?.click();
  };

  return {
    // Estado
    selectedFiles,
    previews,
    errors,
    isUploading,
    fileInputRef,
    
    // Configuración
    maxFiles: UPLOAD_CONFIG.maxFiles,
    
    // Acciones
    handleFileSelect,
    removePhoto,
    uploadPhotos,
    openFileSelector,
    
    // Estado de la sesión
    sessionData: state.sessionData,
    currentUser: state.currentUser
  };
}
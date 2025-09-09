import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, Check } from 'lucide-react';
import { SessionData, User, Photo } from '../types';
import { generatePhotoId } from '../utils/ids';
import { useSession } from '../context/SessionContext';

// Configuración de validación de imágenes
const IMAGE_CONFIG = {
  maxFiles: 20,
  maxSizeBytes: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic']
};

interface PhotoUploadProps {
  sessionData: SessionData;
  currentUser: User;
}

export function PhotoUpload({ sessionData, currentUser }: PhotoUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { actions } = useSession();

  // Limpieza de ObjectURLs para evitar fugas de memoria
  useEffect(() => {
    return () => {
      previews.forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

  // Validación de archivos
  const validateFile = (file: File): string | null => {
    if (!IMAGE_CONFIG.allowedTypes.includes(file.type)) {
      return `Tipo de archivo no válido: ${file.type}`;
    }
    if (file.size > IMAGE_CONFIG.maxSizeBytes) {
      return `Archivo muy grande: ${(file.size / 1024 / 1024).toFixed(1)}MB (máximo 2MB)`;
    }
    return null;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newErrors: string[] = [];
    const validFiles: File[] = [];
    const newPreviews: string[] = [];
    
    // Verificar límite total
    if (selectedFiles.length + files.length > IMAGE_CONFIG.maxFiles) {
      newErrors.push(`Máximo ${IMAGE_CONFIG.maxFiles} fotos permitidas`);
      setErrors(newErrors);
      return;
    }
    
    // Validar cada archivo
    files.forEach(file => {
      const error = validateFile(file);
      if (error) {
        newErrors.push(`${file.name}: ${error}`);
      } else {
        validFiles.push(file);
        newPreviews.push(URL.createObjectURL(file));
      }
    });
    
    setErrors(newErrors);
    setSelectedFiles(prev => [...prev, ...validFiles]);
    setPreviews(prev => [...prev, ...newPreviews]);
  };

  const removePhoto = (index: number) => {
    // Limpiar ObjectURL antes de eliminar
    URL.revokeObjectURL(previews[index]);
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
    setErrors([]); // Limpiar errores al eliminar fotos
  };

  const handleUpload = () => {
    if (selectedFiles.length === 0) return;

    const photoPromises: Promise<Photo>[] = selectedFiles.map((file, index) => {
      // Convert file to base64 for persistent storage
      const reader = new FileReader();
      return new Promise<Photo>((resolve) => {
        reader.onload = () => {
          resolve({
            id: generatePhotoId(),
            url: reader.result as string,
            uploadedBy: currentUser.id,
            votes: {},
            likeCount: 0,
            ultraLikes: []
          });
        };
        reader.readAsDataURL(file);
      });
    });

    // Wait for all photos to be converted and then add them
    Promise.all(photoPromises).then((photos) => {
      actions.addPhotos(photos);
      
      // Limpiar estado después de subir
      previews.forEach(url => URL.revokeObjectURL(url));
      setSelectedFiles([]);
      setPreviews([]);
      setErrors([]);
    });
  };

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-md mx-auto">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-6 mb-4">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Subir Fotos</h2>
            <p className="text-gray-600">Sesión: {sessionData.name}</p>
            <p className="text-sm text-purple-600">Código: {sessionData.id}</p>
          </div>

          <div className="mb-6">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-purple-300 rounded-xl p-8 text-center hover:border-purple-400 hover:bg-purple-50 transition-all duration-200"
            >
              <Upload className="w-8 h-8 text-purple-500 mx-auto mb-2" />
              <p className="text-purple-600 font-medium">Seleccionar Fotos</p>
              <p className="text-sm text-gray-500 mt-1">Toca para elegir múltiples fotos</p>
            </button>
          </div>

          {errors.length > 0 && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
              <h4 className="text-red-800 font-medium mb-2">Errores de validación:</h4>
              <ul className="text-sm text-red-700 space-y-1">
                {errors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          )}

          {selectedFiles.length > 0 && (
            <div className="mb-6">
              <h3 className="font-medium text-gray-800 mb-3">
                Fotos seleccionadas ({selectedFiles.length}/{IMAGE_CONFIG.maxFiles})
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {previews.map((preview, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={preview}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-20 object-cover rounded-lg"
                    />
                    <button
                      onClick={() => removePhoto(index)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={selectedFiles.length === 0}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-4 px-6 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Check className="w-5 h-5 inline mr-2" />
            Subir y Continuar
          </button>
        </div>

        <div className="bg-white/90 backdrop-blur-lg rounded-2xl p-4">
          <h4 className="font-medium text-gray-800 mb-2">Usuarios en la sesión:</h4>
          <div className="space-y-2">
            {sessionData.users.map(user => (
              <div key={user.id} className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                <span className="text-gray-700">{user.name}</span>
                {user.id === currentUser.id && (
                  <span className="ml-2 text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-full">
                    Tú
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useState, useRef } from 'react';
import { Upload, X, Check } from 'lucide-react';
import { SessionData, User, Photo } from '../types';

interface PhotoUploadProps {
  sessionData: SessionData;
  currentUser: User;
  onPhotosUploaded: (photos: Photo[]) => void;
  onContinue: () => void;
}

export function PhotoUpload({ sessionData, currentUser, onPhotosUploaded, onContinue }: PhotoUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Create preview URLs
    const newPreviews = files.map(file => URL.createObjectURL(file));
    
    setSelectedFiles(prev => [...prev, ...files]);
    setPreviews(prev => [...prev, ...newPreviews]);
  };

  const removePhoto = (index: number) => {
    URL.revokeObjectURL(previews[index]);
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = () => {
    if (selectedFiles.length === 0) return;

    const photos: Photo[] = selectedFiles.map((_file, index) => ({
      id: Math.random().toString(36).substring(2, 15),
      url: previews[index],
      uploadedBy: currentUser.id,
      votes: {},
      ultraLikes: [],
      likeCount: 0,
      isSelected: false
    }));

    onPhotosUploaded(photos);
    onContinue();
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

          {selectedFiles.length > 0 && (
            <div className="mb-6">
              <h3 className="font-medium text-gray-800 mb-3">
                Fotos seleccionadas ({selectedFiles.length})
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
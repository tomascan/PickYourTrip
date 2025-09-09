import { Trophy, Download, RefreshCw, Heart, X, Zap, Camera } from 'lucide-react';
import { SessionData } from '../types';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { getSelectedPhotos, getRejectedPhotos } from '../services/votingLogic';

interface ResultsProps {
  sessionData: SessionData;
  onStartOver: () => void;
}

export default function Results({ sessionData, onStartOver }: ResultsProps) {
  const selectedPhotos = getSelectedPhotos(sessionData.photos, sessionData.users.length)
    .sort((a, b) => b.likeCount - a.likeCount);
  const rejectedPhotos = getRejectedPhotos(sessionData.photos, sessionData.users.length);

  const downloadSelectedPhotos = async () => {
    if (selectedPhotos.length === 0) return;

    try {
      const zip = new JSZip();
      
      for (let i = 0; i < selectedPhotos.length; i++) {
        const photo = selectedPhotos[i];
        const uploaderName = sessionData.users.find(u => u.id === photo.uploadedBy)?.name || 'Usuario';
        
        try {
          const response = await fetch(photo.url);
          const blob = await response.blob();
          const fileName = `${i + 1}_${uploaderName}_${photo.likeCount}likes.jpg`;
          zip.file(fileName, blob);
        } catch (error) {
          console.error(`Error downloading photo ${i + 1}:`, error);
        }
      }
      
      const content = await zip.generateAsync({ type: 'blob' });
      const fileName = `${sessionData.name.replace(/\s+/g, '-')}_fotos-seleccionadas.zip`;
      saveAs(content, fileName);
    } catch (error) {
      console.error('Error downloading photos:', error);
    }
  };

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-6 mb-6 text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-4 rounded-full">
              <Trophy className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">¡Resultados!</h2>
          <p className="text-gray-600 mb-4">Sesión: {sessionData.name}</p>
          
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-4 text-center">
              <Camera className="w-6 h-6 text-green-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-green-800">{selectedPhotos.length}</p>
              <p className="text-green-700 text-sm">Seleccionadas</p>
            </div>
            <div className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-2xl p-4 text-center">
              <X className="w-6 h-6 text-gray-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-gray-800">{rejectedPhotos.length}</p>
              <p className="text-gray-700 text-sm">No seleccionadas</p>
            </div>
          </div>

          <button
            onClick={downloadSelectedPhotos}
            disabled={selectedPhotos.length === 0}
            className="bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-6 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none mr-3"
          >
            <Download className="w-5 h-5 inline mr-2" />
            Descargar Álbum
          </button>

          <button
            onClick={onStartOver}
            className="bg-white text-purple-600 py-3 px-6 rounded-xl font-semibold border-2 border-purple-200 hover:border-purple-300 hover:bg-purple-50 transform hover:scale-105 transition-all duration-200"
          >
            <RefreshCw className="w-5 h-5 inline mr-2" />
            Nueva Sesión
          </button>
        </div>

        {/* Selected Photos Album */}
        <div className="space-y-4">
          <div className="bg-white/95 backdrop-blur-lg rounded-2xl p-4 mb-4">
            <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center">
              <Trophy className="w-5 h-5 text-yellow-500 mr-2" />
              Álbum Seleccionado ({selectedPhotos.length} fotos)
            </h3>
          </div>
          
          {selectedPhotos.map((photo, index) => {
            const uploaderName = sessionData.users.find(u => u.id === photo.uploadedBy)?.name || 'Usuario';
            const hasUltraLikes = photo.ultraLikes.length > 0;
            
            return (
              <div key={photo.id} className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-lg overflow-hidden">
                <div className="flex">
                  <div className="flex-shrink-0 w-24 h-24">
                    <img
                      src={photo.url}
                      alt={`Photo ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  
                  <div className="flex-1 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        {index === 0 && (
                          <Trophy className="w-5 h-5 text-yellow-500 mr-2" />
                        )}
                        <span className="font-semibold text-gray-800">
                          #{index + 1}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        {hasUltraLikes && (
                          <div className="flex items-center">
                            <Zap className="w-4 h-4 text-yellow-500 mr-1" />
                            <span className="text-sm font-medium text-yellow-600">
                              {photo.ultraLikes.length}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center">
                          <Heart className="w-4 h-4 text-pink-500 mr-1" />
                          <span className="text-sm font-medium text-gray-700">
                            {photo.likeCount}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">Por: {uploaderName}</p>
                    
                    {hasUltraLikes && (
                      <p className="text-xs text-yellow-600">
                        Rescatada con UltraLike
                      </p>
                    )}
                    
                    <div className="mt-2">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                          style={{ 
                            width: `${sessionData.users.length > 0 ? (photo.likeCount / sessionData.users.length) * 100 : 0}%` 
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {selectedPhotos.length === 0 && (
          <div className="bg-white/90 backdrop-blur-lg rounded-2xl p-6 text-center">
            <p className="text-gray-600">¡Vaya! Ninguna foto fue seleccionada.</p>
            <p className="text-sm text-gray-500 mt-2">Quizás es momento de un nuevo viaje 📸</p>
          </div>
        )}
      </div>
    </div>
  );
}
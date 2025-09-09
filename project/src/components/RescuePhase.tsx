import { useState } from 'react';
import { Zap, Users, CheckCircle, SkipForward } from 'lucide-react';
import { SessionData, User } from '../types';
import { getRejectedPhotos } from '../services/votingLogic';

interface RescuePhaseProps {
  sessionData: SessionData;
  currentUser: User;
  onUltraLike: (photoId: string) => void;
  onFinishRescue: () => void;
}

export function RescuePhase({ sessionData, currentUser, onUltraLike, onFinishRescue }: RescuePhaseProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const rejectedPhotos = getRejectedPhotos(sessionData.photos, sessionData.users.length);
  const currentPhoto = rejectedPhotos[currentPhotoIndex];
  const hasUltraLiked = currentPhoto?.ultraLikes.includes(currentUser.id);

  const handleUltraLike = () => {
    if (!currentPhoto || hasUltraLiked || isAnimating || currentUser.ultraLikesRemaining <= 0) return;

    setIsAnimating(true);
    onUltraLike(currentPhoto.id);

    setTimeout(() => {
      setIsAnimating(false);
      if (currentPhotoIndex < rejectedPhotos.length - 1) {
        setCurrentPhotoIndex(prev => prev + 1);
      }
    }, 500);
  };

  const goToNextPhoto = () => {
    if (currentPhotoIndex < rejectedPhotos.length - 1) {
      setCurrentPhotoIndex(prev => prev + 1);
    }
  };

  const goToPreviousPhoto = () => {
    if (currentPhotoIndex > 0) {
      setCurrentPhotoIndex(prev => prev - 1);
    }
  };

  if (rejectedPhotos.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 text-center max-w-md w-full">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-4 rounded-full">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">¡Todas las fotos fueron seleccionadas!</h2>
          <p className="text-gray-600 mb-6">
            No hay fotos en la fase de repesca. Todas las fotos del grupo fueron aprobadas democráticamente.
          </p>
          <button
            onClick={onFinishRescue}
            className="bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-6 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
          >
            Ver Resultados
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="bg-white/95 backdrop-blur-lg rounded-2xl p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-800">Fase de Repesca</h2>
            <span className="text-sm text-purple-600">
              {currentPhotoIndex + 1} de {rejectedPhotos.length}
            </span>
          </div>
          
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center">
              <Zap className="w-5 h-5 text-yellow-500 mr-2" />
              <span className="text-sm font-medium text-gray-700">UltraLikes restantes:</span>
            </div>
            <span className="text-lg font-bold text-yellow-600">
              {currentUser.ultraLikesRemaining}
            </span>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
            <p className="text-yellow-800 text-xs text-center">
              Estas fotos no fueron seleccionadas democráticamente. Usa tus UltraLikes para rescatar las que realmente te gusten.
            </p>
          </div>
        </div>

        {/* Photo Card */}
        <div className="relative mb-6">
          <div className={`bg-white rounded-3xl shadow-2xl overflow-hidden transition-transform duration-300 ${isAnimating ? 'scale-95' : 'scale-100'}`}>
            {currentPhoto && (
              <>
                <div className="relative">
                  <img
                    src={currentPhoto.url}
                    alt="Photo to rescue"
                    className="w-full h-96 object-cover"
                  />
                  {hasUltraLiked && (
                    <div className="absolute inset-0 bg-yellow-500/20 flex items-center justify-center">
                      <div className="bg-yellow-500 p-3 rounded-full animate-pulse">
                        <Zap className="w-8 h-8 text-white fill-current" />
                      </div>
                    </div>
                  )}
                  
                  {/* Ultra Like Count */}
                  {currentPhoto.ultraLikes.length > 0 && (
                    <div className="absolute top-4 right-4 bg-yellow-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                      <Zap className="w-4 h-4 inline mr-1" />
                      {currentPhoto.ultraLikes.length}
                    </div>
                  )}
                </div>
                
                <div className="p-4">
                  <p className="text-gray-600 text-sm mb-2">
                    Foto de: {sessionData.users.find(u => u.id === currentPhoto.uploadedBy)?.name || 'Usuario'}
                  </p>
                  <p className="text-xs text-gray-500">
                    Votos originales: {currentPhoto.likeCount} likes
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center space-x-6 mb-6">
          <button
            onClick={goToNextPhoto}
            disabled={currentPhotoIndex === rejectedPhotos.length - 1}
            className="bg-white/90 text-gray-600 p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <SkipForward className="w-6 h-6" />
          </button>
          
          <button
            onClick={handleUltraLike}
            disabled={hasUltraLiked || currentUser.ultraLikesRemaining <= 0 || isAnimating}
            className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Zap className="w-8 h-8" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex justify-between mb-6">
          <button
            onClick={goToPreviousPhoto}
            disabled={currentPhotoIndex === 0}
            className="bg-white/90 text-gray-600 py-2 px-4 rounded-xl font-medium shadow hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Anterior
          </button>
          
          <button
            onClick={onFinishRescue}
            className="bg-purple-500 text-white py-2 px-4 rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-200"
          >
            Terminar Repesca
          </button>
        </div>

        {/* Users Status */}
        <div className="bg-white/90 backdrop-blur-lg rounded-2xl p-4">
          <h4 className="font-medium text-gray-800 mb-3 flex items-center">
            <Users className="w-4 h-4 mr-2" />
            Estado de repesca
          </h4>
          <div className="space-y-2">
            {sessionData.users.map(user => {
              const isFinished = user.ultraLikesRemaining === 0 || user.hasVotedRound2;
              return (
                <div key={user.id} className="flex items-center justify-between">
                  <span className="text-gray-700">{user.name}</span>
                  <div className="flex items-center">
                    <div className={`w-3 h-3 rounded-full mr-2 ${isFinished ? 'bg-green-500' : 'bg-yellow-400'}`}></div>
                    <span className="text-xs text-gray-500">
                      {isFinished ? 'Terminado' : `${user.ultraLikesRemaining} UL`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
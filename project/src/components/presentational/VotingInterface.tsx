/**
 * @fileoverview Componente presentacional para la interfaz de votación
 */

import React from 'react';
import { Heart, X, SkipForward, Users, Camera } from 'lucide-react';
import { SessionData, User, Photo } from '../../types';

interface VotingInterfaceProps {
  sessionData: SessionData;
  currentUser: User;
  currentPhotoIndex: number;
  isAnimating: boolean;
  currentUserProgress: {
    votedCount: number;
    totalCount: number;
    percentage: number;
    isComplete: boolean;
  };
  allUsersVoted: boolean;
  canVote: boolean;
  currentPhoto?: Photo;
  round: number;
  onVote: (photoId: string, vote: 'like' | 'dislike') => void;
  onNext: () => void;
  onPrevious: () => void;
}

/**
 * Componente presentacional puro para la interfaz de votación.
 * No contiene lógica de negocio, solo presenta la UI.
 */
export function VotingInterface({
  sessionData,
  currentUser,
  currentPhotoIndex,
  isAnimating,
  currentUserProgress,
  allUsersVoted,
  canVote,
  currentPhoto,
  round,
  onVote,
  onNext,
  onPrevious
}: VotingInterfaceProps) {
  const photos = sessionData.photos;
  const hasVotedOnCurrent = currentPhoto?.votes[currentUser.id] !== undefined;

  if (photos.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 text-center">
          <Camera className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">No hay fotos aún</h2>
          <p className="text-gray-600">Esperando a que alguien suba fotos...</p>
        </div>
      </div>
    );
  }

  if (currentUserProgress.isComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 text-center max-w-md w-full">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-4 rounded-full">
              <Heart className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">¡Votación Completa!</h2>
          <p className="text-gray-600 mb-6">
            Has votado todas las fotos. Esperando a que el resto del grupo termine...
          </p>
          
          <div className="space-y-3 text-sm">
            {sessionData.users.map(user => (
              <div key={user.id} className="flex items-center justify-between">
                <span className="text-gray-700">{user.name}</span>
                <div className={`w-3 h-3 rounded-full ${user.hasVotedRound1 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              </div>
            ))}
          </div>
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
            <h2 className="text-lg font-bold text-gray-800">Votación - Ronda {round}</h2>
            <span className="text-sm text-purple-600">
              {currentPhotoIndex + 1} de {photos.length}
            </span>
          </div>
          
          <div className="mb-2">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Tu progreso</span>
              <span>{currentUserProgress.percentage}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${currentUserProgress.percentage}%` }}
              ></div>
            </div>
          </div>
          
          <div className="text-xs text-gray-500 bg-purple-50 rounded-lg p-2">
            💡 Usa las flechas del teclado: ← Dislike, → Like, ↑↓ Navegar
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
                    alt="Photo to vote"
                    className="w-full h-96 object-cover"
                  />
                  {hasVotedOnCurrent && (
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <div className={`p-3 rounded-full ${currentPhoto.votes[currentUser.id] === 'like' ? 'bg-green-500' : 'bg-red-500'}`}>
                        {currentPhoto.votes[currentUser.id] === 'like' ? (
                          <Heart className="w-8 h-8 text-white fill-current" />
                        ) : (
                          <X className="w-8 h-8 text-white" />
                        )}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="p-4">
                  <p className="text-gray-600 text-sm">
                    Foto de: {sessionData.users.find(u => u.id === currentPhoto.uploadedBy)?.name || 'Usuario'}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center space-x-6 mb-6">
          <button
            onClick={() => currentPhoto && onVote(currentPhoto.id, 'dislike')}
            disabled={!canVote}
            className="bg-white p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <X className="w-8 h-8 text-red-500" />
          </button>
          
          <button
            onClick={() => currentPhoto && onVote(currentPhoto.id, 'like')}
            disabled={!canVote}
            className="bg-white p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Heart className="w-8 h-8 text-pink-500" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          <button
            onClick={onPrevious}
            disabled={currentPhotoIndex === 0}
            className="bg-white/90 text-gray-600 py-2 px-4 rounded-xl font-medium shadow hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Anterior
          </button>
          
          {hasVotedOnCurrent && (
            <button
              onClick={onNext}
              disabled={currentPhotoIndex === photos.length - 1}
              className="bg-purple-500 text-white py-2 px-4 rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <SkipForward className="w-4 h-4 inline mr-1" />
              Siguiente
            </button>
          )}
        </div>

        {/* Users Status */}
        <div className="mt-6 bg-white/90 backdrop-blur-lg rounded-2xl p-4">
          <h4 className="font-medium text-gray-800 mb-3 flex items-center">
            <Users className="w-4 h-4 mr-2" />
            Estado del grupo
          </h4>
          <div className="space-y-2">
            {sessionData.users.map(user => (
              <div key={user.id} className="flex items-center justify-between">
                <span className="text-gray-700">{user.name}</span>
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full mr-2 ${user.hasVotedRound1 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                  <span className="text-xs text-gray-500">
                    {user.hasVotedRound1 ? 'Completado' : 'Votando...'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
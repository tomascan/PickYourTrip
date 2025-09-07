import React from 'react';
import { Users, Camera, Play, Clock, CheckCircle } from 'lucide-react';
import { SessionData, User } from '../types';

interface WaitingRoomProps {
  sessionData: SessionData;
  currentUser: User;
  onStartVoting: () => void;
}

export function WaitingRoom({ sessionData, currentUser, onStartVoting }: WaitingRoomProps) {
  const allUsersUploaded = sessionData.users.every(user => user.hasUploadedPhotos);
  const canStartVoting = currentUser.isLeader && allUsersUploaded && sessionData.photos.length > 0;

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-md mx-auto">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-6 mb-4">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-4 rounded-full">
                <Clock className="w-8 h-8 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Sala de Espera</h2>
            <p className="text-gray-600">Sesión: {sessionData.name}</p>
            <p className="text-sm text-purple-600 font-mono">Código: {sessionData.id}</p>
          </div>

          {/* Album Status */}
          <div className="bg-purple-50 rounded-2xl p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-purple-800">Álbum Común</h3>
              <Camera className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-purple-700">
              {sessionData.photos.length} {sessionData.photos.length === 1 ? 'foto subida' : 'fotos subidas'}
            </p>
          </div>

          {/* Users Status */}
          <div className="space-y-3 mb-6">
            <h3 className="font-semibold text-gray-800 flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Participantes ({sessionData.users.length})
            </h3>
            {sessionData.users.map(user => (
              <div key={user.id} className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
                <div className="flex items-center">
                  <span className="text-gray-700 font-medium">{user.name}</span>
                  {user.isLeader && (
                    <span className="ml-2 text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">
                      Líder
                    </span>
                  )}
                  {user.id === currentUser.id && (
                    <span className="ml-2 text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-full">
                      Tú
                    </span>
                  )}
                </div>
                <div className="flex items-center">
                  {user.hasUploadedPhotos ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <div className="w-5 h-5 border-2 border-gray-300 rounded-full animate-pulse"></div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Start Voting Button (Leader Only) */}
          {currentUser.isLeader && (
            <div className="space-y-4">
              {!allUsersUploaded && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                  <p className="text-yellow-800 text-sm text-center">
                    Esperando a que todos suban sus fotos...
                  </p>
                </div>
              )}
              
              <button
                onClick={onStartVoting}
                disabled={!canStartVoting}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-4 px-6 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                <Play className="w-5 h-5 inline mr-2" />
                Iniciar Votación
              </button>
            </div>
          )}

          {/* Non-leader waiting message */}
          {!currentUser.isLeader && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-blue-800 text-sm text-center">
                Esperando a que el líder inicie la votación...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
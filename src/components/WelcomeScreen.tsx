import React from 'react';
import { Camera, Users, Heart } from 'lucide-react';

interface WelcomeScreenProps {
  onCreateSession: () => void;
  onJoinSession: () => void;
}

export function WelcomeScreen({ onCreateSession, onJoinSession }: WelcomeScreenProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full text-center">
        <div className="mb-8">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <Camera className="w-16 h-16 text-pink-500" />
              <Heart className="w-6 h-6 text-red-500 absolute -top-1 -right-1" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">PhotoVote</h1>
          <p className="text-gray-600 leading-relaxed">
            Descubre las mejores fotos de tu viaje. Sube, vota y descarga las fotos favoritas del grupo.
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={onCreateSession}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
          >
            <Users className="w-5 h-5 inline mr-2" />
            Crear Sesión
          </button>
          
          <button
            onClick={onJoinSession}
            className="w-full bg-white text-purple-600 py-4 px-6 rounded-xl font-semibold text-lg border-2 border-purple-200 hover:border-purple-300 hover:bg-purple-50 transform hover:scale-105 transition-all duration-200"
          >
            Unirse a Sesión
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="flex justify-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center">
              <Camera className="w-4 h-4 mr-1" />
              Sube fotos
            </div>
            <div className="flex items-center">
              <Heart className="w-4 h-4 mr-1" />
              Vota favoritas
            </div>
            <div className="flex items-center">
              <Users className="w-4 h-4 mr-1" />
              Comparte resultados
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
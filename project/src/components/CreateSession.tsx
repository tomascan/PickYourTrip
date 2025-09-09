import { Users, Sparkles } from 'lucide-react';
//import { SessionData, User } from '../types';
//import { saveSession } from '../utils/storage';
//import { useSession } from '../context/SessionContext';
import { useState } from 'react';

interface CreateSessionProps {
  /** Función callback que se ejecuta cuando se crea una nueva sesión */
  onSessionCreated: (sessionName: string, userName: string) => void;
}

/**
 * Componente para crear una nueva sesión de PhotoVote.
 * Permite al usuario configurar el nombre de la sesión y convertirse en el líder del grupo.
 * 
 * @param {CreateSessionProps} props - Las propiedades del componente
 * @returns {JSX.Element} El componente de interfaz para crear una sesión
 */
export function CreateSession({ onSessionCreated }: CreateSessionProps) {
  const [sessionName, setSessionName] = useState('');
  const [userName, setUserName] = useState('');

  /**
   * Genera un código único de 6 caracteres para identificar la sesión.
   * Utiliza caracteres alfanuméricos en mayúsculas para facilitar el intercambio.
   * 
   * @returns {string} Código único de sesión (ej: 'ABC123')
   */
  const handleCreateSession = () => {
    if (!sessionName.trim() || !userName.trim()) return;
    onSessionCreated(sessionName, userName);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-pink-500 to-purple-600 p-4 rounded-full">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Crear Sesión</h2>
          <p className="text-gray-600">Configura una nueva sesión para tu grupo</p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nombre de la sesión
            </label>
            <input
              type="text"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="ej. Viaje a París 2024"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tu nombre
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="ej. María"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
            />
          </div>

          <button
            onClick={handleCreateSession}
            disabled={!sessionName.trim() || !userName.trim()}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Users className="w-5 h-5 inline mr-2" />
            Crear Sesión
          </button>
        </div>

        <div className="mt-6 p-4 bg-purple-50 rounded-xl">
          <p className="text-sm text-purple-700 text-center">
            Se generará un código único para que tus amigos se unan a la sesión
          </p>
        </div>
      </div>
    </div>
  );
}
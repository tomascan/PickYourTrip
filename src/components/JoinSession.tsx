import { useState } from 'react';
import { Users, AlertCircle } from 'lucide-react';
import { SessionData, User } from '../types';

interface JoinSessionProps {
  onSessionJoined: (session: SessionData, user: User) => void;
}

export function JoinSession({ onSessionJoined }: JoinSessionProps) {
  const [sessionCode, setSessionCode] = useState('');
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');

  const handleJoinSession = () => {
    if (!sessionCode.trim() || !userName.trim()) return;

    // For demo purposes, we'll simulate finding a session
    // In a real app, this would query a database
    const savedSession = localStorage.getItem('photoVoteSession');
    
    if (!savedSession) {
      setError('Sesión no encontrada. Verifica el código.');
      return;
    }

    const session: SessionData = JSON.parse(savedSession);
    
    if (session.id !== sessionCode.trim().toUpperCase()) {
      setError('Código de sesión incorrecto.');
      return;
    }

    // Check if user already exists
    const existingUser = session.users.find(u => u.name.toLowerCase() === userName.trim().toLowerCase());
    if (existingUser) {
      setError('Ya existe un usuario con ese nombre en la sesión.');
      return;
    }

    const userId = Math.random().toString(36).substring(2, 15);
    const user: User = {
        id: userId,
        name: userName.trim(),
        isLeader: false,
        hasUploadedPhotos: false,
        hasVotedRound1: false,
        hasVotedRound2: false,
        ultraLikesRemaining: 10,
        hasVoted: undefined
    };

    const updatedSession = {
      ...session,
      users: [...session.users, user]
    };

    onSessionJoined(updatedSession, user);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-4 rounded-full">
              <Users className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Unirse a Sesión</h2>
          <p className="text-gray-600">Ingresa el código para unirte al grupo</p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Código de sesión
            </label>
            <input
              type="text"
              value={sessionCode}
              onChange={(e) => {
                setSessionCode(e.target.value.toUpperCase());
                setError('');
              }}
              placeholder="ej. ABC123"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-center text-lg font-mono"
              maxLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tu nombre
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => {
                setUserName(e.target.value);
                setError('');
              }}
              placeholder="ej. Carlos"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
            />
          </div>

          {error && (
            <div className="flex items-center p-3 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <span className="text-red-700 text-sm">{error}</span>
            </div>
          )}

          <button
            onClick={handleJoinSession}
            disabled={!sessionCode.trim() || !userName.trim()}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            Unirse al Grupo
          </button>
        </div>
      </div>
    </div>
  );
}
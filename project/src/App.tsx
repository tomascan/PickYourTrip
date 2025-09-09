import React, { useEffect } from 'react';
import { WelcomeScreen } from './components/WelcomeScreen';
import { CreateSession } from './components/CreateSession';
import { JoinSession } from './components/JoinSession';
import { PhotoUpload } from './components/PhotoUpload';
import { VotingContainer } from './components/containers/VotingContainer';
import { RescuePhase } from './components/RescuePhase';
import { useSession } from './context/SessionContext';

// Lazy load Results component to avoid loading JSZip at startup
const Results = React.lazy(() => import('./components/Results'));

export type AppState = 'welcome' | 'create' | 'join' | 'upload' | 'voting-round1' | 'rescue-phase' | 'results';

/**
 * Componente principal de la aplicación PhotoVote.
 * Utiliza el contexto centralizado para manejar el estado global.
 * 
 * @returns {JSX.Element} La aplicación completa de PhotoVote
 */
function App() {
  const { state, actions } = useSession();
  const [currentState, setCurrentState] = React.useState<AppState>('welcome');

  /**
   * Determina el estado de navegación basado en la fase de la sesión.
   */
  useEffect(() => {
    // Si estamos cargando, no hacer nada
    if (state.isLoading) return;

    // Si no hay sesión ni usuario, ir a welcome
    if (!state.sessionData || !state.currentUser) {
      setCurrentState('welcome');
      return;
    }

    // Determinar estado basado en la fase de la sesión
    switch (state.sessionData.phase) {
      case 'setup':
        setCurrentState('upload');
        break;
      case 'upload':
        setCurrentState('upload');
        break;
      case 'voting-round1':
        setCurrentState('voting-round1');
        break;
      case 'rescue-phase':
        setCurrentState('rescue-phase');
        break;
      case 'completed':
        setCurrentState('results');
        break;
      default:
        setCurrentState('upload');
    }
  }, [state.sessionData, state.currentUser, state.isLoading]);

  /**
   * Maneja la creación de una nueva sesión.
   */
  const handleSessionCreated = (sessionName: string, userName: string) => {
    actions.createSession(sessionName, userName);
    setCurrentState('upload');
  };

  /**
   * Maneja cuando un usuario se une a una sesión.
   */
  const handleSessionJoined = async (sessionCode: string, userName: string) => {
    const success = await actions.joinSession(sessionCode, userName);
    if (success) {
      setCurrentState('upload');
    }
    return success;
  };

  /**
   * Reinicia la aplicación.
   */
  const handleReset = () => {
    actions.reset();
    setCurrentState('welcome');
  };

  if (state.isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 flex items-center justify-center">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500">
      {currentState === 'welcome' && (
        <WelcomeScreen 
          onCreateSession={() => setCurrentState('create')}
          onJoinSession={() => setCurrentState('join')}
        />
      )}
      
      {currentState === 'create' && (
        <CreateSession 
          onSessionCreated={handleSessionCreated}
        />
      )}
      
      {currentState === 'join' && (
        <JoinSession 
          onSessionJoined={handleSessionJoined}
        />
      )}
      
      {currentState === 'upload' && state.sessionData && state.currentUser && (
        <PhotoUpload 
          sessionData={state.sessionData}
          currentUser={state.currentUser}
        />
      )}
      
      {currentState === 'voting-round1' && state.sessionData && state.currentUser && (
        <VotingContainer round={1} />
      )}

      {currentState === 'rescue-phase' && state.sessionData && state.currentUser && (
        <RescuePhase 
          sessionData={state.sessionData}
          currentUser={state.currentUser}
          onUltraLike={actions.ultraLike}
          onFinishRescue={() => actions.finishRescue()}
        />
      )}
      
      {currentState === 'results' && state.sessionData && (
        <React.Suspense fallback={
          <div className="min-h-screen bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 flex items-center justify-center">
            <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Preparando resultados...</p>
            </div>
          </div>
        }>
          <Results 
            sessionData={state.sessionData}
            onStartOver={handleReset}
          />
        </React.Suspense>
      )}
    </div>
  );
}

export default App;
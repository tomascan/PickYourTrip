import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { SessionData, User, Photo } from '../types';
import { generateUserId, generateSessionId, generatePhotoId } from '../utils/ids';
import { 
  getCurrentSession, 
  updateSession, 
  clearCurrentUserSession,
  saveCurrentUser,
  getCurrentUser,
  saveSession,
  loadSession
} from '../utils/storage';
import { 
  getSelectedPhotos, 
  getRejectedPhotos, 
  haveAllUsersVoted,
  haveAllUsersFinishedRescue 
} from '../services/votingLogic';

/**
 * Tipos de acciones disponibles para el reducer de sesión.
 * Cada acción representa una operación específica que puede modificar el estado.
 */
export type SessionAction =
  | { type: 'SET_SESSION'; payload: SessionData }
  | { type: 'SET_USER'; payload: User }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'ADD_PHOTOS'; payload: Photo[] }
  | { type: 'UPDATE_VOTE'; payload: { photoId: string; userId: string; vote: 'like' | 'dislike' } }
  | { type: 'UPDATE_ULTRA_LIKE'; payload: { photoId: string; userId: string } }
  | { type: 'SET_PHASE'; payload: SessionData['phase'] }
  | { type: 'FINISH_USER_RESCUE'; payload: string }
  | { type: 'RESET_SESSION' }
  | { type: 'LOAD_SAVED_SESSION' };

/**
 * Estado global de la aplicación que incluye tanto la sesión como el usuario actual.
 * Este estado es compartido por todos los componentes a través del Context.
 */
export interface SessionState {
  /** Datos completos de la sesión actual (null si no hay sesión activa) */
  sessionData: SessionData | null;
  /** Usuario actual que está usando la aplicación (null si no está autenticado) */
  currentUser: User | null;
  /** Indica si el estado está siendo cargado desde el almacenamiento local */
  isLoading: boolean;
}

/**
 * Interfaz del contexto que define las funciones disponibles para los componentes.
 * Proporciona tanto el estado como las acciones para modificarlo.
 */
interface SessionContextType {
  /** Estado actual de la sesión y usuario */
  state: SessionState;
  /** Función para ejecutar acciones que modifican el estado */
  dispatch: React.Dispatch<SessionAction>;
  /** Funciones de conveniencia para operaciones comunes */
  actions: {
    /** Crea una nueva sesión con el usuario como líder */
    createSession: (sessionName: string, userName: string) => void;
    /** Se une a una sesión existente */
    joinSession: (sessionId: string, userName: string) => Promise<boolean>;
    /** Establece una nueva sesión y usuario */
    setSession: (session: SessionData, user: User) => void;
    /** Añade un usuario a la sesión actual */
    addUser: (user: User) => void;
    /** Añade fotos subidas por el usuario actual */
    addPhotos: (photos: Photo[]) => void;
    /** Registra un voto en la primera ronda */
    vote: (photoId: string, vote: 'like' | 'dislike') => void;
    /** Usa un UltraLike en la fase de rescate */
    ultraLike: (photoId: string) => void;
    /** Cambia la fase de la sesión */
    setPhase: (phase: SessionData['phase']) => void;
    /** Marca al usuario actual como terminado en la fase de rescate */
    finishRescue: () => void;
    /** Reinicia completamente la aplicación */
    reset: () => void;
  };
}

/**
 * Estado inicial de la aplicación cuando no hay sesión activa.
 */
const initialState: SessionState = {
  sessionData: null,
  currentUser: null,
  isLoading: true
};

/**
 * Reducer principal que maneja todas las actualizaciones del estado de la sesión.
 * Implementa la lógica de negocio para cada tipo de acción.
 * 
 * @param {SessionState} state - Estado actual de la aplicación
 * @param {SessionAction} action - Acción a ejecutar con sus datos
 * @returns {SessionState} Nuevo estado después de aplicar la acción
 */
function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'LOAD_SAVED_SESSION': {
      // Cargar sesión y usuario guardados desde storage
      const savedUserResult = getCurrentUser();
      const savedSessionResult = getCurrentSession();

      if (savedUserResult.success && savedUserResult.data && 
          savedSessionResult.success && savedSessionResult.data) {
        // Asegurar que users siempre sea un array
        const sessionData = {
          ...savedSessionResult.data,
          users: savedSessionResult.data.users || []
        };
        
        return {
          sessionData: sessionData,
          currentUser: savedUserResult.data,
          isLoading: false
        };
      }

      return {
        ...state,
        isLoading: false
      };
    }

    case 'SET_SESSION': {
      return {
        ...state,
        sessionData: action.payload,
        isLoading: false
      };
    }

    case 'SET_USER': {
      return {
        ...state,
        currentUser: action.payload
      };
    }

    case 'ADD_USER': {
      if (!state.sessionData) return state;
      
      const updatedSession = {
        ...state.sessionData,
        users: [...state.sessionData.users, action.payload]
      };
      
      return {
        ...state,
        sessionData: updatedSession
      };
    }

    case 'ADD_PHOTOS': {
      if (!state.sessionData || !state.currentUser) return state;
      
      // Marcar al usuario actual como que ya subió fotos
      const updatedUsers = state.sessionData.users.map(u => 
        u.id === state.currentUser!.id ? { ...u, hasUploadedPhotos: true } : u
      );

      // Verificar si todos los usuarios han subido fotos
      const allUsersUploaded = updatedUsers.every(user => user.hasUploadedPhotos);

      const updatedSession = {
        ...state.sessionData,
        photos: [...state.sessionData.photos, ...action.payload],
        users: updatedUsers,
        phase: allUsersUploaded ? 'voting-round1' as const : 'upload' as const
      };
      
      // Actualizar el usuario actual en el estado
      const updatedCurrentUser = updatedUsers.find(u => u.id === state.currentUser!.id);
      
      return {
        ...state,
        sessionData: updatedSession,
        currentUser: updatedCurrentUser || state.currentUser
      };
    }

    case 'UPDATE_VOTE': {
      if (!state.sessionData) return state;
      
      const { photoId, userId, vote } = action.payload;
      
      // Actualizar los votos de las fotos
      const updatedPhotos = state.sessionData.photos.map(photo => {
        if (photo.id === photoId) {
          const newVotes = { ...photo.votes };
          newVotes[userId] = vote;
          const likeCount = Object.values(newVotes).filter(v => v === 'like').length;
          return { ...photo, votes: newVotes, likeCount };
        }
        return photo;
      });

      // Verificar si el usuario ha votado todas las fotos
      const userVotedAll = updatedPhotos.every(photo => 
        photo.votes[userId] !== undefined
      );

      // Actualizar el estado de votación del usuario
      const updatedUsers = state.sessionData.users.map(user => 
        user.id === userId 
          ? { ...user, hasVotedRound1: userVotedAll }
          : user
      );

      // Verificar si todos los usuarios han votado
      const allUsersVoted = updatedUsers.every(user => user.hasVotedRound1);

      let newPhase = state.sessionData.phase;

      if (allUsersVoted) {
        newPhase = 'rescue-phase';
      }

      const updatedSession = {
        ...state.sessionData,
        photos: updatedPhotos,
        users: updatedUsers,
        phase: newPhase
      };
      
      return {
        ...state,
        sessionData: updatedSession
      };
    }

    case 'UPDATE_ULTRA_LIKE': {
      if (!state.sessionData) return state;
      
      const { photoId, userId } = action.payload;
      const user = state.sessionData.users.find(u => u.id === userId);
      
      // Verificar que el usuario tenga UltraLikes disponibles
      if (!user || user.ultraLikesRemaining <= 0) return state;

      // Actualizar las fotos con el nuevo UltraLike
      const updatedPhotos = state.sessionData.photos.map(photo => {
        if (photo.id === photoId) {
          return { ...photo, ultraLikes: [...photo.ultraLikes, userId] };
        }
        return photo;
      });

      // Reducir los UltraLikes disponibles del usuario
      const updatedUsers = state.sessionData.users.map(user => 
        user.id === userId 
          ? { ...user, ultraLikesRemaining: user.ultraLikesRemaining - 1 }
          : user
      );

      // Obtener las fotos rechazadas usando la función utilitaria
      const rejectedPhotos = getRejectedPhotos(updatedPhotos, state.sessionData.users.length);
      const photoToMove = rejectedPhotos.find(p => p.id === photoId);

      // Verificar si todos han terminado la fase de rescate
      const allUsersFinishedRescue = haveAllUsersFinishedRescue(updatedUsers);

      const updatedSession = {
        ...state.sessionData,
        photos: updatedPhotos,
        users: updatedUsers,
        phase: allUsersFinishedRescue ? 'completed' : state.sessionData.phase
      };
      
      return {
        ...state,
        sessionData: updatedSession
      };
    }

    case 'SET_PHASE': {
      if (!state.sessionData) return state;
      
      return {
        ...state,
        sessionData: {
          ...state.sessionData,
          phase: action.payload
        }
      };
    }

    case 'FINISH_USER_RESCUE': {
      if (!state.sessionData) return state;
      
      const updatedUsers = state.sessionData.users.map(user => 
        user.id === action.payload 
          ? { ...user, hasVotedRound2: true }
          : user
      );

      // Verificar si todos han terminado la fase de rescate
      const allUsersFinishedRescue = haveAllUsersFinishedRescue(updatedUsers);

      const updatedSession = {
        ...state.sessionData,
        users: updatedUsers,
        phase: allUsersFinishedRescue ? 'completed' as const : state.sessionData.phase
      };
      
      return {
        ...state,
        sessionData: updatedSession
      };
    }

    case 'RESET_SESSION': {
      // Limpiar completamente el estado y el almacenamiento
      const result = clearCurrentUserSession();
      if (!result.success) {
        console.error('Error limpiando sesión:', result.error);
      }
      
      return {
        sessionData: null,
        currentUser: null,
        isLoading: false
      };
    }

    default:
      return state;
  }
}

// Crear el contexto con valor por defecto
const SessionContext = createContext<SessionContextType | undefined>(undefined);

/**
 * Props para el componente SessionProvider.
 */
interface SessionProviderProps {
  /** Componentes hijos que tendrán acceso al contexto de sesión */
  children: ReactNode;
}

/**
 * Proveedor del contexto de sesión que envuelve la aplicación.
 * Proporciona el estado global y las acciones a todos los componentes hijos.
 * 
 * @param {SessionProviderProps} props - Props del componente
 * @returns {JSX.Element} Proveedor del contexto con funciones de conveniencia
 */
export function SessionProvider({ children }: SessionProviderProps) {
  const [state, dispatch] = useReducer(sessionReducer, initialState);

  /**
   * Efecto para cargar la sesión guardada cuando se monta el componente.
   * Recupera datos del localStorage para mantener la continuidad entre recargas.
   */
  useEffect(() => {
    // Solo cargar sesión guardada si no hay una sesión activa
    if (!state.sessionData && !state.currentUser) {
      dispatch({ type: 'LOAD_SAVED_SESSION' });
    }
  }, []);

  /**
   * Efecto para guardar automáticamente los datos del usuario cuando cambian.
   * Mantiene la persistencia de datos entre recargas de página.
   */
  useEffect(() => {
    if (state.currentUser) {
      const result = saveCurrentUser(state.currentUser);
      if (!result.success) {
        console.error('Error guardando usuario:', result.error);
      }
    }
  }, [state.currentUser]);

  /**
   * Efecto para sincronizar automáticamente los cambios de sesión con el almacenamiento global.
   * Permite que otros usuarios vean las actualizaciones en tiempo real.
   */
  useEffect(() => {
    if (state.sessionData) {
      const result = updateSession(state.sessionData);
      if (!result.success) {
        // Si es error de cuota, mostrar mensaje más amigable
        if (result.error?.includes('Almacenamiento lleno')) {
          console.warn('Almacenamiento lleno - considera usar menos fotos o fotos más pequeñas');
          // No bloquear la aplicación, solo advertir
        } else {
          console.error('Error actualizando sesión:', result.error);
        }
      }
    }
  }, [state.sessionData]);

  /**
   * Funciones de conveniencia que encapsulan las acciones más comunes.
   * Simplifican el uso del contexto desde los componentes.
   */
  const actions = {
    /**
     * Crea una nueva sesión con el usuario como líder.
     * 
     * @param {string} sessionName - Nombre de la sesión
     * @param {string} userName - Nombre del usuario que crea la sesión
     */
    createSession: (sessionName: string, userName: string) => {
      const sessionId = generateSessionId();
      const leaderId = generateUserId();
      
      const leader: User = {
        id: leaderId,
        name: userName,
        isLeader: true,
        hasUploadedPhotos: false,
        hasVotedRound1: false,
        hasVotedRound2: false,
        ultraLikesRemaining: 3,
        hasVoted: false
      };

      const newSession: SessionData = {
        id: sessionId,
        name: sessionName,
        users: [leader],
        photos: [],
        phase: 'upload',
        createdAt: new Date().toISOString()
      };

      const result = saveSession(newSession);
      if (result.success) {
        dispatch({ type: 'SET_SESSION', payload: newSession });
        dispatch({ type: 'SET_USER', payload: leader });
      } else {
        console.error('Error creando sesión:', result.error);
      }
    },

    /**
     * Se une a una sesión existente.
     * 
     * @param {string} sessionId - ID de la sesión a la que unirse
     * @param {string} userName - Nombre del usuario que se une
     */
    joinSession: async (sessionId: string, userName: string) => {
      const sessionResult = loadSession(sessionId);
      if (!sessionResult.success || !sessionResult.data) {
        console.error('Error cargando sesión:', sessionResult.error);
        return false;
      }

      const session = sessionResult.data;

      const userId = generateUserId();
      const newUser: User = {
        id: userId,
        name: userName,
        isLeader: false,
        hasUploadedPhotos: false,
        hasVotedRound1: false,
        hasVotedRound2: false,
        ultraLikesRemaining: 3,
        hasVoted: false
      };

      const updatedSession = {
        ...session,
        users: [...session.users, newUser]
      };

      const result = updateSession(updatedSession);
      if (result.success) {
        dispatch({ type: 'SET_SESSION', payload: updatedSession });
        dispatch({ type: 'SET_USER', payload: newUser });
        return true;
      } else {
        console.error('Error uniéndose a sesión:', result.error);
        return false;
      }
    },

    /**
     * Establece una nueva sesión y usuario actual.
     * 
     * @param {SessionData} session - Datos de la sesión
     * @param {User} user - Usuario que se conecta a la sesión
     */
    setSession: (session: SessionData, user: User) => {
      dispatch({ type: 'SET_SESSION', payload: session });
      dispatch({ type: 'SET_USER', payload: user });
    },

    /**
     * Añade un nuevo usuario a la sesión actual.
     * 
     * @param {User} user - Usuario que se une a la sesión
     */
    addUser: (user: User) => {
      dispatch({ type: 'ADD_USER', payload: user });
    },

    /**
     * Añade fotos subidas por el usuario actual a la sesión.
     * 
     * @param {Photo[]} photos - Array de fotos a añadir
     */
    addPhotos: (photos: Photo[]) => {
      dispatch({ type: 'ADD_PHOTOS', payload: photos });
    },

    /**
     * Registra un voto del usuario actual en una foto.
     * 
     * @param {string} photoId - ID de la foto votada
     * @param {'like' | 'dislike'} vote - Tipo de voto
     */
    vote: (photoId: string, vote: 'like' | 'dislike') => {
      if (state.currentUser) {
        dispatch({ 
          type: 'UPDATE_VOTE', 
          payload: { photoId, userId: state.currentUser.id, vote } 
        });
      }
    },

    /**
     * Usa un UltraLike del usuario actual en una foto rechazada.
     * 
     * @param {string} photoId - ID de la foto a rescatar
     */
    ultraLike: (photoId: string) => {
      if (state.currentUser) {
        dispatch({ 
          type: 'UPDATE_ULTRA_LIKE', 
          payload: { photoId, userId: state.currentUser.id } 
        });
      }
    },

    /**
     * Cambia la fase actual de la sesión.
     * 
     * @param {SessionData['phase']} phase - Nueva fase de la sesión
     */
    setPhase: (phase: SessionData['phase']) => {
      dispatch({ type: 'SET_PHASE', payload: phase });
    },

    /**
     * Marca al usuario actual como terminado en la fase de rescate.
     */
    finishRescue: () => {
      if (state.currentUser) {
        dispatch({ type: 'FINISH_USER_RESCUE', payload: state.currentUser.id });
      }
    },

    /**
     * Reinicia completamente la aplicación, limpiando todos los datos.
     */
    reset: () => {
      dispatch({ type: 'RESET_SESSION' });
    }
  };

  return (
    <SessionContext.Provider value={{ state, dispatch, actions }}>
      {children}
    </SessionContext.Provider>
  );
}

/**
 * Hook personalizado para acceder al contexto de sesión.
 * Proporciona una interfaz limpia para usar el estado y acciones de la sesión.
 * 
 * @returns {SessionContextType} Estado y acciones de la sesión
 * @throws {Error} Si se usa fuera del SessionProvider
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { state, actions } = useSession();
 *   
 *   const handleVote = (photoId: string) => {
 *     actions.vote(photoId, 'like');
 *   };
 *   
 *   return <div>{state.sessionData?.name}</div>;
 * }
 * ```
 */
export function useSession(): SessionContextType {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
/**
 * @fileoverview Hook personalizado para manejar la lógica de votación
 */

import { useState, useMemo } from 'react';
import { useSession } from '../context/SessionContext';
import { 
  getSelectedPhotos, 
  getRejectedPhotos, 
  getUserVotingProgress,
  hasUserVotedAll,
  haveAllUsersVoted
} from '../services/votingLogic';

/**
 * Hook personalizado para manejar la votación de fotos.
 * Proporciona estado derivado y funciones de conveniencia.
 */
export function useVoting() {
  const { state, actions } = useSession();
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  // Estado derivado calculado dinámicamente
  const derivedState = useMemo(() => {
    if (!state.sessionData || !state.currentUser) {
      return {
        selectedPhotos: [],
        rejectedPhotos: [],
        currentUserProgress: { votedCount: 0, totalCount: 0, percentage: 0, isComplete: false },
        allUsersVoted: false,
        canVote: false
      };
    }

    const selectedPhotos = getSelectedPhotos(state.sessionData.photos, state.sessionData.users.length);
    const rejectedPhotos = getRejectedPhotos(state.sessionData.photos, state.sessionData.users.length);
    const currentUserProgress = getUserVotingProgress(state.currentUser, state.sessionData.photos);
    const allUsersVoted = haveAllUsersVoted(state.sessionData.users, state.sessionData.photos);
    
    const currentPhoto = state.sessionData.photos[currentPhotoIndex];
    const canVote = currentPhoto && !currentPhoto.votes[state.currentUser.id] && !isAnimating;

    return {
      selectedPhotos,
      rejectedPhotos,
      currentUserProgress,
      allUsersVoted,
      canVote,
      currentPhoto
    };
  }, [state.sessionData, state.currentUser, currentPhotoIndex, isAnimating]);

  /**
   * Maneja el voto con animación.
   */
  const handleVote = (photoId: string, vote: 'like' | 'dislike') => {
    if (!derivedState.canVote) return;

    setIsAnimating(true);
    actions.vote(photoId, vote);

    setTimeout(() => {
      setIsAnimating(false);
      if (state.sessionData && currentPhotoIndex < state.sessionData.photos.length - 1) {
        setCurrentPhotoIndex(prev => prev + 1);
      }
    }, 300);
  };

  /**
   * Navega a la siguiente foto.
   */
  const goToNextPhoto = () => {
    if (state.sessionData && currentPhotoIndex < state.sessionData.photos.length - 1) {
      setCurrentPhotoIndex(prev => prev + 1);
    }
  };

  /**
   * Navega a la foto anterior.
   */
  const goToPreviousPhoto = () => {
    if (currentPhotoIndex > 0) {
      setCurrentPhotoIndex(prev => prev - 1);
    }
  };

  return {
    // Estado
    currentPhotoIndex,
    isAnimating,
    ...derivedState,
    
    // Acciones
    handleVote,
    goToNextPhoto,
    goToPreviousPhoto,
    setCurrentPhotoIndex,
    
    // Estado de la sesión
    sessionData: state.sessionData,
    currentUser: state.currentUser,
    isLoading: state.isLoading
  };
}
/**
 * @fileoverview Container component para la votación
 */
import { VotingInterface } from '../presentational/VotingInterface';
import { useVoting } from '../../hooks/useVoting';
import { useKeyboardNav } from '../../hooks/useKeyboardNav';

interface VotingContainerProps {
  round: number;
}

/**
 * Container que maneja la lógica de votación y conecta con el estado global.
 */
export function VotingContainer({ round }: VotingContainerProps) {
  const voting = useVoting();

  // Configurar navegación por teclado
  useKeyboardNav({
    onLike: () => voting.currentPhoto && voting.handleVote(voting.currentPhoto.id, 'like'),
    onDislike: () => voting.currentPhoto && voting.handleVote(voting.currentPhoto.id, 'dislike'),
    onNext: voting.goToNextPhoto,
    onPrevious: voting.goToPreviousPhoto,
    enabled: !voting.isLoading && !!voting.sessionData
  });

  if (voting.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!voting.sessionData || !voting.currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 text-center">
          <p className="text-gray-600">Error: No se encontró la sesión</p>
        </div>
      </div>
    );
  }

  return (
    <VotingInterface
      sessionData={voting.sessionData}
      currentUser={voting.currentUser}
      currentPhotoIndex={voting.currentPhotoIndex}
      isAnimating={voting.isAnimating}
      currentUserProgress={voting.currentUserProgress}
      allUsersVoted={voting.allUsersVoted}
      canVote={voting.canVote}
      currentPhoto={voting.currentPhoto}
      round={round}
      onVote={voting.handleVote}
      onNext={voting.goToNextPhoto}
      onPrevious={voting.goToPreviousPhoto}
    />
  );
}
export interface User {
  id: string;
  name: string;
  isLeader: boolean;
  hasUploadedPhotos: boolean;
  hasVoted: boolean;
  hasVotedRound1: boolean;
  hasVotedRound2: boolean;
  ultraLikesRemaining: number;
}

export interface Photo {
  id: string;
  url: string;
  uploadedBy: string;
  votes: Record<string, 'like' | 'dislike'>;
  likeCount: number;
  ultraLikes: string[]; // Array of user IDs who gave ultraLike
}

/**
 * Fases posibles de una sesión de PhotoVote.
 * Cada fase representa un estado específico del flujo de la aplicación.
 */
export type Phase = 'setup' | 'upload' | 'voting-round1' | 'rescue-phase' | 'completed';

/**
 * Progreso de votación derivado del estado actual.
 * Se calcula automáticamente basándose en los votos existentes.
 */
export interface VotingProgress {
  /** IDs de usuarios que han completado la votación actual */
  completedUserIds: string[];
  /** Porcentaje de usuarios que han completado la votación (0-100) */
  completionPercentage: number;
  /** Indica si todos los usuarios han completado la votación */
  allUsersCompleted: boolean;
}

/**
 * Datos principales de una sesión de PhotoVote.
 * Contiene toda la información necesaria para el funcionamiento de la aplicación.
 */
export interface SessionData {
  id: string;
  name: string;
  users: User[];
  photos: Photo[];
  phase: Phase;
  createdAt: string;
}
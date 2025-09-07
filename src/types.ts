export interface User {
  hasVoted: any;
  id: string;
  name: string;
  isLeader: boolean;
  hasUploadedPhotos: boolean;
  hasVotedRound1: boolean;
  hasVotedRound2: boolean;
  ultraLikesRemaining: number;
}

export interface Photo {
  id: string;
  url: string;
  uploadedBy: string;
  votes: Record<string, 'like' | 'dislike'>;
  ultraLikes: string[]; // Array of user IDs who gave ultraLike
  likeCount: number;
  isSelected: boolean;
}

export interface SessionData {
  allUsersVoted: any;
  id: string;
  name: string;
  users: User[];
  photos: Photo[];
  phase: 'setup' | 'upload' | 'voting-round1' | 'rescue-phase' | 'completed';
  selectedPhotos: Photo[];
  rejectedPhotos: Photo[];
}
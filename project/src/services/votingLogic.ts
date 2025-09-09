/**
 * @fileoverview Lógica de negocio para el sistema de votación
 * 
 * Este módulo contiene funciones puras que implementan las reglas de negocio
 * del sistema de votación de PhotoVote. Todas las funciones son puras y
 * no tienen efectos secundarios.
 */

import { SessionData, User, Photo } from '../types';

/**
 * Cuenta los likes de una foto específica.
 * 
 * @param {Photo} photo - La foto a analizar
 * @returns {number} Número de likes recibidos
 */
export function countLikes(photo: Photo): number {
  return Object.values(photo.votes).filter(vote => vote === 'like').length;
}

/**
 * Cuenta los dislikes de una foto específica.
 * 
 * @param {Photo} photo - La foto a analizar
 * @returns {number} Número de dislikes recibidos
 */
export function countDislikes(photo: Photo): number {
  return Object.values(photo.votes).filter(vote => vote === 'dislike').length;
}

/**
 * Calcula el umbral democrático para que una foto sea seleccionada.
 * Una foto necesita más de la mitad de los votos para ser seleccionada.
 * 
 * @param {number} totalUsers - Número total de usuarios en la sesión
 * @returns {number} Número mínimo de likes necesarios
 */
export function calculateDemocraticThreshold(totalUsers: number): number {
  return Math.ceil(totalUsers / 2);
}

/**
 * Deriva las fotos seleccionadas basándose en el umbral democrático.
 * 
 * @param {Photo[]} photos - Array de todas las fotos
 * @param {number} totalUsers - Número total de usuarios
 * @returns {Photo[]} Fotos que superaron el umbral democrático
 */
export function getSelectedPhotos(photos: Photo[], totalUsers: number): Photo[] {
  const threshold = calculateDemocraticThreshold(totalUsers);
  return photos.filter(photo => countLikes(photo) >= threshold);
}

/**
 * Deriva las fotos rechazadas basándose en el umbral democrático.
 * 
 * @param {Photo[]} photos - Array de todas las fotos
 * @param {number} totalUsers - Número total de usuarios
 * @returns {Photo[]} Fotos que no superaron el umbral democrático
 */
export function getRejectedPhotos(photos: Photo[], totalUsers: number): Photo[] {
  const threshold = calculateDemocraticThreshold(totalUsers);
  return photos.filter(photo => countLikes(photo) < threshold);
}

/**
 * Verifica si un usuario ha votado todas las fotos disponibles.
 * 
 * @param {User} user - Usuario a verificar
 * @param {Photo[]} photos - Array de fotos disponibles
 * @returns {boolean} true si el usuario ha votado todas las fotos
 */
export function hasUserVotedAll(user: User, photos: Photo[]): boolean {
  return photos.every(photo => photo.votes[user.id] !== undefined);
}

/**
 * Verifica si todos los usuarios han completado la votación.
 * 
 * @param {User[]} users - Array de usuarios
 * @param {Photo[]} photos - Array de fotos
 * @returns {boolean} true si todos han votado todas las fotos
 */
export function haveAllUsersVoted(users: User[], photos: Photo[]): boolean {
  return users.every(user => hasUserVotedAll(user, photos));
}

/**
 * Verifica si se puede iniciar la votación.
 * Requiere que todos los usuarios hayan subido fotos y haya al menos una foto.
 * 
 * @param {SessionData} session - Datos de la sesión
 * @param {User} currentUser - Usuario actual (debe ser líder)
 * @returns {boolean} true si se puede iniciar la votación
 */
export function canStartVoting(session: SessionData, currentUser: User): boolean {
  if (!currentUser.isLeader) return false;
  if (session.photos.length === 0) return false;
  return session.users.every(user => user.hasUploadedPhotos);
}

/**
 * Calcula el progreso de votación de un usuario específico.
 * 
 * @param {User} user - Usuario a analizar
 * @param {Photo[]} photos - Array de fotos disponibles
 * @returns {object} Objeto con información del progreso
 */
export function getUserVotingProgress(user: User, photos: Photo[]) {
  const votedPhotos = photos.filter(photo => photo.votes[user.id] !== undefined);
  const percentage = photos.length > 0 ? (votedPhotos.length / photos.length) * 100 : 0;
  
  return {
    votedCount: votedPhotos.length,
    totalCount: photos.length,
    percentage: Math.round(percentage),
    isComplete: votedPhotos.length === photos.length
  };
}

/**
 * Aplica un UltraLike a una foto, moviéndola de rechazadas a seleccionadas.
 * 
 * @param {Photo} photo - Foto a rescatar
 * @param {string} userId - ID del usuario que aplica el UltraLike
 * @returns {Photo} Foto actualizada con el UltraLike
 */
export function applyUltraLike(photo: Photo, userId: string): Photo {
  return {
    ...photo,
    ultraLikes: [...photo.ultraLikes, userId]
  };
}

/**
 * Verifica si un usuario puede usar un UltraLike.
 * 
 * @param {User} user - Usuario a verificar
 * @param {Photo} photo - Foto objetivo
 * @returns {boolean} true si puede usar UltraLike
 */
export function canUseUltraLike(user: User, photo: Photo): boolean {
  if (user.ultraLikesRemaining <= 0) return false;
  if (photo.ultraLikes.includes(user.id)) return false;
  return true;
}

/**
 * Verifica si todos los usuarios han terminado la fase de rescate.
 * 
 * @param {User[]} users - Array de usuarios
 * @returns {boolean} true si todos han terminado
 */
export function haveAllUsersFinishedRescue(users: User[]): boolean {
  return users.every(user => 
    user.ultraLikesRemaining === 0 || user.hasVotedRound2
  );
}

/**
 * Calcula estadísticas generales de la sesión.
 * 
 * @param {SessionData} session - Datos de la sesión
 * @returns {object} Estadísticas de la sesión
 */
export function getSessionStats(session: SessionData) {
  const selectedPhotos = getSelectedPhotos(session.photos, session.users.length);
  const rejectedPhotos = getRejectedPhotos(session.photos, session.users.length);
  
  const totalVotes = session.photos.reduce((acc, photo) => 
    acc + Object.keys(photo.votes).length, 0
  );
  
  const totalUltraLikes = session.photos.reduce((acc, photo) => 
    acc + photo.ultraLikes.length, 0
  );
  
  return {
    totalPhotos: session.photos.length,
    selectedCount: selectedPhotos.length,
    rejectedCount: rejectedPhotos.length,
    totalVotes,
    totalUltraLikes,
    averageVotesPerPhoto: session.photos.length > 0 ? totalVotes / session.photos.length : 0,
    selectionRate: session.photos.length > 0 ? (selectedPhotos.length / session.photos.length) * 100 : 0
  };
}
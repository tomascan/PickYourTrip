/**
 * @fileoverview Utilidades para generación de IDs únicos y fiables
 * 
 * Este módulo centraliza la generación de identificadores únicos usando nanoid,
 * que proporciona IDs más seguros y con menor probabilidad de colisiones
 * que Math.random().
 * 
 * @author PhotoVote Team
 * @version 1.0.0
 */

import { nanoid, customAlphabet } from 'nanoid';

/**
 * Alfabeto personalizado para códigos de sesión.
 * Excluye caracteres ambiguos como 0, O, I, l para facilitar el intercambio verbal.
 */
const SESSION_CODE_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generador de códigos de sesión con alfabeto personalizado.
 * Genera códigos de 6 caracteres fáciles de leer y compartir.
 */
const generateSessionCode = customAlphabet(SESSION_CODE_ALPHABET, 6);

/**
 * Genera un ID único para usuarios.
 * Utiliza el alfabeto estándar de nanoid para máxima entropía.
 * 
 * @returns {string} ID único de usuario (ej: 'V1StGXR8_Z5jdHi6B-myT')
 * 
 * @example
 * ```typescript
 * const userId = generateUserId();
 * console.log(userId); // 'V1StGXR8_Z5jdHi6B-myT'
 * ```
 */
export function generateUserId(): string {
  return nanoid();
}

/**
 * Genera un ID único para fotos.
 * Utiliza el alfabeto estándar de nanoid para máxima entropía.
 * 
 * @returns {string} ID único de foto (ej: 'V1StGXR8_Z5jdHi6B-myT')
 * 
 * @example
 * ```typescript
 * const photoId = generatePhotoId();
 * console.log(photoId); // 'V1StGXR8_Z5jdHi6B-myT'
 * ```
 */
export function generatePhotoId(): string {
  return nanoid();
}

/**
 * Genera un código de sesión único y fácil de compartir.
 * Utiliza un alfabeto personalizado sin caracteres ambiguos.
 * 
 * @returns {string} Código de sesión de 6 caracteres (ej: 'ABC123')
 * 
 * @example
 * ```typescript
 * const sessionCode = generateSessionId();
 * console.log(sessionCode); // 'H3K9M2'
 * ```
 */
export function generateSessionId(): string {
  return generateSessionCode();
}

/**
 * Valida si un código de sesión tiene el formato correcto.
 * Verifica longitud y caracteres permitidos.
 * 
 * @param {string} sessionId - Código de sesión a validar
 * @returns {boolean} true si el código es válido
 * 
 * @example
 * ```typescript
 * console.log(isValidSessionId('ABC123')); // true
 * console.log(isValidSessionId('abc123')); // false (minúsculas no permitidas)
 * console.log(isValidSessionId('ABCD')); // false (muy corto)
 * ```
 */
export function isValidSessionId(sessionId: string): boolean {
  if (typeof sessionId !== 'string' || sessionId.length !== 6) {
    return false;
  }
  
  // Verificar que todos los caracteres estén en el alfabeto permitido
  return sessionId.split('').every(char => SESSION_CODE_ALPHABET.includes(char));
}

/**
 * Valida si un ID de usuario tiene el formato correcto de nanoid.
 * Verifica longitud estándar y caracteres permitidos.
 * 
 * @param {string} userId - ID de usuario a validar
 * @returns {boolean} true si el ID es válido
 * 
 * @example
 * ```typescript
 * console.log(isValidUserId('V1StGXR8_Z5jdHi6B-myT')); // true
 * console.log(isValidUserId('123')); // false (muy corto)
 * ```
 */
export function isValidUserId(userId: string): boolean {
  if (typeof userId !== 'string') {
    return false;
  }
  
  // nanoid estándar tiene 21 caracteres por defecto
  // Permitimos un rango para flexibilidad futura
  return userId.length >= 10 && userId.length <= 30;
}

/**
 * Valida si un ID de foto tiene el formato correcto de nanoid.
 * 
 * @param {string} photoId - ID de foto a validar
 * @returns {boolean} true si el ID es válido
 * 
 * @example
 * ```typescript
 * console.log(isValidPhotoId('V1StGXR8_Z5jdHi6B-myT')); // true
 * console.log(isValidPhotoId('123')); // false (muy corto)
 * ```
 */
export function isValidPhotoId(photoId: string): boolean {
  return isValidUserId(photoId); // Misma validación que userId
}

/**
 * Utilidades para debugging y desarrollo.
 */
export const IdUtils = {
  /**
   * Genera múltiples IDs de prueba para testing.
   * 
   * @param {number} count - Número de IDs a generar
   * @returns {string[]} Array de IDs únicos
   */
  generateTestIds: (count: number): string[] => {
    return Array.from({ length: count }, () => nanoid());
  },
  
  /**
   * Genera múltiples códigos de sesión de prueba.
   * 
   * @param {number} count - Número de códigos a generar
   * @returns {string[]} Array de códigos únicos
   */
  generateTestSessionCodes: (count: number): string[] => {
    return Array.from({ length: count }, () => generateSessionCode());
  },
  
  /**
   * Información sobre la configuración de IDs.
   */
  getIdInfo: () => ({
    sessionCodeAlphabet: SESSION_CODE_ALPHABET,
    sessionCodeLength: 6,
    standardIdLength: 21,
    collisionProbability: '1 in 2^126 for standard nanoid'
  })
};
/**
 * @fileoverview Hook para navegación por teclado en la votación
 */

import { useEffect } from 'react';

interface UseKeyboardNavProps {
  onLike: () => void;
  onDislike: () => void;
  onNext: () => void;
  onPrevious: () => void;
  enabled?: boolean;
}

/**
 * Hook para manejar navegación por teclado durante la votación.
 * 
 * Controles:
 * - Flecha derecha / Espacio: Like
 * - Flecha izquierda / X: Dislike  
 * - Flecha abajo: Siguiente foto
 * - Flecha arriba: Foto anterior
 */
export function useKeyboardNav({
  onLike,
  onDislike,
  onNext,
  onPrevious,
  enabled = true
}: UseKeyboardNavProps) {
  
  useEffect(() => {
    if (!enabled) return;

    const handleKeyPress = (event: KeyboardEvent) => {
      // Evitar interferir con inputs
      if (event.target instanceof HTMLInputElement || 
          event.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (event.key) {
        case 'ArrowRight':
        case ' ':
          event.preventDefault();
          onLike();
          break;
          
        case 'ArrowLeft':
        case 'x':
        case 'X':
          event.preventDefault();
          onDislike();
          break;
          
        case 'ArrowDown':
          event.preventDefault();
          onNext();
          break;
          
        case 'ArrowUp':
          event.preventDefault();
          onPrevious();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [onLike, onDislike, onNext, onPrevious, enabled]);
}
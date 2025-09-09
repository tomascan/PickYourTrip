/**
 * @fileoverview API robusta para manejo de almacenamiento local
 * 
 * Este módulo encapsula todas las operaciones de localStorage detrás de una API limpia.
 * Proporciona manejo de errores, validación de datos y facilita la migración futura
 * a un backend real.
 * 
 * @author PhotoVote Team
 * @version 1.0.0
 */

import { SessionData, User } from '../types';

/**
 * Configuración de claves para el almacenamiento local.
 * Centraliza todas las claves usadas para evitar inconsistencias.
 */
const STORAGE_KEYS = {
  /** Prefijo para sesiones globales: 'photoVote_sessions_' + sessionId */
  SESSIONS_PREFIX: 'photoVote_sessions_',
  /** Clave para la sesión actual del usuario */
  CURRENT_USER_SESSION: 'photoVote_currentUserSession',
  /** Clave para los datos del usuario actual */
  CURRENT_USER_DATA: 'photoVoteUser',
  /** Clave para configuraciones de la aplicación */
  APP_CONFIG: 'photoVote_config'
} as const;

/**
 * Resultado de operaciones de almacenamiento.
 * Proporciona información sobre el éxito/fallo de la operación.
 */
export interface StorageResult<T = any> {
  /** Indica si la operación fue exitosa */
  success: boolean;
  /** Datos devueltos por la operación (si fue exitosa) */
  data?: T;
  /** Mensaje de error (si la operación falló) */
  error?: string;
}

/**
 * Configuración de la aplicación que se puede persistir.
 */
export interface AppConfig {
  /** Versión de la aplicación */
  version: string;
  /** Configuraciones del usuario */
  userPreferences: {
    /** Tema de la aplicación */
    theme: 'light' | 'dark';
    /** Idioma preferido */
    language: 'es' | 'en';
  };
}

/**
 * Limpia automáticamente el almacenamiento cuando se excede la cuota.
 * Elimina sesiones antiguas y datos no esenciales.
 */
function cleanupStorageOnQuotaExceeded(): StorageResult {
  try {
    // 1. Limpiar sesiones antiguas (más de 7 días)
    const keysResult = storage.getKeysByPrefix(STORAGE_KEYS.SESSIONS_PREFIX);
    if (keysResult.success && keysResult.data) {
      const now = Date.now();
      const sevenDaysAgo = now - (7 * 24 * 60 * 60 * 1000);
      
      for (const key of keysResult.data) {
        const sessionResult = storage.getItem<SessionData>(key);
        if (sessionResult.success && sessionResult.data) {
          const sessionDate = new Date(sessionResult.data.createdAt).getTime();
          if (sessionDate < sevenDaysAgo) {
            storage.removeItem(key);
          }
        }
      }
    }
    
    // 2. Limpiar metadatos antiguos
    const allKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('photoVote_') && !key.includes('current')) {
        allKeys.push(key);
      }
    }
    
    // Eliminar la mitad de las claves más antiguas
    const keysToRemove = allKeys.slice(0, Math.floor(allKeys.length / 2));
    keysToRemove.forEach(key => storage.removeItem(key));
    
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: `Error durante limpieza: ${error}`
    };
  }
}

/**
 * Clase principal para el manejo de almacenamiento local.
 * Encapsula todas las operaciones de localStorage con manejo de errores robusto.
 */
class StorageAPI {
  /**
   * Verifica si localStorage está disponible en el navegador.
   * 
   * @returns {boolean} true si localStorage está disponible
   * 
   * @example
   * ```typescript
   * if (storage.isAvailable()) {
   *   // Proceder con operaciones de almacenamiento
   * }
   * ```
   */
  isAvailable(): boolean {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      console.warn('localStorage no está disponible:', error);
      return false;
    }
  }

  /**
   * Guarda datos en localStorage de forma segura.
   * Maneja errores de serialización y espacio insuficiente.
   * 
   * @param {string} key - Clave bajo la cual guardar los datos
   * @param {any} data - Datos a guardar (serán convertidos a JSON)
   * @returns {StorageResult} Resultado de la operación
   * 
   * @example
   * ```typescript
   * const result = storage.setItem('user', { name: 'Juan', id: '123' });
   * if (result.success) {
   *   console.log('Usuario guardado correctamente');
   * } else {
   *   console.error('Error:', result.error);
   * }
   * ```
   */
  setItem<T>(key: string, data: T): StorageResult {
    if (!this.isAvailable()) {
      return {
        success: false,
        error: 'localStorage no está disponible'
      };
    }

    try {
      const serializedData = JSON.stringify(data);
      localStorage.setItem(key, serializedData);
      
      return {
        success: true,
        data: data
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      
      // Manejar error específico de cuota excedida
      if (errorMessage.includes('QuotaExceededError') || errorMessage.includes('quota')) {
        // Intentar limpiar automáticamente
        const cleanupResult = cleanupStorageOnQuotaExceeded();
        if (cleanupResult.success) {
          // Reintentar guardar después de la limpieza
          try {
            const serializedData = JSON.stringify(data);
            localStorage.setItem(key, serializedData);
            return { success: true, data: data };
          } catch (retryError) {
            // Si aún falla, mostrar error más específico
            return {
              success: false,
              error: 'Almacenamiento lleno. Intenta con menos fotos o usa fotos más pequeñas.'
            };
          }
        }
        
        return {
          success: false,
          error: 'Almacenamiento lleno. Intenta con menos fotos o usa fotos más pequeñas.'
        };
      }
      
      return {
        success: false,
        error: `Error al guardar datos: ${errorMessage}`
      };
    }
  }

  /**
   * Recupera datos de localStorage de forma segura.
   * Maneja errores de deserialización y datos corruptos.
   * 
   * @param {string} key - Clave de los datos a recuperar
   * @returns {StorageResult<T>} Resultado con los datos recuperados
   * 
   * @example
   * ```typescript
   * const result = storage.getItem<User>('user');
   * if (result.success && result.data) {
   *   console.log('Usuario:', result.data.name);
   * }
   * ```
   */
  getItem<T>(key: string): StorageResult<T> {
    if (!this.isAvailable()) {
      return {
        success: false,
        error: 'localStorage no está disponible'
      };
    }

    try {
      const item = localStorage.getItem(key);
      
      if (item === null) {
        return {
          success: true,
          data: undefined
        };
      }

      const parsedData = JSON.parse(item) as T;
      
      return {
        success: true,
        data: parsedData
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      
      return {
        success: false,
        error: `Error al recuperar datos: ${errorMessage}`
      };
    }
  }

  /**
   * Elimina un elemento específico de localStorage.
   * 
   * @param {string} key - Clave del elemento a eliminar
   * @returns {StorageResult} Resultado de la operación
   * 
   * @example
   * ```typescript
   * const result = storage.removeItem('user');
   * if (result.success) {
   *   console.log('Usuario eliminado');
   * }
   * ```
   */
  removeItem(key: string): StorageResult {
    if (!this.isAvailable()) {
      return {
        success: false,
        error: 'localStorage no está disponible'
      };
    }

    try {
      localStorage.removeItem(key);
      
      return {
        success: true
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      
      return {
        success: false,
        error: `Error al eliminar datos: ${errorMessage}`
      };
    }
  }

  /**
   * Limpia completamente localStorage.
   * ⚠️ CUIDADO: Esta operación elimina TODOS los datos almacenados.
   * 
   * @returns {StorageResult} Resultado de la operación
   * 
   * @example
   * ```typescript
   * const result = storage.clear();
   * if (result.success) {
   *   console.log('Almacenamiento limpiado');
   * }
   * ```
   */
  clear(): StorageResult {
    if (!this.isAvailable()) {
      return {
        success: false,
        error: 'localStorage no está disponible'
      };
    }

    try {
      localStorage.clear();
      
      return {
        success: true
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      
      return {
        success: false,
        error: `Error al limpiar almacenamiento: ${errorMessage}`
      };
    }
  }

  /**
   * Obtiene todas las claves que coinciden con un prefijo específico.
   * Útil para encontrar todas las sesiones o elementos relacionados.
   * 
   * @param {string} prefix - Prefijo a buscar
   * @returns {StorageResult<string[]>} Array de claves que coinciden
   * 
   * @example
   * ```typescript
   * const result = storage.getKeysByPrefix('photoVote_sessions_');
   * if (result.success && result.data) {
   *   console.log('Sesiones encontradas:', result.data.length);
   * }
   * ```
   */
  getKeysByPrefix(prefix: string): StorageResult<string[]> {
    if (!this.isAvailable()) {
      return {
        success: false,
        error: 'localStorage no está disponible'
      };
    }

    try {
      const keys: string[] = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix)) {
          keys.push(key);
        }
      }
      
      return {
        success: true,
        data: keys
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      
      return {
        success: false,
        error: `Error al buscar claves: ${errorMessage}`
      };
    }
  }

  /**
   * Calcula el espacio usado por localStorage en bytes (aproximado).
   * 
   * @returns {StorageResult<number>} Espacio usado en bytes
   * 
   * @example
   * ```typescript
   * const result = storage.getStorageSize();
   * if (result.success && result.data) {
   *   console.log(`Espacio usado: ${result.data} bytes`);
   * }
   * ```
   */
  getStorageSize(): StorageResult<number> {
    if (!this.isAvailable()) {
      return {
        success: false,
        error: 'localStorage no está disponible'
      };
    }

    try {
      let totalSize = 0;
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          const value = localStorage.getItem(key);
          if (value) {
            // Aproximación: cada carácter = 2 bytes en UTF-16
            totalSize += (key.length + value.length) * 2;
          }
        }
      }
      
      return {
        success: true,
        data: totalSize
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      
      return {
        success: false,
        error: `Error al calcular tamaño: ${errorMessage}`
      };
    }
  }
}

/**
 * Instancia singleton de la API de almacenamiento.
 * Usar esta instancia en toda la aplicación para mantener consistencia.
 */
const storage = new StorageAPI();

// ============================================================================
// FUNCIONES ESPECÍFICAS PARA PHOTOVOTE
// ============================================================================

/**
 * Guarda una sesión en el almacenamiento global.
 * Permite que la sesión sea accesible desde cualquier pestaña o ventana.
 * 
 * @param {SessionData} session - Datos completos de la sesión a guardar
 * @returns {StorageResult<SessionData>} Resultado de la operación
 * 
 * @example
 * ```typescript
 * const session = { id: 'ABC123', name: 'Viaje París', users: [...], ... };
 * const result = saveSession(session);
 * if (result.success) {
 *   console.log('Sesión guardada correctamente');
 * }
 * ```
 */
export function saveSession(session: SessionData): StorageResult<SessionData> {
  const sessionKey = `${STORAGE_KEYS.SESSIONS_PREFIX}${session.id}`;
  const saveResult = storage.setItem(sessionKey, session);
  
  if (!saveResult.success) {
    return saveResult;
  }
  
  // También guardar referencia a la sesión actual del usuario
  const currentSessionResult = storage.setItem(STORAGE_KEYS.CURRENT_USER_SESSION, session.id);
  
  if (!currentSessionResult.success) {
    // Si falla guardar la referencia, limpiar la sesión guardada
    storage.removeItem(sessionKey);
    return {
      success: false,
      error: 'Error al establecer sesión actual: ' + currentSessionResult.error
    };
  }
  
  return {
    success: true,
    data: session
  };
}

/**
 * Carga una sesión específica desde el almacenamiento global usando su ID.
 * 
 * @param {string} sessionId - Identificador único de la sesión (ej: 'ABC123')
 * @returns {StorageResult<SessionData>} Datos de la sesión si existe
 * 
 * @example
 * ```typescript
 * const result = loadSession('ABC123');
 * if (result.success && result.data) {
 *   console.log('Sesión encontrada:', result.data.name);
 * } else {
 *   console.log('Sesión no encontrada:', result.error);
 * }
 * ```
 */
export function loadSession(sessionId: string): StorageResult<SessionData> {
  const sessionKey = `${STORAGE_KEYS.SESSIONS_PREFIX}${sessionId}`;
  const result = storage.getItem<SessionData>(sessionKey);
  
  if (!result.success) {
    return result;
  }
  
  if (!result.data) {
    return {
      success: false,
      error: `Sesión con ID '${sessionId}' no encontrada`
    };
  }
  
  return result;
}

/**
 * Obtiene la sesión actual del usuario desde el almacenamiento local.
 * Útil para recuperar la sesión cuando el usuario recarga la página.
 * 
 * @returns {StorageResult<SessionData>} La sesión actual del usuario
 * 
 * @example
 * ```typescript
 * const result = getCurrentSession();
 * if (result.success && result.data) {
 *   console.log('Sesión activa:', result.data.name);
 * }
 * ```
 */
export function getCurrentSession(): StorageResult<SessionData> {
  const currentSessionResult = storage.getItem<string>(STORAGE_KEYS.CURRENT_USER_SESSION);
  
  if (!currentSessionResult.success) {
    return {
      success: false,
      error: 'Error al obtener sesión actual: ' + currentSessionResult.error
    };
  }
  
  if (!currentSessionResult.data) {
    return {
      success: true,
      data: undefined
    };
  }
  
  return loadSession(currentSessionResult.data);
}

/**
 * Actualiza una sesión existente en el almacenamiento global.
 * Sincroniza los cambios para que todos los usuarios vean las actualizaciones.
 * 
 * @param {SessionData} session - Datos actualizados de la sesión
 * @returns {StorageResult<SessionData>} Resultado de la operación
 * 
 * @example
 * ```typescript
 * const updatedSession = { ...session, photos: [...session.photos, newPhoto] };
 * const result = updateSession(updatedSession);
 * if (result.success) {
 *   console.log('Sesión actualizada');
 * }
 * ```
 */
export function updateSession(session: SessionData): StorageResult<SessionData> {
  const sessionKey = `${STORAGE_KEYS.SESSIONS_PREFIX}${session.id}`;
  return storage.setItem(sessionKey, session);
}

/**
 * Guarda los datos del usuario actual en el almacenamiento local.
 * 
 * @param {User} user - Datos del usuario a guardar
 * @returns {StorageResult<User>} Resultado de la operación
 * 
 * @example
 * ```typescript
 * const user = { id: '123', name: 'Juan', isLeader: false, ... };
 * const result = saveCurrentUser(user);
 * ```
 */
export function saveCurrentUser(user: User): StorageResult<User> {
  return storage.setItem(STORAGE_KEYS.CURRENT_USER_DATA, user);
}

/**
 * Obtiene los datos del usuario actual desde el almacenamiento local.
 * 
 * @returns {StorageResult<User>} Datos del usuario actual
 * 
 * @example
 * ```typescript
 * const result = getCurrentUser();
 * if (result.success && result.data) {
 *   console.log('Usuario actual:', result.data.name);
 * }
 * ```
 */
export function getCurrentUser(): StorageResult<User> {
  return storage.getItem<User>(STORAGE_KEYS.CURRENT_USER_DATA);
}

/**
 * Limpia la sesión del usuario actual sin eliminar la sesión global.
 * Útil cuando el usuario quiere salir de la sesión pero mantenerla activa para otros.
 * 
 * @returns {StorageResult} Resultado de la operación
 * 
 * @example
 * ```typescript
 * const result = clearCurrentUserSession();
 * if (result.success) {
 *   console.log('Usuario desconectado de la sesión');
 * }
 * ```
 */
export function clearCurrentUserSession(): StorageResult {
  const sessionResult = storage.removeItem(STORAGE_KEYS.CURRENT_USER_SESSION);
  const userResult = storage.removeItem(STORAGE_KEYS.CURRENT_USER_DATA);
  
  if (!sessionResult.success) {
    return sessionResult;
  }
  
  if (!userResult.success) {
    return userResult;
  }
  
  return {
    success: true
  };
}

/**
 * Obtiene todas las sesiones almacenadas en el navegador.
 * Útil para debugging o para mostrar un historial de sesiones.
 * 
 * @returns {StorageResult<SessionData[]>} Array con todas las sesiones encontradas
 * 
 * @example
 * ```typescript
 * const result = getAllSessions();
 * if (result.success && result.data) {
 *   console.log(`Hay ${result.data.length} sesiones guardadas`);
 * }
 * ```
 */
export function getAllSessions(): StorageResult<SessionData[]> {
  const keysResult = storage.getKeysByPrefix(STORAGE_KEYS.SESSIONS_PREFIX);
  
  if (!keysResult.success || !keysResult.data) {
    return {
      success: false,
      error: 'Error al obtener claves de sesiones: ' + keysResult.error
    };
  }
  
  const sessions: SessionData[] = [];
  const errors: string[] = [];
  
  for (const key of keysResult.data) {
    const sessionResult = storage.getItem<SessionData>(key);
    
    if (sessionResult.success && sessionResult.data) {
      sessions.push(sessionResult.data);
    } else {
      errors.push(`Error en ${key}: ${sessionResult.error}`);
    }
  }
  
  if (errors.length > 0) {
    console.warn('Errores al cargar algunas sesiones:', errors);
  }
  
  return {
    success: true,
    data: sessions
  };
}

/**
 * Guarda la configuración de la aplicación.
 * 
 * @param {AppConfig} config - Configuración a guardar
 * @returns {StorageResult<AppConfig>} Resultado de la operación
 * 
 * @example
 * ```typescript
 * const config = {
 *   version: '1.0.0',
 *   userPreferences: { theme: 'dark', language: 'es' }
 * };
 * const result = saveAppConfig(config);
 * ```
 */
export function saveAppConfig(config: AppConfig): StorageResult<AppConfig> {
  return storage.setItem(STORAGE_KEYS.APP_CONFIG, config);
}

/**
 * Obtiene la configuración de la aplicación.
 * 
 * @returns {StorageResult<AppConfig>} Configuración actual
 * 
 * @example
 * ```typescript
 * const result = getAppConfig();
 * if (result.success && result.data) {
 *   console.log('Tema actual:', result.data.userPreferences.theme);
 * }
 * ```
 */
export function getAppConfig(): StorageResult<AppConfig> {
  return storage.getItem<AppConfig>(STORAGE_KEYS.APP_CONFIG);
}

/**
 * Limpia todos los datos de PhotoVote del almacenamiento.
 * ⚠️ CUIDADO: Esta operación elimina TODAS las sesiones y datos de usuario.
 * 
 * @returns {StorageResult} Resultado de la operación
 * 
 * @example
 * ```typescript
 * const result = clearAllPhotoVoteData();
 * if (result.success) {
 *   console.log('Todos los datos de PhotoVote eliminados');
 * }
 * ```
 */
export function clearAllPhotoVoteData(): StorageResult {
  const keysResult = storage.getKeysByPrefix('photoVote');
  
  if (!keysResult.success || !keysResult.data) {
    return {
      success: false,
      error: 'Error al obtener claves de PhotoVote: ' + keysResult.error
    };
  }
  
  const errors: string[] = [];
  
  for (const key of keysResult.data) {
    const removeResult = storage.removeItem(key);
    if (!removeResult.success) {
      errors.push(`Error eliminando ${key}: ${removeResult.error}`);
    }
  }
  
  if (errors.length > 0) {
    return {
      success: false,
      error: 'Errores al eliminar algunos datos: ' + errors.join(', ')
    };
  }
  
  return {
    success: true
  };
}

// Exportar la instancia de storage para uso directo si es necesario
export { storage };

/**
 * Funciones de utilidad para debugging y desarrollo.
 */
export const StorageUtils = {
  /**
   * Imprime información detallada sobre el almacenamiento actual.
   */
  debugInfo: () => {
    console.group('📊 PhotoVote Storage Debug Info');
    
    // Información de metadatos
    const metadataResult = storage.getItem<StorageMetadata>(STORAGE_KEYS.STORAGE_METADATA);
    if (metadataResult.success && metadataResult.data) {
      console.log(`📋 Storage Version: ${metadataResult.data.version}`);
      console.log(`📅 Created: ${new Date(metadataResult.data.createdAt).toLocaleString()}`);
      console.log(`🔄 Last Updated: ${new Date(metadataResult.data.lastUpdated).toLocaleString()}`);
    }
    
    const sizeResult = storage.getStorageSize();
    if (sizeResult.success && sizeResult.data) {
      console.log(`💾 Espacio usado: ${(sizeResult.data / 1024).toFixed(2)} KB`);
    }
    
    const sessionsResult = getAllSessions();
    if (sessionsResult.success && sessionsResult.data) {
      console.log(`🎯 Sesiones guardadas: ${sessionsResult.data.length}`);
      sessionsResult.data.forEach(session => {
        console.log(`  - ${session.name} (${session.id}): ${session.users.length} usuarios, ${session.photos.length} fotos`);
      });
    }
    
    const currentUserResult = getCurrentUser();
    if (currentUserResult.success && currentUserResult.data) {
      console.log(`👤 Usuario actual: ${currentUserResult.data.name} (${currentUserResult.data.id})`);
    }
    
    const currentSessionResult = getCurrentSession();
    if (currentSessionResult.success && currentSessionResult.data) {
      console.log(`🎪 Sesión actual: ${currentSessionResult.data.name} (${currentSessionResult.data.id})`);
    }
    
    console.groupEnd();
  },
  
  /**
   * Exporta todos los datos de PhotoVote como JSON.
   */
  exportData: () => {
    const metadataResult = storage.getItem<StorageMetadata>(STORAGE_KEYS.STORAGE_METADATA);
    const allData = {
      metadata: metadataResult.data,
      sessions: getAllSessions().data || [],
      currentUser: getCurrentUser().data,
      currentSession: getCurrentSession().data,
      appConfig: getAppConfig().data,
      timestamp: new Date().toISOString()
    };
    
    return JSON.stringify(allData, null, 2);
  },
  
  /**
   * Verifica la integridad del almacenamiento.
   * 
   * @returns {object} Reporte de integridad
   */
  checkIntegrity: () => {
    const report = {
      isHealthy: true,
      issues: [] as string[],
      stats: {
        totalSessions: 0,
        totalUsers: 0,
        totalPhotos: 0,
        storageSize: 0
      }
    };
    
    try {
      const sessionsResult = getAllSessions();
      if (sessionsResult.success && sessionsResult.data) {
        report.stats.totalSessions = sessionsResult.data.length;
        report.stats.totalUsers = sessionsResult.data.reduce((acc, session) => acc + session.users.length, 0);
        report.stats.totalPhotos = sessionsResult.data.reduce((acc, session) => acc + session.photos.length, 0);
      }
      
      const sizeResult = storage.getStorageSize();
      if (sizeResult.success && sizeResult.data) {
        report.stats.storageSize = sizeResult.data;
      }
      
      // Verificar consistencia de datos
      const currentSessionResult = getCurrentSession();
      const currentUserResult = getCurrentUser();
      
      if (currentSessionResult.success && currentSessionResult.data && 
          currentUserResult.success && currentUserResult.data) {
        const session = currentSessionResult.data;
        const user = currentUserResult.data;
        
        const userInSession = session.users.find(u => u.id === user.id);
        if (!userInSession) {
          report.isHealthy = false;
          report.issues.push('Usuario actual no encontrado en la sesión actual');
        }
      }
      
    } catch (error) {
      report.isHealthy = false;
      report.issues.push(`Error durante verificación: ${error}`);
    }
    
    return report;
  }
};
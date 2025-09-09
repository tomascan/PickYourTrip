# Pick 4 Trip — “Tinder” para fotos de viajes (demo local)

Aplicación en **React + TypeScript** para crear sesiones con amigos, subir fotos de un viaje y votar al estilo “Tinder” (like/dislike) hasta obtener un **álbum ganador** que puedes descargar en **ZIP**.

> ⚠️ Estado actual: **demo local**. Funciona en un solo navegador / dispositivo gracias a `localStorage`. No hay backend ni tiempo real todavía.

---

## ✨ Funcionalidades principales

- **Sesiones de grupo** con nombre e **ID/código**.
- **Unirse** a una sesión existente (en esta demo, se lee la sesión desde `localStorage`).
- **Subida de fotos** (previews con `URL.createObjectURL`).
- **Votación Ronda 1**: interfaz tipo swipe (botones like / dislike).
- **Selección automática** por mayoría: pasa cada foto que consigue ≥ `ceil(nº_usuarios / 2)` likes.
- **Fase de rescate**: cada usuario tiene **10 UltraLikes** para salvar fotos rechazadas.
- **Resultados**: ranking por nº likes y descarga de **ZIP** con las fotos seleccionadas (nombres de archivo incluyen **autor** + **likes**).
- **Persistencia local**: `localStorage` de sesión y usuario para continuar si recargas.

---

## 🧱 Stack

- **React 19 + TypeScript**
- **Vite** (desarrollo y build)
- **TailwindCSS** (estilos utilitarios)
- **lucide-react** (iconos)
- **JSZip** + **file-saver** (descarga del álbum como ZIP)
- **localStorage** (persistencia local de demo)

Scripts disponibles:
```bash
npm run dev       # arranca el proyecto en modo desarrollo
npm run build     # compila a producción (dist/)
npm run preview   # sirve la build en local
```

> Requisito recomendado: **Node.js ≥ 20** (el plugin oficial de React para Vite apunta a Node 20+).

---

## 🗺️ Flujo de la app (pantallas & fases)

1. **Welcome** (`WelcomeScreen`)  
   CTA para crear sesión o unirse.
2. **Crear sesión** (`CreateSession`)  
   Crea ID y marca al creador como **líder**.
3. **Unirse a sesión** (`JoinSession`)  
   Introduces código + nombre. Validaciones básicas (evitar nombres duplicados).
4. **Subida de fotos** (`PhotoUpload`)  
   Cada participante sube sus fotos. Se marcan como “ha subido”.
5. **Sala de espera** (`WaitingRoom`)  
   Muestra participantes y su estado. El **líder** puede iniciar la votación cuando **todos han subido** (y hay fotos).
6. **Votación — Ronda 1** (`VotingInterface`)  
   Cada usuario vota **todas** las fotos con like / dislike.  
   Cuando **todos han votado**, se calcula la **selección** por mayoría:
   - Umbral = `Math.ceil(usuarios.length / 2)`.
   - `selectedPhotos`: `likeCount >= umbral`.
   - `rejectedPhotos`: resto.
   → Avanza a **fase de rescate**.
7. **Fase de rescate** (`RescuePhase`)  
   Cada usuario tiene **10 _UltraLikes_** iniciales. Al usar uno sobre una foto rechazada:
   - Decrementa su contador.
   - La foto pasa a **seleccionadas**.
   - Cuando **todos** usan sus UL restantes **o** marcan que han terminado, la sesión **se completa**.
8. **Resultados** (`Results`)  
   - Ranking por `likeCount` (y muestra cuántos **UltraLikes** recibió cada foto).
   - Descarga ZIP: nombre del archivo `#{posicion}_<uploader>_<likes>likes.jpg`.
   - Nombre del ZIP: `<NombreSesion>_fotos-seleccionadas.zip`.
   - Botón “Nueva sesión” para reiniciar.

> Estados globales (simplificado):  
> `welcome` → `create` / `join` → `upload` → `waiting` → `voting-round1` → `rescue-phase` → `results`

---

## 🗃️ Estructura del proyecto (resumen)

```
/src
  /components
    App.tsx
    WelcomeScreen.tsx
    CreateSession.tsx
    JoinSession.tsx
    PhotoUpload.tsx
    WaitingRoom.tsx
    VotingInterface.tsx
    RescuePhase.tsx
    Results.tsx
  index.css
  main.tsx
  types.ts
index.html
package.json
tailwind.config.cjs
postcss.config.cjs
```

> En los componentes se utiliza **Tailwind** para el layout y **lucide-react** para iconos.

---

## 🧩 Modelos de datos (aproximados)

> Basado en el uso observado en los componentes (puede variar mínimamente del `types.ts` original).

```ts
// Usuario del grupo
export interface User {
  id: string;
  name: string;
  isLeader: boolean;
  hasUploadedPhotos: boolean;
  hasVotedRound1: boolean;
  hasVotedRound2: boolean;
  ultraLikesRemaining: number; // empieza en 10
}

// Foto subida a la sesión
export interface Photo {
  id: string;
  url: string;
  uploadedBy: string;  // user.id
  votes: Record<string, 'like' | 'dislike' | undefined>; // por user.id
  likeCount: number;
  ultraLikes: string[]; // user.id de quienes la rescataron
}

// Datos de sesión
export type Phase = 'setup' | 'upload' | 'voting-round1' | 'rescue-phase' | 'completed';

export interface SessionData {
  id: string;          // código de la sesión
  name: string;        // nombre legible
  users: User[];
  photos: Photo[];
  phase: Phase;
  selectedPhotos: Photo[];
  rejectedPhotos: Photo[];
}
```

Persistencia local:
- `localStorage['photoVoteUser']`
- `localStorage['photoVoteSession']`

---

## 🔁 Lógica destacada

- **Umbral democrático**:  
  ```ts
  const threshold = Math.ceil(users.length / 2);
  // selected = likeCount >= threshold
  ```
- **Repesca**: al gastar un UltraLike sobre una foto rechazada, se mueve a `selectedPhotos` y se decrementa `ultraLikesRemaining` del usuario.
- **Fin de fase de rescate**: cuando todos los usuarios **no tienen UL** o han marcado **terminado**.
- **Resultados**: lista ordenada por `likeCount` descendente + badges de UltraLikes; descarga ZIP vía **JSZip** + **file-saver**.

---

## 🚦 Limitaciones actuales

- **No hay backend**: solo funciona realmente en **un navegador**.
- Las fotos se muestran con `URL.createObjectURL` (no se suben a la nube).
- La sincronización entre múltiples dispositivos/sesiones **no existe** en esta demo.
- Algunas flags (`hasVoted`, `hasVotedRound1/2`, `allUsersVoted`) pueden **solaparse**: conviene unificarlas en una sola fuente de verdad.

---

## ▶️ Puesta en marcha

1. **Instalar dependencias**
   ```bash
   npm install
   ```
2. **Arrancar en dev**
   ```bash
   npm run dev
   ```
3. **Build de producción**
   ```bash
   npm run build
   npm run preview
   ```

> Tailwind ya está configurado (ver `tailwind.config.cjs`, `postcss.config.cjs` e `index.css`).

---

## 🧰 Calidad / pruebas (pendiente)

- Tests de lógica (umbral, repesca, fin de fase) con **Vitest**.
- Tests de componentes con **Testing Library**.
- E2E con **Playwright** para el flujo completo.

---

## 🗺️ Siguientes pasos recomendados (roadmap)

### 1) Multiusuario real + tiempo real
- **Backend**: Firebase / Supabase o Node+DB (Postgres) con WebSockets.
- **Modelo**: sesiones, usuarios, fotos, votos, repescas.
- **Tiempo real**: listeners para sala de espera, progreso de votación y resultados en vivo.

### 2) Gestión de imágenes en la nube
- Subir a **Firebase Storage** o **S3**.
- Guardar **URLs públicas** en la DB.
- Redimensionado y **thumbnails** para mejorar rendimiento.

### 3) Autenticación ligera
- Anónimo + nombre visible por sesión, o login social.
- Evitar duplicados de nombre dentro de la sesión.
- Regenerar **token** por usuario para identificar votos.

### 4) DX y mantenibilidad
- Centralizar estado (p. ej. **Zustand** o **Redux Toolkit**).
- Unificar flags de votación en un único estado derivado.
- Extraer lógica de negocio a **services** (p. ej. `lib/session.ts`).

### 5) UX y mobile
- Gestos **swipe** reales (touch) tipo Tinder.
- Indicadores claros de progreso global (“X de Y han votado”).
- PWA para funcionamiento offline (al menos para la demo).

### 6) Compartir y exportar
- **Link público** del álbum final (galería web).
- Descarga selectiva (solo top N, o por persona).
- Metadatos EXIF opcionales.

### 7) Moderación y seguridad
- Límites de tamaño/formatos de imagen.
- Controles del líder (expulsar usuario, cerrar sesión).
- Rate limiting básico en endpoints.

### 8) Observabilidad
- Métricas (tiempos de sesión, nº fotos, engagement).
- Logs de eventos (inicio/final de fases).
- Trazas mínimas para depurar.



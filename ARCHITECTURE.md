# Architecture

## Component Boundaries
- **`src/App.tsx`**: Top-level shell managing active tab (`drawings`, `murdoch`, `letter`), theme synchronization (`dark` / `light`), welcome cover (`IntroCard`), global `Lightbox`, and toast notifications. Background content is marked `inert` while a modal (`IntroCard` or `Lightbox`) is open.
- **`src/components/Gallery.tsx`**: Hero section, bouquet edition switcher (`Yunn Waddy Lwin`, `Vienna`, `No Name`), wallpaper/drawing downloads, and navigation cards.
- **`src/components/HiddenNotes.tsx`**: Self-contained unlockable notes and poem card (copy with `<textarea>` fallback + PNG card export), exposing `jumpAndUnlock()` via `forwardRef`.
- **`src/components/WishJar.tsx`**: Self-contained shuffled non-repeating wish drawer for Australia.
- **`src/components/Party.tsx`** & **`src/components/Letter.tsx`**: Murdoch Welcome Party media gallery and interactive wax-seal farewell envelope.
- **`src/components/MusicBar.tsx`** & **`src/useAudio.ts`**: `useBackgroundAudio` isolates the Web Audio / `<audio>` playback engine from the floating pill UI in `MusicBar`.

## Audio Playback Strategy
- **Web Audio + Fallback**: Uses a `GainNode` (`0.18` target gain, `2.6s` exponential fade-in) when `AudioContext` is available, with an `<audio>.volume` fade fallback.
- **Mobile Gesture Unlock**: `IntroCard` ("Tap to Enter") triggers `start()` directly inside the user gesture; if autoplay is blocked, `useBackgroundAudio` arms capture-phase touch/click/key unlock listeners.
- **Background & In-App WebView Stop**: `visibilitychange`, `freeze`, `pagehide`, `beforeunload`, and `blur` pause `<audio>` synchronously and suspend `AudioContext` immediately so audio never lingers when switching apps or leaving an Instagram in-app browser.
- **Video Ducking**: Playing any `<video>` pauses background music and resumes it on `pause`, `ended`, or `video-unmount` (when the page is visible).

## Media & Client-Side Exports
- **Dual-Resolution Party Media**: Murdoch party grids and lightbox display fast `1200×800` `-web.jpg` previews while downloads serve full-resolution originals (`3600×2400` / `1800×1200`).
- **Bouquet Drawings**: `2000×2000` JPEGs used directly for viewing, zooming, and downloads.
- **Canvas Exports (`src/lib.ts`)**: `saveScreenWallpaper` renders a screen-sized PNG on `#000000` with portrait lock-screen headroom; `savePoemCard` renders a `1080×1440` theme-matched PNG. Blob URLs use a `15s` (`REVOKE_MS`) revocation delay for slower mobile downloads.

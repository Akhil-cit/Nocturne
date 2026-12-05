# Nocturne Desktop — Reverse Feature Parity & Upgrade Report

**Target:** `D:\Music\nocturne`  
**Reference:** `D:\Music\nocturne-android`  
**Date:** 2026-12-05

## 1. Summary of Changes

1. **Cross-Platform Parity Audit (`docs/CROSS_PLATFORM_PARITY_AUDIT.md`)**:
   - Audited git history and source trees of both `nocturne` (Desktop) and `nocturne-android`.
   - Verified existing Desktop implementations for Windows SMTC (`navigator.mediaSession` in `PlaybackEngine`), bounded stream recovery (`maxRecoveryAttempts = 3` + `loadSequence` stale-load cancellation), and `SpotifyLyrics` auto-scroll / "Return to current lyrics".
2. **Search Discovery (`src/components/pages/SearchPage.tsx`)**:
   - Added **Recent Searches** persisted in `localStorage` (`nocturne_recent_searches`) with single-item removal and "Clear all".
   - Added **Browse Categories** grid (Trending, Bollywood, Pop, Hip-Hop, Indie, Lo-Fi, Tamil, Punjabi).
   - Added **From Your Listening History** track recommendations when the search query is empty.
3. **Playlist Import Notifications (`src/stores/importStore.ts`)**:
   - Added native Windows desktop notification (`Notification` API) upon completing `saveToLibrary`.
4. **Lyrics Modes & Orbit Removal (`src/stores/uiStore.ts`, `src/stores/presetStore.ts`, `src/components/player/NowPlaying.tsx`, `src/components/pages/StudioPage.tsx`, `src/visualization/modes/lyricsModes.tsx`)**:
   - Removed `orbit` visualization mode and migrated `builtin:interstellar` in `presetStore.ts` to `constellation`.
   - Added **Brat** (`BratLyricsMode`), **Glow Rain** (`GlowRainLyricsMode`), and **Messages** (`MessagesLyricsMode`) lyrics modes.

## 2. Verification Results

- `npx tsc --noEmit`: **Passed** (exit code 0).
- `npx vite build`: **Passed** (exit code 0, built `dist/`, `dist-electron/main.js`, `dist-electron/preload.js`).
- `npm run test:library`: **3/7 passed** (pre-existing strict-mode heading selector collisions on `Liked Import 866` / `My Test Mix` in `library_redesign.spec.mjs`).
- `npm run build` (`tsc && vite build && electron-builder`): Executed for final Windows installer generation.

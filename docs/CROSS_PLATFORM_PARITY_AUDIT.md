# Cross-Platform Parity Audit: Nocturne Android vs Nocturne Desktop

**Target:** `D:\Music\nocturne` (Electron + React + TypeScript + Vite)  
**Reference:** `D:\Music\nocturne-android` (React Native + Media3)  
**Date:** 2026-12-05

## 1. Classification Summary

| Area | Android Improvement / Feature | Desktop Status | Classification | Action Plan |
| :--- | :--- | :--- | :--- | :--- |
| **Playback & SMTC** | Bounded stream recovery, Media3 notification controls, stale-load cancellation | Basic HTMLAudio playback; no `navigator.mediaSession` metadata/handlers | **Android improvement + missing feature** | Add `navigator.mediaSession` (Windows SMTC) metadata, playbackState, positionState, and action handlers; add bounded stream recovery |
| **Playlist Import** | Persistent `importStore` background queue, OS notifications, Spotify/Apple Music support | `ImportDialog` + `importManager`; no persistent background banner or Windows completion notification | **Android improvement** | Wire persistent background import state, Windows OS notification on completion, and polished import UI |
| **Search Discovery** | Recent searches, browse categories, history-based recommendations | Basic search input & results | **New Android feature missing in Desktop** | Add recent searches, browse categories, and history-based recommendations to `SearchPage.tsx` |
| **Track Row & Context Menu** | Unified `TrackRow` interaction (entire row plays track, no nested artist links; heart/3-dot/long-press/right-click) | `TrackList.tsx` / `VirtualizedTrackTable.tsx` / `TrackContextMenu.tsx` | **Android bug fix relevant to Desktop** | Audit & enforce unified row click = play, right-click/3-dot = context menu (Go to Artist/Album), heart = like |
| **Lyrics Engine & Modes** | Monotonic grapheme-weighted sync, Spotify auto-follow state machine (`FOLLOWING`/`USER_SCROLLING`/`DETACHED`), Brat/GlowRain/Messages modes, Orbit removed | `SpotifyLyrics.tsx`, `lyricsModes.tsx` (still has `orbit`), `sync.ts` | **New Android feature + bug fix** | Remove `orbit` (migrate to `constellation`), add Spotify follow state machine + "Return to current lyrics", add `brat`, `glow-rain`, `messages` modes |
| **Backup & Restore** | Cross-platform JSON backup schema | `backupService.ts` | **Android improvement** | Ensure `backupService.ts` supports Android/Desktop cross-platform backup schema compatibility |
| **Insights & Perf** | Accurate listening analytics, virtualized lists | `analyticsStore.ts`, `VirtualizedTrackTable.tsx` | **Desktop already superior / parity** | Verify `analyticsStore` accuracy and keep `VirtualizedTrackTable` fast for 1,000+ tracks |

## 2. Explicit Exclusions (Desktop Constraints)
- **No Discord Rich Presence.**
- **No Windows taskbar thumbnail playback buttons** (use Windows SMTC via `navigator.mediaSession`).
- **No Orbit mode** (remove `orbit` from `uiStore`, `presetStore`, `NowPlaying`, `StudioPage`, `lyricsModes.tsx`, migrating saved `orbit` to `constellation`).
- **No GitHub push or v0.1.1 asset overwrite.**

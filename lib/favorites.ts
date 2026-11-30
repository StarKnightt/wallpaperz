import { useSyncExternalStore } from "react"
import type { Wallpaper } from "@/types/wallpaper"

// Favorites are full Wallpaper objects persisted per browser in localStorage.
// The store is module-level so every consumer (header badge, bottom nav,
// card hearts, the /favorites page) shares one state without prop drilling.

const STORAGE_KEY = "wallpaperz_favorites"

// Stable reference: useSyncExternalStore's server snapshot must be identical
// across renders so SSR and the hydration render agree on an empty state.
const EMPTY: Wallpaper[] = []

let favorites: Wallpaper[] = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function isWallpaperLike(value: unknown): value is Wallpaper {
  if (typeof value !== "object" || value === null) return false
  const candidate = value as Partial<Wallpaper>
  return typeof candidate.id === "string" && typeof candidate.imageUrl === "string"
}

function readStorage(): Wallpaper[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isWallpaperLike) : []
  } catch {
    // Corrupt or unreadable data: start empty rather than break the page.
    return []
  }
}

function writeStorage(next: Wallpaper[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Quota exceeded or storage disabled: keep the in-memory state for this
    // session; persistence resumes on the next successful write.
  }
}

function emit() {
  for (const listener of listeners) listener()
}

let storageListenerAdded = false

// Loads storage lazily on the FIRST subscribe, never during render: the
// hydration render still sees the server's empty snapshot, so there is no
// hydration mismatch. React re-checks the snapshot after subscribing and
// re-renders with the loaded state.
function ensureLoaded() {
  if (loaded || typeof window === "undefined") return
  loaded = true
  favorites = readStorage()

  if (!storageListenerAdded) {
    storageListenerAdded = true
    // Keep tabs in sync; the writing tab already updated its own state.
    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      favorites = readStorage()
      emit()
    })
  }
}

function subscribe(listener: () => void): () => void {
  ensureLoaded()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSnapshot = () => favorites
const getServerSnapshot = () => EMPTY

/** Adds the wallpaper if absent, removes it if present. Returns true when saved. */
export function toggleFavorite(wallpaper: Wallpaper): boolean {
  ensureLoaded()
  const wasSaved = favorites.some((f) => f.id === wallpaper.id)
  favorites = wasSaved
    ? favorites.filter((f) => f.id !== wallpaper.id)
    : [wallpaper, ...favorites]
  writeStorage(favorites)
  emit()
  return !wasSaved
}

export function isFavorite(id: string): boolean {
  ensureLoaded()
  return favorites.some((f) => f.id === id)
}

export function useFavorites(): Wallpaper[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function useIsFavorite(id: string): boolean {
  return useFavorites().some((f) => f.id === id)
}

export function useFavoritesCount(): number {
  return useFavorites().length
}

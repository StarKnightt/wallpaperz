"use client"

import { useState } from "react"
import Link from "next/link"
import { Heart } from "lucide-react"
import WallpaperGrid from "@/components/WallpaperGrid"
import WallpaperPreviewModal from "@/components/WallpaperPreviewModal"
import { useFavorites } from "@/lib/favorites"
import { Wallpaper } from "@/types/wallpaper"

// Reads from the shared favorites store and renders through the same
// WallpaperGrid + WallpaperPreviewModal pattern as the listing pages, so
// spacing, hover states and the preview modal match exactly.
export default function FavoritesClient() {
  const favorites = useFavorites()
  const [selectedWallpaper, setSelectedWallpaper] = useState<Wallpaper | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  const handlePreview = (wallpaper: Wallpaper) => {
    setSelectedWallpaper(wallpaper)
    setIsPreviewOpen(true)
  }

  const currentIndex = selectedWallpaper ? favorites.findIndex((w) => w.id === selectedWallpaper.id) : -1

  const handleNavigate = (direction: "prev" | "next") => {
    if (currentIndex === -1) return
    if (direction === "prev" && currentIndex > 0) setSelectedWallpaper(favorites[currentIndex - 1])
    else if (direction === "next" && currentIndex < favorites.length - 1) setSelectedWallpaper(favorites[currentIndex + 1])
  }

  if (favorites.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-16">
          <Heart className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h1 className="text-2xl md:text-3xl font-bold mb-2">No favorites yet</h1>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
            Tap the heart on any wallpaper to save it here. Favorites are kept in your browser only.
          </p>
          <Link
            href="/"
            className="inline-flex items-center text-primary hover:underline"
          >
            Browse wallpapers
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          Your Favorites
          <span className="text-muted-foreground font-normal"> ({favorites.length})</span>
        </h1>
        <p className="text-muted-foreground">
          Saved in this browser. Tap a wallpaper to preview it, or the heart to remove it.
        </p>
      </div>

      <WallpaperGrid wallpapers={favorites} onPreview={handlePreview} />

      <WallpaperPreviewModal
        wallpaper={selectedWallpaper}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onNavigate={handleNavigate}
        canNavigatePrev={currentIndex > 0}
        canNavigateNext={currentIndex >= 0 && currentIndex < favorites.length - 1}
      />
    </div>
  )
}

"use client"

import { useState } from "react"
import { Wallpaper } from "@/types/wallpaper"
import { Button } from "@/components/ui/button"
import { Download, Heart, Loader2, MonitorSmartphone, Share2, X, ZoomIn } from "lucide-react"
import ScreenPreview from "@/components/ScreenPreview"
import Image from "next/image"
import { toast } from "sonner"
import { getBlurDataURLClient } from "@/lib/blur-placeholder"
import { imagekitLoader } from "@/lib/imagekit-loader"
import { getOriginalDownloadUrl } from "@/lib/imagekit"
import { wallpaperPath } from "@/lib/wallpaper-url"
import { toggleFavorite, useIsFavorite } from "@/lib/favorites"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"

interface Props {
  wallpaper: Wallpaper
  imageUrl: string
}

export default function WallpaperPageClient({ wallpaper, imageUrl }: Props) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isMockupOpen, setIsMockupOpen] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const isFavorite = useIsFavorite(wallpaper.id)
  const isPortrait = !!(wallpaper.width && wallpaper.height && wallpaper.height > wallpaper.width)

  const handleDownload = async () => {
    if (isDownloading) return
    setIsDownloading(true)
    const toastId = toast.loading("Preparing download...")
    try {
      const response = await fetch(getOriginalDownloadUrl(imageUrl))
      if (!response.ok) throw new Error("Failed to fetch image")
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${wallpaper.title}.jpg`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      toast.success("Downloaded!", { id: toastId })
    } catch {
      toast.error("Download failed. Please try again.", { id: toastId })
    } finally {
      setIsDownloading(false)
    }
  }

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${wallpaperPath(wallpaper)}`
    try {
      if (navigator.share) {
        await navigator.share({ title: wallpaper.title, url: shareUrl })
      } else {
        await navigator.clipboard.writeText(shareUrl)
        toast.success("Link copied!")
      }
    } catch {
      await navigator.clipboard.writeText(shareUrl)
      toast.success("Link copied!")
    }
  }

  return (
    <>
      <div
        className={`relative rounded-lg overflow-hidden border cursor-pointer group ${
          isPortrait ? 'aspect-[9/16] max-w-[min(24rem,33.75dvh)] sm:max-w-sm mx-auto' : 'aspect-[16/10]'
        }`}
        onClick={() => setIsPreviewOpen(true)}
      >
        <Image
          src={imageUrl}
          loader={imagekitLoader}
          alt={wallpaper.title}
          fill
          priority
          className="object-cover"
          sizes={isPortrait ? "(max-width: 640px) 100vw, 384px" : "(max-width: 1024px) 100vw, 66vw"}
          placeholder="blur"
          blurDataURL={getBlurDataURLClient()}
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <ZoomIn className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      <div className="flex gap-3 mt-4">
        <Button onClick={handleDownload} disabled={isDownloading} className="flex-1">
          {isDownloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
          {isDownloading ? "Downloading..." : "Download"}
        </Button>
        <Button variant="outline" onClick={() => setIsMockupOpen(true)}>
          <MonitorSmartphone className="h-4 w-4 sm:mr-2" />
          <span className="sr-only sm:not-sr-only">Try on screen</span>
        </Button>
        <Button variant="outline" onClick={handleShare}>
          <Share2 className="h-4 w-4 sm:mr-2" />
          <span className="sr-only sm:not-sr-only">Share</span>
        </Button>
        <Button
          variant="outline"
          onClick={() => toggleFavorite(wallpaper)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
        >
          <motion.span
            className="inline-flex"
            initial={false}
            animate={isFavorite ? { scale: [1, 1.3, 1] } : { scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Heart className={cn("h-4 w-4 sm:mr-2", isFavorite && "fill-red-500 text-red-500")} />
          </motion.span>
          <span className="sr-only sm:not-sr-only">{isFavorite ? "Saved" : "Save"}</span>
        </Button>
      </div>

      <ScreenPreview
        open={isMockupOpen}
        onClose={() => setIsMockupOpen(false)}
        imageUrl={imageUrl}
        title={wallpaper.title}
        isPortrait={isPortrait}
      />

      <AnimatePresence>
        {isPreviewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
            onClick={() => setIsPreviewOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative max-w-[95vw] max-h-[90dvh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={wallpaper.title}
                className="max-w-full max-h-[85dvh] rounded-lg shadow-2xl object-contain"
              />
              <div className="absolute top-3 right-3 flex gap-2">
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-9 w-9 rounded-full bg-black/50 hover:bg-black/70 text-white border-0"
                  onClick={handleDownload}
                  disabled={isDownloading}
                  aria-label="Download wallpaper"
                >
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-9 w-9 rounded-full bg-black/50 hover:bg-black/70 text-white border-0"
                  onClick={() => setIsPreviewOpen(false)}
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

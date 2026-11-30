"use client"
import { Wallpaper } from "@/types/wallpaper"
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { Heart, Smartphone } from "lucide-react"
import { getImageUrl } from '@/lib/imagekit'
import { getBlurDataURLClient } from '@/lib/blur-placeholder'
import { imagekitLoader } from '@/lib/imagekit-loader'
import { wallpaperPath } from '@/lib/wallpaper-url'
import { toggleFavorite, useIsFavorite } from '@/lib/favorites'
import { cn } from '@/lib/utils'


interface Props {
  wallpapers: Wallpaper[]
  onPreview: (wallpaper: Wallpaper) => void
  isLoading?: boolean
  /** Position of the first card in the full list when a list is split across grids */
  indexOffset?: number
}

export default function WallpaperGrid({ wallpapers, onPreview, isLoading = false, indexOffset = 0 }: Props) {
  if (isLoading) {
    return <LoadingSkeleton />
  }

  const wallpaperCards = wallpapers.map((wallpaper, i) => {
    const index = i + indexOffset
    return (
      <WallpaperCard
        key={wallpaper.id}
        wallpaper={wallpaper}
        index={index}
        onPreview={onPreview}
      />
    )
  })

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 auto-rows-[160px] sm:auto-rows-[200px] lg:auto-rows-[220px] gap-2 sm:gap-3 lg:gap-4" style={{ gridAutoFlow: 'dense' }}>
      {wallpaperCards}
    </div>
  )
}

function WallpaperCard({ wallpaper, index, onPreview }: { wallpaper: Wallpaper; index: number; onPreview: (wallpaper: Wallpaper) => void }) {
  const isFavorite = useIsFavorite(wallpaper.id)

  // Portrait (phone) wallpapers get a tall 1x2 cell so they aren't cropped
  // into wide cells; landscape keeps the mixed bento pattern.
  const isPortrait = !!(wallpaper.width && wallpaper.height && wallpaper.height > wallpaper.width)
  const isLarge = !isPortrait && index % 8 === 0
  const isMedium = !isPortrait && index % 6 === 3
  const isMobileFull = !isPortrait && index % 3 === 0

  const gridClass = isPortrait
    ? "row-span-2"
    : `
    ${isMobileFull ? "col-span-2 sm:col-span-1" : ""} 
    ${isLarge ? "sm:col-span-2 sm:row-span-2" : ""} 
    ${isMedium ? "sm:col-span-2 lg:col-span-2" : ""}
  `.trim()

  return (
    <motion.div
      className={`relative rounded-xl overflow-hidden group cursor-pointer ${gridClass}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.5) }}
      whileHover={{ y: -5 }}
      onClick={() => onPreview(wallpaper)}
    >
      <div className="absolute inset-0 w-full h-full">
        <Image
          src={getImageUrl(wallpaper.imageUrl)}
          loader={imagekitLoader}
          alt={`${wallpaper.title} - free ${wallpaper.category.toLowerCase()} HD wallpaper`}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          sizes={isPortrait
            ? "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            : `
            (max-width: 640px) ${isMobileFull ? '100vw' : '50vw'},
            (max-width: 768px) ${isLarge || isMedium ? '66vw' : '33vw'},
            (max-width: 1024px) ${isLarge || isMedium ? '50vw' : '33vw'},
            ${isLarge || isMedium ? '50vw' : '25vw'}
          `}
          loading={index < 6 ? "eager" : "lazy"}
          placeholder="blur"
          blurDataURL={getBlurDataURLClient()}
        />
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

      <div className="absolute inset-0 p-3 sm:p-4 flex flex-col justify-end transform translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all pointer-events-none">
        <h3 className="text-white font-semibold text-xs sm:text-sm md:text-base line-clamp-2">
          {/* Real link keeps wallpaper pages crawlable; modal preview stays on card click */}
          <Link
            href={wallpaperPath(wallpaper)}
            className="pointer-events-auto hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {wallpaper.title}
          </Link>
        </h3>
      </div>

      {/* The heart is always visible (the text overlay is hover-only), so it
          stays tappable on touch devices. stopPropagation keeps the card's
          preview click working around it. */}
      <motion.button
        type="button"
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `Remove ${wallpaper.title} from favorites` : `Add ${wallpaper.title} to favorites`}
        onClick={(e) => {
          e.stopPropagation()
          toggleFavorite(wallpaper)
        }}
        whileTap={{ scale: 0.8 }}
        className="absolute top-2 right-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-black/50 backdrop-blur-sm text-white transition-colors hover:bg-black/70"
      >
        <motion.span
          className="inline-flex"
          initial={false}
          animate={isFavorite ? { scale: [1, 1.35, 1] } : { scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Heart className={cn("h-4 w-4", isFavorite && "fill-red-500 text-red-500")} />
        </motion.span>
      </motion.button>

      <div className="absolute top-2 left-2 flex items-center gap-1">
        {isPortrait && (
          <div className="bg-black/50 backdrop-blur-sm text-white p-1 sm:p-1.5 rounded-full pointer-events-none" title="Phone wallpaper">
            <Smartphone className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </div>
        )}
        <div className="bg-black/50 backdrop-blur-sm text-white text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full pointer-events-none">
          {wallpaper.category}
        </div>
      </div>
    </motion.div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 auto-rows-[160px] sm:auto-rows-[200px] lg:auto-rows-[220px] gap-2 sm:gap-3 lg:gap-4" style={{ gridAutoFlow: 'dense' }}>
      {[...Array(8)].map((_, i) => {
        const isMobileFull = i % 3 === 0
        const gridClass = `
          ${isMobileFull ? "col-span-2 sm:col-span-1" : ""} 
          ${i % 8 === 0 ? "sm:col-span-2 sm:row-span-2" : ""} 
          ${i % 6 === 3 ? "sm:col-span-2" : ""}
        `.trim()

        return (
          <div 
            key={i} 
            className={`relative rounded-xl overflow-hidden bg-muted animate-pulse ${gridClass}`}
          />
        )
      })}
    </div>
  )
}

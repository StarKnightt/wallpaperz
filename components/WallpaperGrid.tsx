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
import { BENTO_COLUMNS, packBento, type Cell } from '@/lib/bento'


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

  // Positions for each breakpoint's column count (2 / 3 / 4), packed so no
  // cell is left empty. Portrait (phone) wallpapers prefer a tall 1x2 cell.
  const items = wallpapers.map((w, i) => ({ isPortrait: isPortraitWallpaper(w), index: i + indexOffset }))
  const layouts = BENTO_COLUMNS.map((cols) => packBento(items, cols))

  return (
    <div className={GRID_CLASS}>
      {wallpapers.map((wallpaper, i) => (
        <WallpaperCard
          key={wallpaper.id}
          wallpaper={wallpaper}
          index={i + indexOffset}
          cells={layouts.map((l) => l[i])}
          onPreview={onPreview}
        />
      ))}
    </div>
  )
}

const GRID_CLASS = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 auto-rows-[160px] sm:auto-rows-[200px] lg:auto-rows-[220px] gap-2 sm:gap-3 lg:gap-4"

// Each card reads its base / sm / lg position from CSS variables.
const CELL_CLASS = "[grid-column:var(--gc2)] [grid-row:var(--gr2)] sm:[grid-column:var(--gc3)] sm:[grid-row:var(--gr3)] lg:[grid-column:var(--gc4)] lg:[grid-row:var(--gr4)]"

function isPortraitWallpaper(w: Wallpaper) {
  return !!(w.width && w.height && w.height > w.width)
}

function cellStyle(cells: Cell[]): React.CSSProperties {
  const style: Record<string, string> = {}
  cells.forEach((c, k) => {
    const cols = BENTO_COLUMNS[k]
    style[`--gc${cols}`] = `${c.col} / span ${c.w}`
    style[`--gr${cols}`] = `${c.row} / span ${c.h}`
  })
  return style as React.CSSProperties
}

function WallpaperCard({ wallpaper, index, cells, onPreview }: { wallpaper: Wallpaper; index: number; cells: Cell[]; onPreview: (wallpaper: Wallpaper) => void }) {
  const isFavorite = useIsFavorite(wallpaper.id)
  const isPortrait = isPortraitWallpaper(wallpaper)
  const [base, sm, lg] = cells

  return (
    <motion.div
      className={`relative rounded-xl overflow-hidden group cursor-pointer ${CELL_CLASS}`}
      style={cellStyle(cells)}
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
          sizes={`(max-width: 640px) ${Math.round((base.w / 2) * 100)}vw, (max-width: 1024px) ${Math.round((sm.w / 3) * 100)}vw, ${Math.round((lg.w / 4) * 100)}vw`}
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
  const items = Array.from({ length: 8 }, (_, i) => ({ isPortrait: false, index: i }))
  const layouts = BENTO_COLUMNS.map((cols) => packBento(items, cols))
  return (
    <div className={GRID_CLASS}>
      {items.map((_, i) => (
        <div
          key={i}
          className={`relative rounded-xl overflow-hidden bg-muted animate-pulse ${CELL_CLASS}`}
          style={cellStyle(layouts.map((l) => l[i]))}
        />
      ))}
    </div>
  )
}

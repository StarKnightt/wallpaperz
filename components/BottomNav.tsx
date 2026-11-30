"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { Home, Sparkles, Package, Info, Heart } from "lucide-react"
import { cn } from "@/lib/utils"
import { useBottomAnchorAd } from "@/lib/hooks/useBottomAnchorAd"
import { useFavoritesCount } from "@/lib/favorites"

export default function BottomNav() {
  const pathname = usePathname()
  const hiddenByAnchorAd = useBottomAnchorAd()
  const favoritesCount = useFavoritesCount()
  
  const navItems = [
    {
      name: 'Home',
      href: '/',
      icon: Home
    },
    {
      name: 'AI Generate',
      href: '/ai-generate',
      icon: Sparkles
    },
    {
      name: 'Packs',
      href: '/packs',
      icon: Package
    },
    {
      name: 'Favorites',
      href: '/favorites',
      icon: Heart
    },
    {
      name: 'About',
      href: '/about',
      icon: Info
    }
  ]

  return (
    <div
      className={cn(
        "lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-t transition-transform duration-200",
        hiddenByAnchorAd && "translate-y-full pointer-events-none"
      )}
      aria-hidden={hiddenByAnchorAd || undefined}
    >
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex flex-col items-center py-2 px-2 min-w-[3.5rem]",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <span className="relative mb-1">
                <item.icon className={cn(
                  "h-5 w-5",
                  isActive ? "text-primary" : "text-muted-foreground"
                )} />
                {item.name === 'Favorites' && favoritesCount > 0 && (
                  <span className="absolute -top-1 -right-2 flex h-3.5 min-w-[0.875rem] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-medium leading-none text-primary-foreground">
                    {favoritesCount > 99 ? "99+" : favoritesCount}
                  </span>
                )}
              </span>
              <span className="text-xs font-medium">{item.name}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
} 
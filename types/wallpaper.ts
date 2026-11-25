export type WallpaperCategory = "Abstract" | "Anime" | "Art" | "Cars" | "City" | "Fantasy" | "Gaming" | "Nature" | "People" | "Space" | "Technology" | "Other" | "Minimalist" | "Code-drawn" | "4k"

export interface Wallpaper {
  id: string
  title: string
  imageUrl: string
  category: WallpaperCategory
  description: string
  source: string;    
  sourceUrl?: string; 
  width?: number    
  height?: number   
  fileSize?: number  
  tags?: string[]
  /** True when the file has an ImageKit focus area (customCoordinates); device crops then use fo-custom. */
  focusArea?: boolean
}
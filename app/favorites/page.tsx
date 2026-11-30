import type { Metadata } from "next"
import FavoritesClient from "./FavoritesClient"

export const metadata: Metadata = {
  title: "Your Favorites",
  description:
    "Wallpapers you saved to favorites, stored privately in your browser. Revisit and download the ones you loved.",
  alternates: { canonical: "/favorites" },
}

export default function FavoritesPage() {
  return <FavoritesClient />
}

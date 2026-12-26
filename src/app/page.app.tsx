import { HeroWallpaper } from "@/components/home/HeroWallpaper";
import { HomeScreen } from "@/components/app/HomeScreen";

export default function HomePage() {
  return <HomeScreen art={<HeroWallpaper themed />} />;
}

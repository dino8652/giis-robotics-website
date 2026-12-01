import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name, short_name: "GIIS Robotics", description: site.tagline.join(" "), start_url: "/", display: "standalone",
    background_color: "#eceef1", theme_color: "#eceef1",
    icons: [{ src: "/assets/brand/logo-square.jpg", sizes: "any", type: "image/jpeg" }, { src: "/assets/img/mark.svg", sizes: "any", type: "image/svg+xml" }],
  };
}

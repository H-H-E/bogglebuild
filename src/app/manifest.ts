import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Boggle Build",
    short_name: "Boggle Build",
    description: "A hands-on Fry 1000 word lab.",
    start_url: "/play?mode=tablet",
    display: "standalone",
    background_color: "#f7f5ee",
    theme_color: "#214f40",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}

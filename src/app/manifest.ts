import type { MetadataRoute } from "next";

// Tells phones the app's name, colours and icon for the home screen.
// iPhones take their icon from apple-icon.png in this folder. Android phones
// use the two icons listed here.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Onpace",
    short_name: "Onpace",
    description: "Turn yearly goals into weekly steps and stay on pace together.",
    start_url: "/",
    // "browser" opens the app in the normal browser. Sign-in links from email
    // open there too, so the person stays signed in when they tap the icon.
    display: "browser",
    background_color: "#F4F5FA",
    theme_color: "#F4F5FA",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // "maskable" lets Android cut the icon into its own shape.
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

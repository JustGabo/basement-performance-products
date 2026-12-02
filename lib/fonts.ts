import { Geist } from "next/font/google";
import localFont from "next/font/local";

export const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

/** Self-hosted so CI/build does not need to reach Google Fonts. */
export const oswald = localFont({
  src: [
    { path: "../app/fonts/oswald-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../app/fonts/oswald-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../app/fonts/oswald-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-oswald",
  display: "swap",
});
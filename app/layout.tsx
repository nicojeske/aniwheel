import type {Metadata, Viewport} from "next";
import "./globals.css";
import Providers from "@/app/Providers";
import {fontVariables} from "@/app/fonts";

export const metadata: Metadata = {
    title: "Aniwheel",
    description: "Spin the wheel to select an anime to watch with your friends!",
};

export const viewport: Viewport = {
    themeColor: [
        {media: "(prefers-color-scheme: light)", color: "#ffcf24"},
        {media: "(prefers-color-scheme: dark)", color: "#8c1d18"},
    ],
};

export default function RootLayout({children}: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en">
        <body className={`${fontVariables} antialiased`}>
        <Providers>
            {children}
        </Providers>
        </body>
        </html>
    );
}

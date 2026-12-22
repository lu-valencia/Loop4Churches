import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const ui = Archivo({ subsets: ["latin"], variable: "--font-ui" });

export const metadata: Metadata = {
  title: "Loop4Churches — Fondos en loop para letras de adoración",
  description:
    "Crea fondos animados en loop, profesionales, para proyectar letras en pantallas de cualquier dimensión.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@800&family=Oswald:wght@600&family=Playfair+Display:wght@700&family=Bebas+Neue&family=Anton&family=Cinzel:wght@700&family=Lora:wght@700&family=Pacifico&family=Dancing+Script:wght@700&display=swap" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem('l4c-theme');const d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='light'}`,
          }}
        />
      </head>
      <body className={ui.variable}>{children}</body>
    </html>
  );
}

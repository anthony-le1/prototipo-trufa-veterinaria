import type { Metadata } from "next";
import { Figtree, Familjen_Grotesk, Caprasimo } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

// Tipografías del prototipo, alojadas con el sitio (sin pedirlas a Google desde el navegador)
const texto = Figtree({
  variable: "--fuente-texto",
  subsets: ["latin"],
});

const titulos = Familjen_Grotesk({
  variable: "--fuente-titulos",
  subsets: ["latin"],
});

const portada = Caprasimo({
  variable: "--fuente-portada",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Trufa",
  description:
    "Sistema web para veterinarias con peluquería: sitio público con reservas, tablero del día, carnet digital de la mascota y agente de WhatsApp.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // La CSP con nonce exige renderizado dinámico (ver src/proxy.ts)
  await connection();

  return (
    <html
      lang="es"
      className={`${texto.variable} ${titulos.variable} ${portada.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

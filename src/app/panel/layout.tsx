import type { Metadata } from "next";

// El panel es privado: los buscadores no deben indexar ninguna de sus pantallas
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return children;
}

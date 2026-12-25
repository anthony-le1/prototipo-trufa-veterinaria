import Link from "next/link";
import "./sitio.css";

export default function SitioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="relative z-10 mx-auto flex h-[72px] w-[min(1440px,100%-40px)] items-center gap-6">
        <Link href="/" className="font-portada text-2xl">
          Trufa
        </Link>
        <nav aria-label="Secciones" className="ml-auto hidden gap-1 sm:flex">
          {[
            { href: "/#servicios", texto: "Servicios" },
            { href: "/#cortes", texto: "Cortes" },
            { href: "/#horario", texto: "Horario" },
          ].map((e) => (
            <a
              key={e.href}
              href={e.href}
              className="inline-flex min-h-11 items-center rounded-full px-4 font-medium transition hover:bg-secondary"
            >
              {e.texto}
            </a>
          ))}
        </nav>
        <a
          href="/reservar"
          className="ml-auto inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground hover:bg-marca-frambuesa sm:ml-0"
        >
          Reservar
        </a>
      </header>
      {children}
    </>
  );
}

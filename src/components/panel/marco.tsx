import { LogOut, Siren } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NOMBRE_ROL, type Rol } from "@/lib/roles";

type Enlace = { href: string; texto: string };

// Cabecera y menú del panel. Cada módulo agrega aquí su enlace cuando exista (S2 en adelante).
export function Marco({
  negocio,
  usuario,
  rol,
  emergencias = 0,
  children,
}: {
  negocio: string;
  usuario: string;
  rol: Rol;
  emergencias?: number;
  children: React.ReactNode;
}) {
  const enlaces: Enlace[] = [
    { href: "/panel", texto: "Inicio" },
    { href: "/panel/tablero", texto: "Tablero" },
    { href: "/panel/agenda", texto: "Agenda" },
    { href: "/panel/mascotas", texto: "Mascotas" },
    ...(rol !== "peluquero" ? [{ href: "/panel/conversaciones", texto: "Mensajes" }] : []),
    { href: "/panel/servicios", texto: "Servicios" },
    { href: "/panel/horario", texto: "Horario" },
    ...(rol === "gerencia"
      ? [
          { href: "/panel/usuarios", texto: "Usuarios" },
          { href: "/panel/auditoria", texto: "Auditoría" },
        ]
      : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <p className="font-portada text-2xl">Trufa</p>
          <nav aria-label="Panel" className="flex flex-wrap gap-1">
            {enlaces.map((e) => (
              <Link
                key={e.href}
                href={e.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium hover:bg-marca-tinta-2"
              >
                {e.texto}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <p className="text-right leading-tight">
              <span className="block font-medium">{usuario}</span>
              <span className="opacity-80">
                {NOMBRE_ROL[rol]} · {negocio}
              </span>
            </p>
            <form action="/panel/salir" method="post">
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                aria-label="Cerrar sesión"
                className="text-primary-foreground hover:bg-marca-tinta-2 hover:text-primary-foreground"
              >
                <LogOut aria-hidden />
              </Button>
            </form>
          </div>
        </div>
      </header>
      {emergencias > 0 && (
        <a
          href="/panel/conversaciones"
          role="alert"
          className="flex min-h-12 items-center justify-center gap-2 bg-destructive px-4 py-2 text-center font-semibold text-white"
        >
          <Siren aria-hidden className="size-5" />
          {emergencias === 1
            ? "Hay una emergencia por WhatsApp esperando respuesta"
            : `Hay ${emergencias} emergencias por WhatsApp esperando respuesta`}
        </a>
      )}
      <div id="contenido" className="flex flex-1 flex-col">
        {children}
      </div>
    </div>
  );
}

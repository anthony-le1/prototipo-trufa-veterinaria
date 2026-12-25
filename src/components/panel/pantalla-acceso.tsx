import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// Marco de las pantallas sin sesión completa: acceso, recuperación, verificación y contraseña.
// Sin animaciones: en el panel importa trabajar rápido (README, Diseño).
export function PantallaAcceso({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-marca-crema p-6">
      <p className="font-portada text-4xl text-marca-frambuesa" aria-hidden>
        Trufa
      </p>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="font-titulos text-2xl leading-tight font-medium tracking-[-0.03em]">
              {titulo}
            </h1>
          </CardTitle>
          {descripcion && <CardDescription>{descripcion}</CardDescription>}
        </CardHeader>
        <CardContent className="grid gap-4">{children}</CardContent>
      </Card>
    </main>
  );
}

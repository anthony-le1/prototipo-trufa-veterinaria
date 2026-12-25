import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Piezas de formulario del panel, para no repetir etiqueta + campo en cada pantalla
export function Campo({
  id,
  etiqueta,
  className,
  ...props
}: { id: string; etiqueta: string } & React.ComponentProps<"input">) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>{etiqueta}</Label>
      <Input id={id} name={props.name ?? id} {...props} />
    </div>
  );
}

export function Casilla({
  id,
  etiqueta,
  ...props
}: { id: string; etiqueta: string } & React.ComponentProps<"input">) {
  return (
    <label htmlFor={id} className="inline-flex min-h-11 items-center gap-2 text-sm">
      <input id={id} type="checkbox" className="size-5 accent-primary" {...props} />
      {etiqueta}
    </label>
  );
}

export const claseSelect = "h-11 w-full rounded-full border border-input bg-card px-4";

export function Mensaje({ estado }: { estado: { ok?: string; error?: string } | null }) {
  if (estado?.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {estado.error}
      </p>
    );
  if (estado?.ok)
    return (
      <p role="status" className="text-sm">
        {estado.ok}
      </p>
    );
  return null;
}

import { Campo, claseSelect } from "@/components/panel/campos";
import { Label } from "@/components/ui/label";
import { NOMBRE_TAMANO, TAMANOS } from "@/lib/precios";

export type MascotaFormulario = {
  nombre: string;
  especie: string;
  raza: string | null;
  tamano: string;
  nacimiento: string | null;
  alergias: string | null;
  notas_manejo: string | null;
};

// Campos de la ficha, compartidos por el alta y la edición
export function CamposMascota({ m }: { m?: MascotaFormulario }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="nombre" etiqueta="Nombre" required maxLength={40} defaultValue={m?.nombre} />
        <Campo id="raza" etiqueta="Raza" maxLength={60} defaultValue={m?.raza ?? ""} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="especie">Especie</Label>
          <select
            id="especie"
            name="especie"
            defaultValue={m?.especie ?? "perro"}
            className={claseSelect}
          >
            <option value="perro">Perro</option>
            <option value="gato">Gato</option>
          </select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="tamano">Tamaño</Label>
          <select
            id="tamano"
            name="tamano"
            defaultValue={m?.tamano ?? ""}
            required
            className={claseSelect}
          >
            <option value="" disabled>
              Elige
            </option>
            {TAMANOS.map((t) => (
              <option key={t} value={t}>
                {NOMBRE_TAMANO[t]}
              </option>
            ))}
          </select>
        </div>
        <Campo
          id="nacimiento"
          etiqueta="Nacimiento"
          type="date"
          defaultValue={m?.nacimiento ?? ""}
        />
      </div>
      <Campo id="alergias" etiqueta="Alergias" maxLength={300} defaultValue={m?.alergias ?? ""} />
      <div className="grid gap-2">
        <Label htmlFor="notas_manejo">Notas de manejo (qué le asusta, cómo tratarla)</Label>
        <textarea
          id="notas_manejo"
          name="notas_manejo"
          maxLength={500}
          rows={3}
          defaultValue={m?.notas_manejo ?? ""}
          className="rounded-lg border border-input bg-card px-4 py-3"
        />
        <p className="text-xs text-muted-foreground">
          Solo datos de la mascota. No escribas datos de salud del dueño.
        </p>
      </div>
    </>
  );
}

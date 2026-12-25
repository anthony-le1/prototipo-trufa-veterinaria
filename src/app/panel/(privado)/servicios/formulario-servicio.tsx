"use client";

import { useActionState } from "react";
import { Campo, Casilla, claseSelect, Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NOMBRE_TAMANO, NOMBRE_TIPO, TAMANOS, TIPOS_SERVICIO, type Tamano } from "@/lib/precios";
import { IMAGENES_SERVICIO } from "@/lib/schemas/servicios";
import { guardarServicio } from "./actions";

export type ServicioPanel = {
  id?: string;
  nombre: string;
  tipo: string;
  descripcion: string | null;
  precio_base: number;
  duracion_min: number;
  recargo_nudos: number;
  minutos_nudos: number;
  imagen: string | null;
  en_portada: boolean;
  visible_en_web: boolean;
  activo: boolean;
  tamanos: { tamano: Tamano; recargo: number; minutos_extra: number }[];
};

export const SERVICIO_NUEVO: ServicioPanel = {
  nombre: "",
  tipo: "bano",
  descripcion: "",
  precio_base: 0,
  duracion_min: 60,
  recargo_nudos: 0,
  minutos_nudos: 0,
  imagen: null,
  en_portada: false,
  visible_en_web: true,
  activo: true,
  tamanos: TAMANOS.map((t) => ({ tamano: t, recargo: 0, minutos_extra: 0 })),
};

// Solo gerencia edita; el resto del equipo ve los mismos datos sin poder cambiarlos
export function FormularioServicio({
  servicio,
  editable,
}: {
  servicio: ServicioPanel;
  editable: boolean;
}) {
  const [estado, accion, pendiente] = useActionState(guardarServicio, null);
  const p = servicio.id ?? "nuevo";
  const recargo = (t: Tamano) => servicio.tamanos.find((x) => x.tamano === t);

  return (
    <form action={accion} className="grid gap-4">
      <fieldset disabled={!editable || pendiente} className="grid gap-4">
        {servicio.id && <input type="hidden" name="id" value={servicio.id} />}
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Campo
            id={`${p}-nombre`}
            name="nombre"
            etiqueta="Nombre"
            defaultValue={servicio.nombre}
          />
          <div className="grid gap-2">
            <Label htmlFor={`${p}-tipo`}>Tipo</Label>
            <select
              id={`${p}-tipo`}
              name="tipo"
              defaultValue={servicio.tipo}
              className={claseSelect}
            >
              {TIPOS_SERVICIO.map((t) => (
                <option key={t} value={t}>
                  {NOMBRE_TIPO[t]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <Campo
          id={`${p}-descripcion`}
          name="descripcion"
          etiqueta="Descripción (se ve en la web)"
          defaultValue={servicio.descripcion ?? ""}
          maxLength={160}
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Campo
            id={`${p}-precio`}
            name="precio_base"
            etiqueta="Precio base ($)"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={servicio.precio_base}
          />
          <Campo
            id={`${p}-duracion`}
            name="duracion_min"
            etiqueta="Duración (min)"
            type="number"
            min="5"
            defaultValue={servicio.duracion_min}
          />
          <Campo
            id={`${p}-nudos`}
            name="recargo_nudos"
            etiqueta="Con nudos (+$)"
            type="number"
            step="0.01"
            min="0"
            defaultValue={servicio.recargo_nudos}
          />
          <Campo
            id={`${p}-min-nudos`}
            name="minutos_nudos"
            etiqueta="Con nudos (+min)"
            type="number"
            min="0"
            defaultValue={servicio.minutos_nudos}
          />
        </div>

        <fieldset className="grid gap-2 rounded-lg bg-background p-4">
          <legend className="text-sm font-medium">Según el tamaño</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {TAMANOS.map((t) => (
              <div key={t} className="grid grid-cols-2 gap-2">
                <Campo
                  id={`${p}-recargo-${t}`}
                  name={`recargo_${t}`}
                  etiqueta={`${NOMBRE_TAMANO[t]} (+$)`}
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={recargo(t)?.recargo ?? 0}
                />
                <Campo
                  id={`${p}-minutos-${t}`}
                  name={`minutos_${t}`}
                  etiqueta="(+min)"
                  type="number"
                  min="0"
                  defaultValue={recargo(t)?.minutos_extra ?? 0}
                />
              </div>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-[1fr_2fr] sm:items-end">
          <div className="grid gap-2">
            <Label htmlFor={`${p}-imagen`}>Foto</Label>
            <select
              id={`${p}-imagen`}
              name="imagen"
              defaultValue={servicio.imagen ?? ""}
              className={claseSelect}
            >
              <option value="">Sin foto</option>
              {IMAGENES_SERVICIO.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-x-5">
            <Casilla
              id={`${p}-web`}
              name="visible_en_web"
              etiqueta="Se ve en la web"
              defaultChecked={servicio.visible_en_web}
            />
            <Casilla
              id={`${p}-portada`}
              name="en_portada"
              etiqueta="Botón en la portada"
              defaultChecked={servicio.en_portada}
            />
            <Casilla
              id={`${p}-activo`}
              name="activo"
              etiqueta="Activo"
              defaultChecked={servicio.activo}
            />
          </div>
        </div>
      </fieldset>

      {editable && (
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : servicio.id ? "Guardar cambios" : "Crear servicio"}
          </Button>
          <Mensaje estado={estado} />
        </div>
      )}
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { Campo, claseSelect, Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { crearEnlaceCarnet, registrarPeso, registrarVacuna, revocarEnlacesCarnet } from "./actions";

export function FormularioVacuna({ mascota, hoy }: { mascota: string; hoy: string }) {
  const [estado, accion, pendiente] = useActionState(registrarVacuna, null);
  return (
    <form action={accion} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="mascota" value={mascota} />
      <div className="grid gap-2">
        <Label htmlFor="tipo">Tipo</Label>
        <select id="tipo" name="tipo" className={claseSelect} defaultValue="vacuna">
          <option value="vacuna">Vacuna</option>
          <option value="desparasitacion">Desparasitación</option>
        </select>
      </div>
      <Campo
        id="nombre-vacuna"
        name="nombre"
        etiqueta="Nombre"
        required
        maxLength={60}
        placeholder="Séxtuple"
      />
      <Campo
        id="aplicada"
        name="aplicada"
        etiqueta="Aplicada el"
        type="date"
        required
        max={hoy}
        defaultValue={hoy}
      />
      <Campo
        id="proxima"
        name="proxima"
        etiqueta="Próxima dosis (opcional)"
        type="date"
        min={hoy}
      />
      <Campo id="lote" name="lote" etiqueta="Lote (opcional)" maxLength={40} />
      <div className="flex items-end">
        <Button type="submit" disabled={pendiente} className="w-full">
          {pendiente ? "Guardando…" : "Registrar vacuna"}
        </Button>
      </div>
      <div className="sm:col-span-2">
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}

export function FormularioPeso({ mascota, hoy }: { mascota: string; hoy: string }) {
  const [estado, accion, pendiente] = useActionState(registrarPeso, null);
  return (
    <form action={accion} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <input type="hidden" name="mascota" value={mascota} />
      <Campo
        id="kg"
        name="kg"
        etiqueta="Peso (kg)"
        type="number"
        step="0.01"
        min="0.1"
        max="149"
        required
        inputMode="decimal"
      />
      <Campo
        id="fecha-peso"
        name="fecha"
        etiqueta="Fecha"
        type="date"
        required
        max={hoy}
        defaultValue={hoy}
      />
      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Guardando…" : "Registrar peso"}
      </Button>
      <div className="sm:col-span-3">
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}

export function EnlaceCarnet({ mascota, activo }: { mascota: string; activo: boolean }) {
  const [creado, crear, creando] = useActionState(crearEnlaceCarnet, null);
  const [revocado, revocar, revocando] = useActionState(revocarEnlacesCarnet, null);
  const [copiado, setCopiado] = useState(false);
  // El último en responder manda: un enlace revocado después ya no se muestra
  const revocadoDespues = (revocado?.en ?? 0) > (creado?.en ?? 0);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <form action={crear}>
          <input type="hidden" name="mascota" value={mascota} />
          <Button type="submit" disabled={creando}>
            {creando ? "Creando…" : activo ? "Crear enlace nuevo" : "Crear enlace"}
          </Button>
        </form>
        {activo && (
          <form action={revocar}>
            <input type="hidden" name="mascota" value={mascota} />
            <Button type="submit" variant="outline" disabled={revocando}>
              {revocando ? "Revocando…" : "Revocar enlace"}
            </Button>
          </form>
        )}
      </div>
      {creado?.enlace && !revocadoDespues && (
        <div className="grid gap-2 rounded-lg bg-card p-3">
          <Label htmlFor="enlace-carnet">Enlace para el dueño</Label>
          <div className="flex flex-wrap gap-2">
            <input
              id="enlace-carnet"
              readOnly
              value={creado.enlace}
              onFocus={(e) => e.currentTarget.select()}
              className="h-11 min-w-0 flex-1 rounded-full border border-input bg-background px-4 text-sm"
            />
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(creado.enlace!);
                setCopiado(true);
              }}
            >
              {copiado ? "Copiado" : "Copiar"}
            </Button>
          </div>
        </div>
      )}
      <Mensaje estado={revocadoDespues ? revocado : creado} />
      {revocado?.error && <Mensaje estado={revocado} />}
    </div>
  );
}

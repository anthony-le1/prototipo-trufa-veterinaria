"use client";

import { useActionState } from "react";
import { Campo, claseSelect, Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { anularVacuna, editarConsulta, registrarConsulta } from "./actions";

const claseTexto = "rounded-lg border border-input bg-card px-4 py-3 text-sm";

type Nota = {
  id: string;
  motivo: string;
  hallazgos: string | null;
  diagnostico: string | null;
  tratamiento: string | null;
};

function CamposNota({ prefijo, nota }: { prefijo: string; nota?: Nota }) {
  const textos = [
    ["hallazgos", "Hallazgos del examen", 2000, nota?.hallazgos],
    ["diagnostico", "Diagnóstico", 500, nota?.diagnostico],
    ["tratamiento", "Tratamiento e indicaciones", 2000, nota?.tratamiento],
  ] as const;
  return (
    <>
      <Campo
        id={`${prefijo}-motivo`}
        name="motivo"
        etiqueta="Motivo de la consulta"
        required
        minLength={3}
        maxLength={200}
        defaultValue={nota?.motivo}
        className="sm:col-span-2"
      />
      {textos.map(([campo, etiqueta, max, valor]) => (
        <div key={campo} className="grid gap-2 sm:col-span-2">
          <Label htmlFor={`${prefijo}-${campo}`}>{etiqueta} (opcional)</Label>
          <textarea
            id={`${prefijo}-${campo}`}
            name={campo}
            maxLength={max}
            rows={campo === "diagnostico" ? 2 : 3}
            defaultValue={valor ?? ""}
            className={claseTexto}
          />
        </div>
      ))}
    </>
  );
}

export function FormularioConsulta({
  mascota,
  hoy,
  citas,
}: {
  mascota: string;
  hoy: string;
  citas: { id: string; etiqueta: string }[];
}) {
  const [estado, accion, pendiente] = useActionState(registrarConsulta, null);
  return (
    // key: al guardar, el formulario se vacía para la siguiente nota
    <form key={estado?.en} action={accion} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="mascota" value={mascota} />
      <Campo
        id="fecha-consulta"
        name="fecha"
        etiqueta="Fecha"
        type="date"
        required
        max={hoy}
        defaultValue={hoy}
      />
      <div className="grid gap-2">
        <Label htmlFor="cita-consulta">Cita (opcional)</Label>
        <select
          id="cita-consulta"
          name="cita"
          className={claseSelect}
          defaultValue={citas[0]?.id ?? ""}
        >
          <option value="">Sin cita</option>
          {citas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.etiqueta}
            </option>
          ))}
        </select>
      </div>
      <CamposNota prefijo="nueva" />
      <p className="text-xs text-muted-foreground sm:col-span-2">
        Puedes corregir la nota durante 24 horas. Después queda cerrada y se agrega otra.
      </p>
      <Button type="submit" disabled={pendiente} className="sm:col-span-2 sm:justify-self-start">
        {pendiente ? "Guardando…" : "Guardar nota"}
      </Button>
      <div className="sm:col-span-2">
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}

export function EditarConsulta({ mascota, nota }: { mascota: string; nota: Nota }) {
  const [estado, accion, pendiente] = useActionState(editarConsulta, null);
  return (
    <details className="rounded-lg bg-muted p-3">
      <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
        Corregir nota
      </summary>
      <form action={accion} className="grid gap-3 pt-3 sm:grid-cols-2">
        <input type="hidden" name="mascota" value={mascota} />
        <input type="hidden" name="consulta" value={nota.id} />
        <CamposNota prefijo={`editar-${nota.id}`} nota={nota} />
        <Button type="submit" disabled={pendiente} className="sm:col-span-2 sm:justify-self-start">
          {pendiente ? "Guardando…" : "Guardar corrección"}
        </Button>
        <div className="sm:col-span-2">
          <Mensaje estado={estado} />
        </div>
      </form>
    </details>
  );
}

export function AnularVacuna({ mascota, vacuna }: { mascota: string; vacuna: string }) {
  const [estado, accion, pendiente] = useActionState(anularVacuna, null);
  return (
    <details className="text-sm">
      <summary className="min-h-11 cursor-pointer content-center text-muted-foreground underline">
        Anular
      </summary>
      <form action={accion} className="grid gap-2 pt-2">
        <input type="hidden" name="mascota" value={mascota} />
        <input type="hidden" name="vacuna" value={vacuna} />
        <Campo
          id={`motivo-${vacuna}`}
          name="motivo"
          etiqueta="¿Por qué se anula?"
          required
          minLength={3}
          maxLength={200}
          placeholder="Se cargó en otra mascota"
        />
        <Button type="submit" variant="outline" disabled={pendiente}>
          {pendiente ? "Anulando…" : "Anular vacuna"}
        </Button>
        <Mensaje estado={estado} />
      </form>
    </details>
  );
}

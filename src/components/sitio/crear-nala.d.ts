// Tipos de la animación heredada (crear-nala.js)
export type EstadoNala = { giro: number; sube: number; baja: number; lx: number; ly: number };

export type Nala = {
  gesto: (nombre: string, segundos?: number) => void;
  mirar: (x: number, y: number) => void;
  ver: (visible: boolean) => void;
  actual: () => string;
  foto: (nombre: string, segundos: number) => void;
  alCuadro?: (estado: EstadoNala) => void;
};

export function crearNala(lienzo: HTMLCanvasElement, listo?: () => void): Nala | null;

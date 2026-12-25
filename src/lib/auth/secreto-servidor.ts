// Demuestra a la base que la petición viene de este servidor y no de alguien con la clave pública
// (D-17). Solo para Server Actions: sin el prefijo NEXT_PUBLIC_, nunca llega al navegador.
export const secretoServidor = () => process.env.SERVIDOR_SECRETO ?? "";

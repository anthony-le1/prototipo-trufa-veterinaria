// Enlace a WhatsApp con un mensaje escrito. Sin número, WhatsApp deja elegir el chat.
export function enlaceWhatsApp(numero: string | null | undefined, mensaje: string) {
  const texto = encodeURIComponent(mensaje);
  return numero ? `https://wa.me/${numero}?text=${texto}` : `https://wa.me/?text=${texto}`;
}

// Celulares de Ecuador: se guardan siempre como 593 + 9 dígitos (igual que duenos.celular).
// Acepta "0991234567", "991234567", "+593 99 123 4567" o "593991234567".
export function normalizarCelular(texto: string): string | null {
  const d = texto.replace(/\D/g, "");
  if (/^5939\d{8}$/.test(d)) return d;
  if (/^09\d{8}$/.test(d)) return `593${d.slice(1)}`;
  if (/^9\d{8}$/.test(d)) return `593${d}`;
  return null;
}

// 593991234567 → 099 123 4567
export function mostrarCelular(celular: string) {
  const local = `0${celular.slice(3)}`;
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

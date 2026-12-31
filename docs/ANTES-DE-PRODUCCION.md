# Antes de producción

Lista obligatoria de Trufa. **Mientras quede una casilla sin marcar, no se cargan datos reales ni se entrega a un cliente.** Al marcar una, anota la fecha y cómo se comprobó.

Vuelve al [README](../README.md). El detalle técnico está en [Seguridad](SEGURIDAD.md) y el legal en [Cumplimiento](CUMPLIMIENTO.md).

## 1. Dependencias

- [ ] **Activar Dependabot:** copiar [`plantillas/dependabot.yml`](plantillas/dependabot.yml) a `.github/dependabot.yml`. Avisa cada semana de actualizaciones; ninguna se aplica sola.
- [ ] En GitHub, *Settings › Advanced Security*: activar las alertas de Dependabot y el escaneo de secretos, si están disponibles para el repositorio.
- [ ] `npm audit` sin hallazgos altos ni críticos.

## 2. Accesos y secretos

- [ ] Las pruebas de RLS pasan: un negocio no lee ni cambia nada de otro.
- [ ] La clave de servicio de Supabase solo se usa en el servidor, en archivos con `server-only`.
- [ ] Verificación en dos pasos en GitHub, Vercel, Supabase, Meta, el dominio y el correo que recupera esas cuentas.
- [ ] Claves nuevas para producción, distintas de las de desarrollo.
- [ ] Ningún secreto en el código ni en el historial de Git.
- [ ] Cada persona entra con su propia cuenta y solo con los permisos que necesita.

## 3. Infraestructura

- [ ] Vercel Pro: el plan Hobby no permite uso comercial.
- [ ] Turnstile y límite de intentos activos en acceso, recuperación y formularios públicos.
- [ ] Desarrollo y producción separados. En desarrollo solo hay datos ficticios.
- [ ] OWASP ZAP sin hallazgos altos.

## 4. Si nos atacan

- [ ] Respaldo diario, cifrado y en **otra cuenta o proveedor**. Quien entre al sistema no debe poder borrarlo.
- [ ] Restauración probada de principio a fin, con el tiempo que tomó anotado.
- [ ] Aviso automático si el sitio se cae o si suben los errores o los intentos de acceso.
- [ ] El negocio sabe cómo trabajar un día sin el sistema.
- [ ] Protocolo de incidentes escrito, con nombres y teléfonos.

## 5. Datos y contrato

- [ ] Contrato firmado, con el encargo de datos revisado por un abogado.
- [ ] Solo se piden los datos necesarios. Lo que no se guarda no se puede robar.
- [ ] Política de privacidad publicada y consentimientos sin casillas premarcadas.

## 6. Después de entregar

| Cada cuánto | Qué |
|---|---|
| Semana | Revisar las propuestas de Dependabot y las alertas |
| Mes | Restaurar un respaldo y revisar quién tiene acceso |
| Tres meses | Cambiar claves de producción y repetir OWASP ZAP |
| Al salir una persona | Quitar su acceso ese mismo día |

Este trabajo cuesta tiempo: va incluido en el precio mensual.

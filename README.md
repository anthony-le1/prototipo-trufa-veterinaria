# Trufa · Veterinaria y peluquería canina

Sitio y tablero para una veterinaria con peluquería: reserva de baño y corte, carnet de la mascota y avisos.

![Portada de Trufa](docs/portada.jpg)

> Prototipo de demostración. La marca, las personas, los precios y las cifras son ficticios, y nada se guarda en un servidor.

## Cómo abrirlo

No necesita instalación ni compilación. Desde la carpeta del proyecto:

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000`. También funciona con la extensión Live Server de VS Code. Evita abrir `index.html` con doble clic: algunas animaciones necesitan un servidor para cargar las fotos.

## Manual de uso

- **Cambiar de vista:** pestaña **Equipo**.
- **Agente de WhatsApp:** botón verde abajo a la derecha. Abre un menú y un chat con respuestas preparadas; también responde a palabras clave.
- **Animación:** Entrada con el antes y el después del baño.
- **Animación:** Nala, una perrita de foto real, parpadea, saca la lengua y sigue el cursor (WebGL sobre una sola foto).
- **Animación:** Comparador de antes y después con barra deslizante.
- **Movimiento reducido:** si el equipo tiene activada esa opción de accesibilidad, las animaciones se reducen o se omiten.

## Manual técnico

HTML, CSS y JavaScript sin framework. Las tipografías se cargan desde Google Fonts.

```text
index.html                 Estructura de la página
css/estilos.css            Estilos
js/agente-whatsapp.js      Menú y conversación de demostración del agente de WhatsApp
js/app.js                  Lógica del sitio y del panel, con los datos de ejemplo
js/mascota-animada.js      Animación de la mascota a partir de una sola foto (WebGL)
img/                       Fotos
docs/                      Capturas para este README
```

### Conectar el número de WhatsApp

Al final de `js/agente-whatsapp.js` está la configuración del negocio. Agrega `tel` con el código del país y sin el signo `+`:

```js
window.WA = agenteWA({ marca: 'Trufa', tel: '593XXXXXXXXX', /* … */ });
```

Mientras `tel` falte, el botón abre WhatsApp con el mensaje escrito y la persona elige el chat.

## Qué falta para usarlo con un cliente real

- Servidor y base de datos para guardar reservas, clientes y usuarios.
- Inicio de sesión y permisos para el panel, que hoy es visible para cualquiera.
- Conexión con la API de WhatsApp Business para que el agente responda de verdad.
- Política de privacidad conforme a la Ley Orgánica de Protección de Datos Personales de Ecuador.
- Fotos, precios, horarios y textos del negocio.

## Imágenes

Parte de las fotos es de Unsplash. Otras tres las aportó el autor del proyecto y falta confirmar su licencia. Confírmalas o reemplázalas antes de publicar el sitio.

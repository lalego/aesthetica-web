# Versiones

Novedades de cada versión de la web pública (`aestheticavanzada.com`) y del panel de gestión. Hay una sola versión para todo el proyecto, porque los dos se publican juntos con cada push a `main`.

**Cómo se numera** (`MAYOR.MENOR.PARCHE`):
- **PARCHE** (1.0.**1**): correcciones y retoques de texto o diseño.
- **MENOR** (1.**1**.0): funcionalidad nueva.
- **MAYOR** (**2**.0.0): un cambio grande que afecta a cómo se usa la web o el panel.

**Cómo sacar una versión:**
1. Mientras se trabaja, apunta los cambios en "Sin publicar".
2. **Con cada despliegue** (cada push a `main`), saca una versión con `pnpm release` (PARCHE por defecto; `pnpm release minor` o `pnpm release major` para los otros). Hay que tener todo commiteado y "Sin publicar" con contenido. El script renombra esa sección con el número y la fecha, sube `version` en los cuatro `package.json` y hace el commit `release: vX.Y.Z` y la etiqueta.
3. Haz el push con etiquetas: `git push origin main --tags`.

## Sin publicar

## 1.4.5 — 2027-01-02

### Cambios
- Panel de citas: al editar una cita se puede cambiar el servicio (y la sesión o bono). La duración pasa a ser la del nuevo servicio y se comprueba que no choque con otra cita.
- Reserva en la web: las sesiones y bonos se distinguen mejor de los servicios (sangría, línea lateral, título en mayúsculas y selector redondo).

## 1.4.4 — 2027-01-02

### Cambios
- Reserva en la web: al elegir un servicio con varias sesiones o bonos, las opciones aparecen justo debajo del servicio elegido y no al final de la lista.

## 1.4.3 — 2027-01-02

### Cambios
- Iconos: el de la pantalla de inicio del iPhone de la web pasa de dorado a verde, y el panel de gestión estrena el suyo (la flor de loto en crema sobre el verde de la marca). Los iconos del panel ya cargan también sin sesión, en la pantalla de inicio de sesión.

## 1.4.2 — 2027-01-02

### Correcciones
- Calendario: las citas cortas (30 minutos) ya muestran hora, paciente y servicio, en dos líneas compactas. En la vista Semana, con columnas estrechas, solo la hora de inicio.

## 1.4.1 — 2027-01-01

### Novedades
- Vista Semana en el calendario del móvil: se elige en el menú de la cabecera ("Ver semana"), con una columna por día de lunes a sábado que se desliza hacia los lados y el número de citas de la semana.

## 1.4.0 — 2027-01-01

### Novedades
- **Vista Mes en el calendario de citas**: en ordenador, una cuadrícula del mes con las citas de cada día (hora y cliente, por colores de categoría) y "+N más"; al pulsar un día se abre su jornada. En el móvil, "Ver mes" en el menú de la cabecera, con el número de citas y puntos de color por día.
- El botón de fecha del calendario muestra el número de citas del periodo ("5 citas") en las vistas Día, Semana y Mes; en el móvil, junto al horario. Los días del móvil llevan puntos de color según sus citas.

## 1.3.1 — 2027-01-01

### Cambios
- Calendario de citas en ordenador: el selector de fecha pasa a ser un botón con el día y el horario (como Booksy) que abre el mes, con el número de semana a la izquierda, hoy en rojo y los domingos y otros meses en gris.

## 1.3.0 — 2027-01-01

### Novedades
- **Calendario de citas en el móvil, al estilo Booksy**: vista de un día con la tira de la semana y el mes desplegable, franjas de 15 minutos, horas fuera de horario rayadas, citas en bloques de color a todo el ancho, botón "HOY" y menú con acceso a la lista. Para mover o cambiar la duración de una cita con el dedo, se mantiene pulsada.

## 1.2.2 — 2027-01-01

### Correcciones
- Panel en el móvil: el menú lateral tiene iconos (24 px) y letra más grandes, opciones más altas y un panel algo más ancho. En ordenador no cambia.

## 1.2.1 — 2027-01-01

### Correcciones
- Panel en el móvil: el botón del menú hamburguesa es más grande (44 px) y se ve mejor, así que es fácil acertar al tocarlo en iPhone.

## 1.2.0 — 2027-01-01

### Novedades
- **Citas en el panel**, al estilo Booksy: vista Día y Semana con franjas de 15 minutos y línea de la hora actual; nueva cita con el botón "+" o pulsando un hueco del calendario (panel lateral con buscador de cliente, servicios con variantes, hora de fin y total); arrastrar una cita para moverla y tirar de su borde para cambiar la duración; panel de la cita con estado, fecha, notas y factura. Colores por categoría de tratamiento.
- Avisos de nuevas reservas por correo (Resend) y WhatsApp (Cloud API), pendientes de configurar las credenciales y activar la migración en producción.
- **Versión en ucraniano** en `/ua`: todas las páginas, los tratamientos y el formulario de reserva. El menú muestra las banderas de los otros dos idiomas.
- Tratamientos de la portada agrupados por áreas (faciales, depilación láser, corporales, masajes, novias y regalos), cada una con su foto y sus tratamientos destacados. El catálogo completo con filtros sigue en la página de tratamientos.
- Sección "¿Te suena?" en la portada: lo que nota la clienta, cómo trabajamos y tres pilares (valoración, plan a medida, resultados naturales).
- "Quiénes somos": el valor "Atención completamente personalizada" pasa a ser "Trato cercano y honesto" (para no repetir la sección "¿Te suena?") y se quitan las cifras, que ya salen en el hero.
- Llamada final en la portada, antes del formulario de reserva: una frase y un botón que lleva a agendar cita.
- Servicio nuevo **Fortalecimiento del Suelo Pélvico** (bienestar, 30 min, 45 €, para mujeres y hombres) con su propia página, "Salud mujer y hombre" (`/salud-mujer-hombre`). Aparece como sexta área en la portada, con una foto de Pexels (Kampus Production, licencia libre). Requiere ejecutar la migración `20261227_suelo_pelvico.sql` en producción.
- Depilación láser: la página destaca el láser de diodo cuatri-onda y la plataforma 3 en 1 (diodo, luz pulsada SHR-OPT y ND:YAG), y se corrige la comparación con la luz pulsada.

### Cambios
- Panel de gestión en iPhone y iPad: texto, iconos y botones un 12 % más grandes, y los campos a 16 px para que Safari no haga zoom al tocarlos. Android y ordenador no cambian.
- Los precios se muestran con el símbolo € en todos los idiomas.
- El selector de idioma del menú es una bandera (Reino Unido / España) en lugar de "EN" / "ES".
- En tablet, el menú cabe en una línea: el botón de teléfono muestra solo el icono hasta pantallas grandes.

## 1.1.0 — 2026-10-20

Web más ligera y datos de contacto con el dominio propio.

### Novedades
- La versión se ve en el pie del menú del panel, con un enlace a estas novedades.

### Cambios
- **La web pesa un 24 % menos** (de 160 a 121 KB de JavaScript comprimido): se quita la librería completa de Supabase, que solo hacía falta para tres llamadas, y la validación del formulario se descarga al usarlo.
- El email de contacto de la web y de las páginas legales pasa a ser **info@aestheticavanzada.com**, y el aviso legal cita el dominio `aestheticavanzada.com`.
- `www.aestheticavanzada.com` y `aesthetica-web.pages.dev` redirigen al dominio principal, así Google no ve la web duplicada.
- Las páginas legales usan el nombre comercial **Estudio AestheticA** (antes "Centro AestheticA").

## 1.0.0 — 2026-10-20

La web pasa a estar preparada para Google y para clientes que no hablan castellano.

### Novedades
- **Páginas propias para cada tipo de tratamiento:** faciales, depilación láser, corporales, masajes, y novias y regalos, más Hydroface Plus, Hollywood Peeling, fotorejuvenecimiento, radiofrecuencia facial y presoterapia. Cada una tiene su texto, precios, preguntas frecuentes y formulario de reserva.
- **Versión en inglés** en `/en`, con selector de idioma en el menú.
- **Páginas de "Sobre nosotros", "Contacto" y un índice de tratamientos.**
- **SEO:** cada página llega a Google con su contenido, título y descripción propios, y datos estructurados (ficha del negocio, servicios, preguntas frecuentes y migas de pan). Hay `sitemap.xml`, `robots.txt` y una página de "no encontrada" de verdad.
- **Vista previa con foto** al compartir un enlace por WhatsApp o redes.

### Cambios
- "Clínica" pasa a ser "**Estudio**" en toda la web.
- Imágenes más ligeras (WebP) y fuentes que no bloquean la carga: la web carga más rápido en el móvil.
- Las cifras de la portada y de "Quiénes somos" coinciden (+1.200 clientes, 31 tratamientos) y se editan en un solo sitio.

### Correcciones
- **El formulario de reserva ya no dice "¡Solicitud recibida!" cuando falla el envío.** Muestra un aviso con teléfono y WhatsApp, y si la hora se ha ocupado, pide elegir otra.
- La base de datos ya no se pausa por inactividad: una tarea diaria la mantiene activa. Antes, al pausarse, se perdían reservas.
- El enlace a la política de privacidad del formulario apuntaba a un sitio que no existía.

## 0.5.0 — 2026-10-17

### Novedades
- **Facturación en el panel** (`/facturas`), que sustituye a la aplicación PdfFormFiller: facturas con numeración correlativa, series F (facial, láser, capilar) y C (corporal, bienestar), IVA incluido y PDF descargable con la plantilla de siempre.
- Facturar directamente desde una cita completada.
- Importación de las 42 facturas anteriores y de los servicios antiguos de PdfFormFiller (aplicada en producción el 2026-10-20).

## 0.4.0 — 2026-08-30

### Novedades
- **La reserva web solo ofrece horas libres de verdad**, según la duración del tratamiento y las citas ya ocupadas.
- **Calendario semanal de citas** en el panel.

## 0.3.0 — 2026-08-25

### Novedades
- **Panel de gestión:** citas, pacientes y tratamientos.
- **Acceso del personal** con email y contraseña, por invitación.
- Gestión de usuarios del panel (`/usuarios`).

## 0.2.0 — 2026-08-24

### Novedades
- **Las reservas de la web se guardan en la base de datos** (Supabase), con los pacientes y su consentimiento.
- El proyecto se reorganiza para alojar la web pública y el panel de gestión juntos.

## 0.1.0 — 2026-06-25

Primera versión publicada de la web.

### Novedades
- Página de inicio con presentación, catálogo de 31 tratamientos con filtros, "Quiénes somos" con Alena, formulario de cita, contacto con mapa y redes sociales.
- Diseño en dorado con el logo, adaptado al móvil.
- Aviso legal, política de privacidad y política de cookies.

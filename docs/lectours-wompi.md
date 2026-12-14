# Lectours · cómo activar el pago real con Wompi

Mientras `WOMPI_PUBLIC_KEY` esté vacía en `lectour-gabo.html`, la página funciona en **modo prueba**: simula el pago y no llama a ningún servidor.

## Archivos

| Archivo | Qué hace |
|---|---|
| `lectour-gabo.html` | Página de planes, reserva y retorno desde Wompi |
| `data/lectours-planes.json` | Catálogo: planes, precios, fechas y cupos (fuente única) |
| `api/wompi-firma.js` | Revisa cupos, guarda la reserva PENDIENTE y firma el pago |
| `api/wompi-webhook.js` | Recibe el estado final del pago y actualiza la reserva |
| `supabase/lectours.sql` | Crea la tabla `lectour_reservas` |

## Pasos para activarlo

1. **Supabase:** en SQL Editor, ejecuta `supabase/lectours.sql`.
2. **Wompi:** crea la cuenta de comercio y entra a *Desarrolladores*. Copia la llave pública, el secreto de integridad y el secreto de eventos (empieza en modo Sandbox: `pub_test_…`).
3. **Vercel → Settings → Environment Variables:**
   - `WOMPI_INTEGRITY_SECRET`
   - `WOMPI_EVENTS_SECRET`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (nunca en el navegador)
4. **Wompi → URL de eventos:** `https://www.somoslectua.com/api/wompi-webhook`
5. **`lectour-gabo.html`:** pon la llave pública en `CONFIG.WOMPI_PUBLIC_KEY` y publica.
6. **Prueba en Sandbox:** tarjeta `4242 4242 4242 4242` (aprobada) o `4111 1111 1111 1111` (rechazada), con cualquier fecha futura y CVC de 3 dígitos.
7. **Producción:** cambia a las llaves `pub_prod_…`, `prod_integrity_…` y `prod_events_…`.

## Cambiar planes, precios o fechas

Edita solo `data/lectours-planes.json`. La página y el servidor leen de ahí; el servidor cobra siempre ese precio.

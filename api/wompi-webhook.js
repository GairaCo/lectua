// POST /api/wompi-webhook
// Wompi avisa aquí cuando una transacción cambia de estado (evento transaction.updated).
// Configura esta URL en el panel de Wompi: Desarrolladores → URL de eventos.
//
// Variables de entorno:
//   WOMPI_EVENTS_SECRET        test_events_… o prod_events_…
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

const crypto = require('crypto');

const leer = (obj, ruta) => ruta.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();

  const { WOMPI_EVENTS_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  const ev = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  // 1. Verificar la firma: valores de signature.properties + timestamp + secreto de eventos, en SHA-256.
  const props = (ev.signature && ev.signature.properties) || [];
  const cadena = props.map(p => leer(ev.data, p)).join('') + ev.timestamp + WOMPI_EVENTS_SECRET;
  const calculado = crypto.createHash('sha256').update(cadena).digest('hex');
  const recibido = String((ev.signature && ev.signature.checksum) || req.headers['x-event-checksum'] || '').toLowerCase();
  if (!WOMPI_EVENTS_SECRET || !recibido || calculado !== recibido) return res.status(401).json({ error: 'Firma no válida' });

  if (ev.event !== 'transaction.updated') return res.status(200).json({ ok: true });

  // 2. Actualizar la reserva con el estado final (APPROVED, DECLINED, VOIDED o ERROR).
  const t = ev.data.transaction;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/lectour_reservas?referencia=eq.${encodeURIComponent(t.reference)}`, {
    method: 'PATCH',
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify({ estado: t.status, wompi_transaccion_id: t.id, metodo_pago: t.payment_method_type, actualizado_at: new Date().toISOString() })
  });
  return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
};

// POST /api/wompi-firma
// Crea la reserva en estado PENDIENTE y devuelve la firma de integridad de Wompi.
// El precio sale SIEMPRE del catálogo del servidor, nunca del navegador.
//
// Variables de entorno (Vercel → Settings → Environment Variables):
//   WOMPI_INTEGRITY_SECRET     test_integrity_… o prod_integrity_…
//   SUPABASE_URL               https://<proyecto>.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY  llave service_role (solo en el servidor)

const crypto = require('crypto');
const catalogo = require('../data/lectours-planes.json');

const MAX_PERSONAS = 6;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  const { WOMPI_INTEGRITY_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!WOMPI_INTEGRITY_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: 'El pago aún no está configurado.' });
  }

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const plan = catalogo.planes.find(p => p.id === b.plan);
  const personas = Number(b.personas);
  const nombre = String(b.nombre || '').trim().slice(0, 120);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 160);
  const celular = String(b.celular || '').replace(/\D/g, '');

  if (!plan) return res.status(400).json({ error: 'Ese Lectour no existe.' });
  if (!plan.fechas.includes(b.fecha)) return res.status(400).json({ error: 'Esa fecha no está disponible.' });
  if (!Number.isInteger(personas) || personas < 1 || personas > MAX_PERSONAS) return res.status(400).json({ error: 'Número de personas no válido.' });
  if (nombre.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^3\d{9}$/.test(celular)) {
    return res.status(400).json({ error: 'Revisa tus datos de contacto.' });
  }

  const sb = (path, opts = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
      ...(opts.headers || {})
    }
  });

  // Cupos: cuentan las reservas aprobadas y las pendientes de los últimos 30 minutos.
  const desde = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const q = `lectour_reservas?select=personas&plan_id=eq.${encodeURIComponent(plan.id)}&fecha=eq.${b.fecha}` +
            `&or=(estado.eq.APPROVED,and(estado.eq.PENDIENTE,created_at.gte.${desde}))`;
  const ocupadas = await sb(q, { headers: { Prefer: '' } }).then(r => r.json());
  if (!Array.isArray(ocupadas)) return res.status(502).json({ error: 'No pudimos revisar los cupos.' });
  const usados = ocupadas.reduce((s, r) => s + r.personas, 0);
  if (usados + personas > plan.cupo) {
    const libres = Math.max(plan.cupo - usados, 0);
    return res.status(409).json({ error: libres ? `Solo quedan ${libres} cupos para esa fecha.` : 'Esa fecha ya está llena.' });
  }

  const amountInCents = plan.precio * personas * 100;
  const reference = `LT-${crypto.randomBytes(5).toString('hex').toUpperCase()}__${plan.id}`;

  const ins = await sb('lectour_reservas', {
    method: 'POST',
    body: JSON.stringify({
      referencia: reference, plan_id: plan.id, fecha: b.fecha, personas,
      nombre, email, celular, monto_centavos: amountInCents, estado: 'PENDIENTE'
    })
  });
  if (!ins.ok) return res.status(502).json({ error: 'No pudimos guardar la reserva.' });

  const signature = crypto.createHash('sha256')
    .update(`${reference}${amountInCents}COP${WOMPI_INTEGRITY_SECRET}`)
    .digest('hex');

  return res.status(200).json({ reference, amountInCents, signature });
};

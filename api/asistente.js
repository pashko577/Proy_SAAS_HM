/* School HR · Asistente con IA (Vercel Function)
   La clave de Gemini vive solo aquí, en la variable de entorno GEMINI_API_KEY.
   El navegador llama a /api/asistente y nunca ve la clave. */

const VERSION = '4.5.4';
const MODELS = [...new Set([process.env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash'].filter(Boolean))];
const LIMITS = { texto: 300, contexto: 12000, historial: 8, turno: 600, porMinuto: 12 };

/* Límite simple por IP (en memoria de cada instancia: suficiente para una demo) */
const hits = new Map();
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60_000);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMITS.porMinuto;
}

/* Solo se aceptan llamadas desde el mismo dominio donde está publicada la app (o localhost) */
function sameOrigin(req) {
  const origin = req.headers.origin || req.headers.referer || '';
  let host;
  try { host = new URL(origin).host; } catch { return false; }
  const own = req.headers['x-forwarded-host'] || req.headers.host;
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return host === own || /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || extra.some(o => origin.startsWith(o));
}

const AJUSTES = ['modo_oscuro', 'modo_claro', 'letra_mas_grande', 'letra_mas_pequena', 'letra_normal', 'alto_contraste',
  'daltonismo_protanopia', 'daltonismo_deuteranopia', 'daltonismo_tritanopia', 'acromatopsia', 'modo_dislexia',
  'perfil_baja_vision', 'perfil_motricidad', 'reducir_animaciones', 'guia_de_lectura', 'lector_de_pantalla', 'restablecer_accesibilidad'];

function tools(rol, secciones) {
  const f = [
    { name: 'navegar', description: 'Abre una sección del sistema.',
      parameters: { type: 'OBJECT', properties: { seccion: { type: 'STRING', enum: secciones, description: 'Ruta de la sección' } }, required: ['seccion'] } },
    { name: 'ajustar_accesibilidad', description: 'Cambia la apariencia o la accesibilidad de la interfaz.',
      parameters: { type: 'OBJECT', properties: { ajuste: { type: 'STRING', enum: AJUSTES }, activar: { type: 'BOOLEAN', description: 'false para desactivar' } }, required: ['ajuste'] } },
    { name: 'leer_pagina', description: 'Lee en voz alta el contenido de la página actual.', parameters: { type: 'OBJECT', properties: {} } }
  ];
  if (rol === 'admin') f.push({ name: 'buscar_persona', description: 'Abre la lista de docentes filtrada por nombre, DNI o código.',
    parameters: { type: 'OBJECT', properties: { nombre: { type: 'STRING' } }, required: ['nombre'] } });
  if (rol === 'docente') f.push({ name: 'registrar_marcacion', description: 'Registra la entrada o la salida del docente que está usando el sistema. Úsala solo si lo pide explícitamente.',
    parameters: { type: 'OBJECT', properties: { tipo: { type: 'STRING', enum: ['entrada', 'salida'] } }, required: ['tipo'] } });
  return [{ functionDeclarations: f }];
}

const str = (v, max) => (typeof v === 'string' ? v : '').slice(0, max);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido', version: VERSION });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'Falta configurar GEMINI_API_KEY en Vercel' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Origen no permitido' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (limited(ip)) return res.status(429).json({ error: 'Demasiadas consultas. Espera un minuto.' });

  const b = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
  const texto = str(b.texto, LIMITS.texto).trim();
  const rol = b.rol === 'admin' ? 'admin' : 'docente';
  if (!texto) return res.status(400).json({ error: 'Consulta vacía' });
  const contexto = str(b.contexto, LIMITS.contexto);
  const secciones = (Array.isArray(b.secciones) ? b.secciones : []).filter(s => typeof s === 'string' && /^#\/[\w\-/]+$/.test(s)).slice(0, 40);
  const historial = (Array.isArray(b.historial) ? b.historial : []).slice(-LIMITS.historial)
    .map(h => ({ role: h?.r === 'model' ? 'model' : 'user', parts: [{ text: str(h?.t, LIMITS.turno) }] }))
    .filter(h => h.parts[0].text);

  const system = `Eres el asistente de School HR, el sistema de recursos humanos de la I.E. San José (Perú).
Hablas con ${rol === 'admin' ? 'una persona de RR. HH. (administradora)' : 'un docente, sobre sus propios datos'}.
Reglas:
- Responde en español, en 1 a 3 frases cortas: tu respuesta se leerá en voz alta. Sin markdown, sin asteriscos, sin listas largas.
- Usa SOLO los datos del bloque DATOS. Si algo no está ahí, dilo con claridad y sugiere dónde verlo en el sistema. Nunca inventes nombres, cifras ni fechas.
- Los nombres pueden venir mal escritos o sin tildes (reconocimiento de voz): emparéjalos con la persona más parecida y dilo si no hay ninguna.
- Si el usuario pide hacer algo (ir a una sección, cambiar la apariencia, buscar, marcar), llama a la función adecuada y añade una frase breve confirmando.
- ${rol === 'docente' ? 'Un docente solo puede ver sus propios datos: no reveles datos de otras personas.' : 'Puedes responder sobre cualquier persona del personal.'}
- Montos en soles con el formato S/ 1 234,50.

DATOS
${contexto}`;

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [...historial, { role: 'user', parts: [{ text: texto }] }],
    tools: tools(rol, secciones.length ? secciones : ['#/inicio']),
    toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
    generationConfig: { temperature: 0.3, maxOutputTokens: 1024 }
  });
  try {
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 20_000);
    let r, data, model;
    // Si el modelo configurado no existe (404) o no está disponible, se prueba el siguiente
    for (model of MODELS) {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY }, body
      });
      data = await r.json().catch(() => ({}));
      const missing = [404, 400].includes(r.status) && /model|not found|not supported/i.test(data?.error?.message || '');
      const busy = [429, 500, 503].includes(r.status); // sin cuota (la cuota es por modelo), saturado («high demand») o caído
      if (r.ok || !(missing || busy)) break;
    }
    clearTimeout(timer);
    if (!r.ok) {
      const motivo = String(data?.error?.message || '').replace(/AIza[\w-]{20,}/g, '[clave]').slice(0, 300);
      console.error('Gemini', model, r.status, motivo);
      return res.status(502).json({ error: 'El servicio de IA no respondió correctamente', gemini: { status: r.status, estado: data?.error?.status, motivo, model } });
    }
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const respuesta = parts.filter(p => p.text && !p.thought).map(p => p.text).join(' ').replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim();
    const acciones = parts.filter(p => p.functionCall).map(p => ({ nombre: p.functionCall.name, args: p.functionCall.args || {} })).slice(0, 3);
    return res.status(200).json({ texto: respuesta, acciones });
  } catch (e) {
    console.error('Asistente IA', e?.name, e?.message);
    return res.status(504).json({ error: 'La IA tardó demasiado en responder' });
  }
}

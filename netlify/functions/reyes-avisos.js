// Correos de la carta a los Reyes que no salieron al momento (programada en netlify.toml, diciembre y enero):
//  - deseos nuevos que esperaban turno (como mucho un correo por carta y hora)
//  - el 6 de enero, desde las 8:00: «ya puedes revelar tu carrete», y se borra la dirección de correo
const { db } = require('../lib/firestore');
const { enviar } = require('../lib/correo');
const R = require('../lib/reyes');

exports.handler = async () => {
  const fs = db(), fin = Date.now() + 20e3;     // las tareas programadas tienen 30 s
  let reyes = 0, deseos = 0;
  try {
    if (R.revelado()) {
      const q = await fs.collection('reyes').where('email', '>', '').get();
      for (const d of q.docs) {
        if (Date.now() > fin) break;
        const c = d.data();
        if (c.avisoReyes || c.oculta) continue;
        if (!await R.hayCupo(fs)) break;
        await d.ref.update({ avisoReyes: true, nuevos: 0, pendiente: false });
        try { await enviar(R.correo('reyes', c, d.id)); await d.ref.update({ email: null }); reyes++; }
        catch (e) { console.error('reyes', d.id, e.message); await d.ref.update({ avisoReyes: false }); }
      }
    } else {
      const q = await fs.collection('reyes').where('pendiente', '==', true).get();
      for (const d of q.docs) {
        if (Date.now() > fin) break;
        if (await R.avisar(fs, d.ref)) deseos++;
      }
    }
  } catch (e) { console.error('reyes-avisos', e); }
  return { statusCode: 200, body: JSON.stringify({ reyes, deseos }) };
};

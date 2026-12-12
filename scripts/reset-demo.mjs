// Remet les données de démonstration sur un serveur lancé en mode test.
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const r = await fetch(`${base}/api/test/reset`, { method: 'POST' });
process.stdout.write(`${r.status} ${await r.text()}\n`);

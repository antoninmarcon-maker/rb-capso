/*
 * Provenance Google Ads notée sur la demande de réservation.
 * Lancer :  node web/provenance.test.js
 */
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const lire = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const site = lire('index.html'), app = lire(path.join('app', 'index.html'));
function bloc(html) {
  const a = html.indexOf('// ═══ PROVENANCE PARTAGÉE (début) ═══');
  const fin = '// ═══ PROVENANCE PARTAGÉE (fin) ═══';
  const b = html.indexOf(fin);
  assert(a !== -1 && b > a, 'bloc provenance introuvable');
  return html.slice(a, b + fin.length);
}
assert.strictEqual(bloc(site), bloc(app), 'les deux blocs provenance doivent rester identiques');

const ctx = { document: { cookie: '' }, localStorage: { v: null, getItem() { return this.v; } } };
vm.createContext(ctx);
vm.runInContext(bloc(site), ctx);

const ADS = '_gcl_au=1.1.15.1796378175; _gcl_aw=GCL.1796378175.TEST_x-1';
const MENTION = '[Provenance : Google Ads, clic du 04/12/2026]';
assert.strictEqual(ctx.provenancePub(''), '');
assert.strictEqual(ctx.provenancePub('_gcl_au=1.1.15.1796378175'), '', '_gcl_au est posé à tout le monde');
assert.strictEqual(ctx.provenancePub(ADS), MENTION);
assert.strictEqual(ctx.provenancePub('_gcl_ag=2.1.kABC$i1796378175$u1'), MENTION);
assert.strictEqual(ctx.provenancePub('_gcl_gb=inconnu'), '[Provenance : Google Ads]');

ctx.document.cookie = ADS;
assert.strictEqual(ctx.avecProvenance('Bonjour'), 'Bonjour\n' + MENTION);
assert.strictEqual(ctx.avecProvenance(''), MENTION);
ctx.localStorage.v = 'min';
assert.strictEqual(ctx.avecProvenance('Bonjour'), 'Bonjour', 'refus des cookies respecté');
ctx.localStorage.v = null;
ctx.document = null;
assert.strictEqual(ctx.avecProvenance('Bonjour'), 'Bonjour', 'une erreur ne bloque jamais la demande');

// Carte de /app : mention retirée du message, affichée à part.
const g = { VEH_INFO: {}, escHtml: (s) => String(s == null ? '' : s), fmtDateFr: (s) => s, optionsLibelles: () => '', fmtEuros: () => '',
  document: { createElement: () => ({}) } };
vm.createContext(g);
const a = app.indexOf('function renderDemandeCard(d){');
vm.runInContext(app.slice(a, app.indexOf('async function setDemStatus', a)), g);
const carte = (notes) => g.renderDemandeCard({ id: '1', vehicle: 'penelop', nom: 'X', status: 'pending', created_at: '2026-12-04', notes }).innerHTML;
const avec = carte('<SLOTS>Matin|Matin</SLOTS>\nBonjour\n' + MENTION);
assert(avec.includes('GOOGLE ADS') && avec.includes('Google Ads, clic du 04/12/2026'));
assert(avec.includes('Bonjour</div>') && !avec.includes('[Provenance'));
assert(!carte('Bonjour').includes('GOOGLE ADS'));
assert(!carte(null).includes('GOOGLE ADS'));
console.log('provenance : OK');

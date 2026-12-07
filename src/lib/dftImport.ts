import { fmt } from './format';
/**
 * Quantum ESPRESSO va VASP natija fayllarini O‘QISH (parsing).
 * Hech qanday DFT hisoblash bajarilmaydi: faqat faylda yozilgan sonlar ajratib olinadi va tasvirlanadi.
 */

export interface BandChannel {
  name: string;
  /** e[band][k], eV */
  e: number[][];
}
export interface DftResult {
  program: 'Quantum ESPRESSO' | 'VASP';
  kind: string;
  meta: Array<[string, string]>;
  ef: number | null;
  bands: { x: number[]; xLabel: string; channels: BandChannel[] } | null;
  dos: { E: number[]; channels: Array<{ name: string; d: number[] }> } | null;
  warnings: string[];
}

const NUM = /[-+]?\d*\.\d+(?:[eEdD][-+]?\d+)?|[-+]?\d+(?:[eEdD][-+]?\d+)?/g;
const nums = (s: string) => (s.match(NUM) ?? []).map((t) => Number(t.replace(/[dD]/, 'e')));
const RY_EV = 13.605693122994;
/** Fayldan o‘qilgan sonni o‘zbekcha (vergulli) ko‘rinishda chiqarish */
const uz = (v: number | string, d?: number) => fmt(typeof v === 'string' ? Number(v) : v, d);

const transpose = (perK: number[][]): number[][] => {
  const nb = Math.min(...perK.map((r) => r.length));
  return Array.from({ length: nb }, (_, b) => perK.map((r) => r[b]));
};

/** pw.x chiqish fayli (scf / nscf / bands). Oxirgi zonalar ro‘yxati olinadi. */
function parsePw(text: string): DftResult {
  const lines = text.split(/\r?\n/);
  const meta: Array<[string, string]> = [];
  const warnings: string[] = [];
  let ef: number | null = null;
  let ef2: [number, number] | null = null;
  let homo: number | null = null;
  let etot: number | null = null;
  let alat: number | null = null;
  let nat: number | null = null;
  let nbnd: number | null = null;
  let ecut: number | null = null;
  let version = '';
  let up: number[][] = [];
  let dn: number[][] = [];
  let kpts: number[][] = [];
  let spin: 0 | 1 | 2 = 0;

  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    let m: RegExpMatchArray | null;
    if ((m = L.match(/Program PWSCF\s+(\S+)/))) version = m[1];
    else if ((m = L.match(/the Fermi energy is\s+([-\d.]+)/))) ef = Number(m[1]);
    else if ((m = L.match(/the spin up\/dw Fermi energies are\s+([-\d.]+)\s+([-\d.]+)/))) ef2 = [Number(m[1]), Number(m[2])];
    else if ((m = L.match(/highest occupied, lowest unoccupied level \(ev\):\s+([-\d.]+)\s+([-\d.]+)/))) homo = Number(m[1]);
    else if ((m = L.match(/highest occupied level \(ev\):\s+([-\d.]+)/))) homo = Number(m[1]);
    else if ((m = L.match(/^!\s+total energy\s+=\s+([-\d.]+)\s+Ry/))) etot = Number(m[1]);
    else if ((m = L.match(/lattice parameter \(alat\)\s+=\s+([-\d.]+)/))) alat = Number(m[1]);
    else if ((m = L.match(/number of atoms\/cell\s+=\s+(\d+)/))) nat = Number(m[1]);
    else if ((m = L.match(/number of Kohn-Sham states=\s+(\d+)/))) nbnd = Number(m[1]);
    else if ((m = L.match(/kinetic-energy cutoff\s+=\s+([-\d.]+)/))) ecut = Number(m[1]);
    else if (/End of (self-consistent|band structure) calculation/.test(L)) {
      up = [];
      dn = [];
      kpts = [];
      spin = 0;
    } else if (/-+\s*SPIN UP\s*-+/.test(L)) spin = 1;
    else if (/-+\s*SPIN DOWN\s*-+/.test(L)) spin = 2;
    else if (/^\s*k\s*=.*bands \(ev\)/.test(L)) {
      const k = nums(L.slice(L.indexOf('=') + 1, L.indexOf('(') >= 0 ? L.indexOf('(') : undefined)).slice(0, 3);
      const e: number[] = [];
      let j = i + 1;
      while (j < lines.length && lines[j].trim() === '') j++;
      for (; j < lines.length; j++) {
        const t = lines[j].trim();
        if (t === '' || /[a-df-zA-DF-Z]/.test(t)) break;
        e.push(...nums(t));
      }
      i = j - 1;
      if (spin === 2) dn.push(e);
      else {
        up.push(e);
        kpts.push(k);
      }
    }
  }

  if (version) meta.push(['Dastur versiyasi', `PWSCF ${version}`]);
  if (alat !== null) meta.push(['Panjara parametri (alat)', `${uz(alat)} a.u. = ${uz(alat * 0.529177210903, 4)} Å`]);
  if (nat !== null) meta.push(['Yacheykadagi atomlar soni', String(nat)]);
  if (nbnd !== null) meta.push(['Kon–Shem holatlari soni', String(nbnd)]);
  if (ecut !== null) meta.push(['Kinetik energiya chegarasi', `${uz(ecut)} Ry`]);
  if (etot !== null) meta.push(['To‘liq energiya (oxirgi «!» qatori)', `${uz(etot)} Ry = ${uz(etot * RY_EV, 4)} eV`]);
  if (ef2) {
    meta.push(['Fermi energiyalari (↑ / ↓)', `${uz(ef2[0])} / ${uz(ef2[1])} eV`]);
    ef = ef ?? ef2[0];
  }
  if (ef !== null) meta.push(['Fermi energiyasi', `${uz(ef)} eV`]);
  else if (homo !== null) {
    meta.push(['Eng yuqori band sath (HOMO)', `${uz(homo)} eV`]);
    warnings.push('Faylda Fermi energiyasi yo‘q; nol sath sifatida eng yuqori band sath olindi.');
  }

  let bands: DftResult['bands'] = null;
  if (up.length) {
    const channels: BandChannel[] = [{ name: dn.length ? 'Spin ↑' : 'Zonalar', e: transpose(up) }];
    if (dn.length === up.length) channels.push({ name: 'Spin ↓', e: transpose(dn) });
    bands = { x: up.map((_, i) => i + 1), xLabel: 'k-nuqta tartib raqami', channels };
    meta.push(['k-nuqtalar soni', String(up.length)]);
    if (kpts.length && kpts[0].length === 3) meta.push(['Birinchi k-nuqta (2π/alat)', kpts[0].map((v) => uz(v, 4)).join('; ')]);
  } else warnings.push('Faylda «k = … bands (ev)» bloklari topilmadi.');

  return { program: 'Quantum ESPRESSO', kind: 'pw.x chiqish fayli', meta, ef: ef ?? homo, bands, dos: null, warnings };
}

/** bands.x natijasi: *.dat.gnu (bo‘sh qator bilan ajratilgan zonalar) */
function parseGnu(text: string): DftResult {
  const blocks = text.trim().split(/\r?\n\s*\r?\n/);
  const e: number[][] = [];
  let x: number[] = [];
  for (const b of blocks) {
    const rows = b.split(/\r?\n/).map(nums).filter((r) => r.length >= 2);
    if (!rows.length) continue;
    if (!x.length) x = rows.map((r) => r[0]);
    e.push(rows.map((r) => r[1]));
  }
  const nk = Math.min(x.length, ...e.map((r) => r.length));
  const warnings = ['bands.x faylida Fermi energiyasi saqlanmaydi; uni pw.x (scf) chiqishidan qo‘lda kiriting.'];
  return {
    program: 'Quantum ESPRESSO',
    kind: 'bands.x natijasi (.dat.gnu)',
    meta: [
      ['Zonalar soni', String(e.length)],
      ['k-nuqtalar soni', String(nk)],
    ],
    ef: null,
    bands: { x: x.slice(0, nk), xLabel: 'k-yo‘l uzunligi (2π/alat)', channels: [{ name: 'Zonalar', e: e.map((r) => r.slice(0, nk)) }] },
    dos: null,
    warnings,
  };
}

/** bands.x «filband» fayli: &plot nbnd=…, nks=… / */
function parseFilband(text: string): DftResult {
  const head = text.match(/nbnd\s*=\s*(\d+)\s*,\s*nks\s*=\s*(\d+)/i);
  if (!head) throw new Error('filband sarlavhasi o‘qilmadi');
  const nb = Number(head[1]);
  const nk = Number(head[2]);
  const v = nums(text.slice(text.indexOf('/', head.index! + head[0].length) + 1));
  const perK: number[][] = [];
  for (let k = 0; k < nk && (k + 1) * (3 + nb) <= v.length; k++) perK.push(v.slice(k * (3 + nb) + 3, (k + 1) * (3 + nb)));
  return {
    program: 'Quantum ESPRESSO',
    kind: 'bands.x «filband» fayli',
    meta: [
      ['Zonalar soni', String(nb)],
      ['k-nuqtalar soni', `${perK.length} / ${nk}`],
    ],
    ef: null,
    bands: { x: perK.map((_, i) => i + 1), xLabel: 'k-nuqta tartib raqami', channels: [{ name: 'Zonalar', e: transpose(perK) }] },
    dos: null,
    warnings: ['Fermi energiyasi bu faylda yo‘q; uni qo‘lda kiriting.', ...(perK.length < nk ? ['Fayl to‘liq emas: k-nuqtalarning bir qismi o‘qildi.'] : [])],
  };
}

function parseEigenval(text: string): DftResult {
  const L = text.split(/\r?\n/);
  const ispin = nums(L[0] ?? '')[3] === 2 ? 2 : 1;
  const [nelect, nk, nb] = nums(L[5] ?? '');
  if (!nk || !nb) throw new Error('EIGENVAL: 6-qatordagi k-nuqta va zonalar soni o‘qilmadi');
  const up: number[][] = [];
  const dn: number[][] = [];
  let i = 6;
  for (let k = 0; k < nk; k++) {
    while (i < L.length && L[i].trim() === '') i++;
    if (i >= L.length) break;
    i++; // k-nuqta koordinatalari va vazni
    const eu: number[] = [];
    const ed: number[] = [];
    for (let b = 0; b < nb && i < L.length; b++, i++) {
      const r = nums(L[i]);
      eu.push(r[1]);
      if (ispin === 2) ed.push(r[2]);
    }
    up.push(eu);
    if (ispin === 2) dn.push(ed);
  }
  const channels: BandChannel[] = [{ name: ispin === 2 ? 'Spin ↑' : 'Zonalar', e: transpose(up) }];
  if (ispin === 2) channels.push({ name: 'Spin ↓', e: transpose(dn) });
  return {
    program: 'VASP',
    kind: 'EIGENVAL',
    meta: [
      ['Elektronlar soni', uz(nelect)],
      ['k-nuqtalar soni', `${up.length} / ${nk}`],
      ['Zonalar soni', String(nb)],
      ['Spin kanallari (ISPIN)', String(ispin)],
    ],
    ef: null,
    bands: { x: up.map((_, j) => j + 1), xLabel: 'k-nuqta tartib raqami', channels },
    dos: null,
    warnings: ['EIGENVAL faylida Fermi energiyasi yo‘q: uni OUTCAR («E-fermi») yoki DOSCAR faylidan kiriting.', ...(up.length < nk ? ['Fayl to‘liq emas.'] : [])],
  };
}

function parseDoscar(text: string): DftResult {
  const L = text.split(/\r?\n/);
  const h = nums(L[5] ?? '');
  const [emax, emin, nedos, ef] = h;
  if (!nedos) throw new Error('DOSCAR: 6-qatordagi NEDOS o‘qilmadi');
  const E: number[] = [];
  const a: number[] = [];
  const b: number[] = [];
  let cols = 0;
  for (let i = 6; i < 6 + nedos && i < L.length; i++) {
    const r = nums(L[i]);
    if (!cols) cols = r.length;
    E.push(r[0]);
    a.push(r[1]);
    if (cols >= 5) b.push(r[2]);
  }
  const spin = cols >= 5;
  return {
    program: 'VASP',
    kind: 'DOSCAR (to‘liq holatlar zichligi)',
    meta: [
      ['Energiya oralig‘i', `${uz(emin)} … ${uz(emax)} eV`],
      ['NEDOS', `${E.length} / ${nedos}`],
      ['Fermi energiyasi', `${uz(ef)} eV`],
      ['Spin kanallari', spin ? '2' : '1'],
    ],
    ef: Number.isFinite(ef) ? ef : null,
    bands: null,
    dos: { E, channels: spin ? [{ name: 'DOS ↑', d: a }, { name: 'DOS ↓', d: b.map((v) => -v) }] : [{ name: 'DOS', d: a }] },
    warnings: spin ? ['Spin ↓ kanali an’anaga ko‘ra manfiy ishora bilan chizilgan.'] : [],
  };
}

function parseOutcar(text: string): DftResult {
  const last = (re: RegExp) => {
    let v: string | null = null;
    for (const m of text.matchAll(re)) v = m[1];
    return v;
  };
  const ef = last(/E-fermi\s*:\s*([-\d.]+)/g);
  const toten = last(/free\s+energy\s+TOTEN\s*=\s*([-\d.]+)/g);
  const e0 = last(/energy\s+without entropy\s*=\s*[-\d.]+\s+energy\(sigma->0\)\s*=\s*([-\d.]+)/g);
  const ver = text.match(/vasp\.(\S+)/);
  const nions = last(/NIONS\s*=\s*(\d+)/g);
  const nkpts = last(/NKPTS\s*=\s*(\d+)/g);
  const nbands = last(/NBANDS\s*=\s*(\d+)/g);
  const encut = last(/ENCUT\s*=\s*([-\d.]+)/g);
  const meta: Array<[string, string]> = [];
  if (ver) meta.push(['Dastur versiyasi', `VASP ${ver[1]}`]);
  if (nions) meta.push(['Ionlar soni (NIONS)', nions]);
  if (nkpts) meta.push(['k-nuqtalar soni (NKPTS)', nkpts]);
  if (nbands) meta.push(['Zonalar soni (NBANDS)', nbands]);
  if (encut) meta.push(['ENCUT', `${uz(encut)} eV`]);
  if (ef) meta.push(['Fermi energiyasi (oxirgi)', `${uz(ef)} eV`]);
  if (toten) meta.push(['Erkin energiya TOTEN (oxirgi)', `${uz(toten)} eV`]);
  if (e0) meta.push(['Energiya (σ → 0)', `${uz(e0)} eV`]);
  return {
    program: 'VASP',
    kind: 'OUTCAR',
    meta,
    ef: ef ? Number(ef) : null,
    bands: null,
    dos: null,
    warnings: meta.length ? [] : ['OUTCAR faylidan kerakli qatorlar topilmadi.'],
  };
}

/** Fayl turini nomi va mazmuni bo‘yicha aniqlab, o‘qiydi. */
export function parseDftFile(name: string, text: string): DftResult {
  const n = name.toUpperCase();
  if (/PROGRAM PWSCF/i.test(text) || /bands \(ev\)/.test(text)) return parsePw(text);
  if (/&plot\s+nbnd/i.test(text)) return parseFilband(text);
  if (n.includes('EIGENVAL')) return parseEigenval(text);
  if (n.includes('DOSCAR')) return parseDoscar(text);
  if (n.includes('OUTCAR') || /E-fermi\s*:/.test(text)) return parseOutcar(text);
  if (n.endsWith('.GNU')) return parseGnu(text);
  throw new Error('Fayl turi aniqlanmadi. Qo‘llab-quvvatlanadi: pw.x chiqishi, bands.x (.dat.gnu, filband), VASP EIGENVAL, DOSCAR, OUTCAR.');
}

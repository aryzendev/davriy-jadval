/**
 * Umumiy qidiruv uchun qo‘shimcha indeks: materiallar, kristallar, nazariy mavzular, kalkulyatorlar, magnit materiallar.
 * Sarlavha paneli yengil qolishi uchun bu modul faqat qidiruv maydoni birinchi marta faollashganda yuklanadi.
 */
import { CRYSTALS } from '../data/crystals';
import { MAG_MATERIALS } from '../data/magnets';
import { SEMICONDUCTORS } from '../data/semiconductors';
import { TOPICS } from '../data/solidTopics';
import { CALCS } from './calc';

export interface IndexHit {
  key: string;
  title: string;
  sub: string;
  to: string;
  badge: string;
  /** qidiriladigan matn (normallashtirilgan) */
  text: string;
  /** qisqa nom (formula yoki belgi) — aniq moslik uchun */
  exact: string;
}

export const normQ = (s: string) => s.toLowerCase().replace(/[‘’`ʻʼ']/g, "'").replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)).trim();

export function buildIndex(): IndexHit[] {
  const out: IndexHit[] = [];
  for (const m of SEMICONDUCTORS)
    out.push({
      key: 'm' + m.id,
      title: `${m.formula} — ${m.name}`,
      sub: `Yarimo‘tkazgich · Eg = ${m.v.eg !== null ? String(m.v.eg).replace('.', ',') + ' eV' : 'ma’lumot mavjud emas'} · ${m.gap}`,
      to: `/yarimotkazgich?m=${m.id}`,
      badge: 'YO',
      text: normQ(`${m.formula} ${m.name} ${m.structure} yarimo'tkazgich`),
      exact: normQ(m.formula),
    });
  for (const c of CRYSTALS)
    out.push({
      key: 'c' + c.id,
      title: c.name,
      sub: `Kristall tuzilma · ${c.formula} · ${c.spaceGroup}`,
      to: `/kristall?s=${c.id}`,
      badge: 'KR',
      text: normQ(`${c.name} ${c.formula} ${c.system} ${c.bravais} ${c.spaceGroup} kristall`),
      exact: normQ(c.formula),
    });
  for (const t of TOPICS)
    out.push({ key: 't' + t.id, title: t.title, sub: 'Qattiq jismlar fizikasi · nazariy mavzu', to: `/qattiq-jism?t=${t.id}`, badge: 'QJ', text: normQ(`${t.title} ${t.definition.slice(0, 160)}`), exact: '' });
  for (const c of CALCS) out.push({ key: 'k' + c.id, title: c.title, sub: `Kalkulyator · ${c.group}`, to: `/kalkulyator?c=${c.id}`, badge: 'ƒ', text: normQ(`${c.title} ${c.group} kalkulyator hisoblash`), exact: '' });
  for (const m of MAG_MATERIALS)
    out.push({ key: 'g' + m.id, title: m.name, sub: `${m.order} · ${m.tLabel} = ${m.tOrder} K`, to: `/spin?tab=materiallar`, badge: 'M', text: normQ(`${m.name} ${m.order} magnit`), exact: '' });
  return out;
}

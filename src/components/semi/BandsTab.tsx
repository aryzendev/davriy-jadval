import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SEMICONDUCTORS, type SemiMaterial } from '../../data/semiconductors';
import { carriers, fermi, fmtSci, type CarrierState } from '../../lib/semiconductor';
import { fmt } from '../../lib/format';
import { Tex } from '../Tex';
import { ApproxBadge, MaterialChips } from './MaterialsTab';

/**
 * O‘tkazuvchanlik zonasi minimumining to‘lqin vektori, Å⁻¹ (bilvosita materiallar uchun).
 * Qiymatlar Brillyuen zonasining yuqori simmetriyali nuqtalari koordinatalaridan olingan.
 */
const K0: Record<string, { k: number; label: string }> = {
  si: { k: 0.98, label: '0,85·X' },
  ge: { k: 0.96, label: 'L' },
  gap: { k: 1.15, label: 'X' },
  sic: { k: 1.18, label: 'M' },
  mos2: { k: 0.66, label: 'Λ' },
};

/** ħ²/(2m₀) = 3,81 eV·Å² */
const HB2M = 3.81;

type Doping = 'xususiy' | 'n' | 'p';

function Slider({ label, value, min, max, step, onChange, text }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; text: string }) {
  return (
    <label className="block text-sm">
      {label}: <b className="font-mono">{text}</b>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
    </label>
  );
}

const CB = '#4dabf7';
const VB = '#ff922b';
const EF = 'rgb(var(--violet))';

/** To‘rt panelli energetik diagramma: E(k), g(E), f(E), n(E)/p(E). Energiya o‘qi umumiy. */
function useBandGeometry(m: SemiMaterial, s: CarrierState) {
  return useMemo(() => {
    const W = 760;
    const H = 400;
    const top = 34;
    const ph = H - top - 46;
    const eg = s.eg;
    const pad = Math.max(0.5, 0.35 * eg);
    const Emin = -pad;
    const Emax = eg + pad;
    const y = (E: number) => top + ((Emax - E) / (Emax - Emin)) * ph;
    const me = m.v.me ?? 1;
    const mh = m.v.mh ?? 1;
    const P = { k: { x: 62, w: 220 }, g: { x: 312, w: 130 }, f: { x: 468, w: 110 }, c: { x: 606, w: 136 } };
    const kMax = 1.4;
    const xk = (k: number) => P.k.x + ((k + kMax) / (2 * kMax)) * P.k.w;
    const k0 = m.gap === 'bilvosita' ? (K0[m.id]?.k ?? 0.9) : 0;
    const para = (kc: number, e0: number, mass: number, sign: 1 | -1) => {
      const kr = Math.sqrt((pad * mass) / HB2M);
      const pts: string[] = [];
      for (let i = 0; i <= 60; i++) {
        const k = kc - kr + (2 * kr * i) / 60;
        if (k < -kMax || k > kMax) continue;
        pts.push(`${xk(k).toFixed(1)},${y(e0 + (sign * HB2M * (k - kc) ** 2) / mass).toFixed(1)}`);
      }
      return pts.join(' ');
    };
    const vb = para(0, 0, mh, -1);
    const cbs = k0 === 0 ? [para(0, eg, me, 1)] : [para(k0, eg, me, 1), para(-k0, eg, me, 1)];
    // holatlar zichligi va taqsimotlar
    const N = 120;
    const Es = Array.from({ length: N + 1 }, (_, i) => Emin + ((Emax - Emin) * i) / N);
    const gc = (E: number) => (E > eg ? Math.pow(me, 1.5) * Math.sqrt(E - eg) : 0);
    const gv = (E: number) => (E < 0 ? Math.pow(mh, 1.5) * Math.sqrt(-E) : 0);
    const gmax = Math.max(...Es.map((E) => Math.max(gc(E), gv(E))), 1e-12);
    const fs = Es.map((E) => fermi(E, s.Ef, s.kT));
    const nE = Es.map((E, i) => gc(E) * fs[i]);
    const pE = Es.map((E, i) => gv(E) * (1 - fs[i]));
    const nMax = Math.max(...nE, 1e-300);
    const pMax = Math.max(...pE, 1e-300);
    const poly = (x0: number, w: number, vals: number[], max: number) =>
      `${x0},${y(Es[0]).toFixed(1)} ` + Es.map((E, i) => `${(x0 + (vals[i] / max) * w).toFixed(1)},${y(E).toFixed(1)}`).join(' ') + ` ${x0},${y(Es[N]).toFixed(1)}`;
    const ticks: number[] = [];
    for (let e = Math.ceil(Emin * 2) / 2; e <= Emax + 1e-9; e += 0.5) ticks.push(Number(e.toFixed(2)));
    return {
      W, H, top, ph, y, P, xk, k0, vb, cbs, ticks, Emin, Emax,
      gcPoly: poly(P.g.x, P.g.w, Es.map(gc), gmax),
      gvPoly: poly(P.g.x, P.g.w, Es.map(gv), gmax),
      fLine: Es.map((E, i) => `${(P.f.x + fs[i] * P.f.w).toFixed(1)},${y(E).toFixed(1)}`).join(' '),
      nPoly: poly(P.c.x, P.c.w, nE, nMax),
      pPoly: poly(P.c.x, P.c.w, pE, pMax),
    };
  }, [m, s]);
}

function BandFigure({ m, s }: { m: SemiMaterial; s: CarrierState }) {
  const G = useBandGeometry(m, s);
  const { y, P } = G;
  const x0 = P.k.x;
  const x1 = P.c.x + P.c.w;
  const txt = { fill: 'rgb(var(--muted))', fontSize: 11 } as const;
  const lvl = (E: number, label: string, color: string, dash?: string) => (
    <g>
      <line x1={x0} x2={x1} y1={y(E)} y2={y(E)} stroke={color} strokeWidth={1.2} strokeDasharray={dash} opacity={0.85} />
      <text x={x1 + 4} y={y(E) + 4} fill={color} fontSize={11} fontFamily="JetBrains Mono, monospace">
        {label}
      </text>
    </g>
  );
  const kLabel = K0[m.id]?.label;
  return (
    <svg viewBox={`0 0 ${G.W + 40} ${G.H}`} className="h-auto w-full" role="img" aria-label="Energetik zonalar diagrammasi">
      <rect x={x0} y={y(s.Ec)} width={x1 - x0} height={y(0) - y(s.Ec)} fill="rgb(var(--accent) / 0.05)" />
      {G.ticks.map((t) => (
        <g key={t}>
          <line x1={x0 - 4} x2={x0} y1={y(t)} y2={y(t)} stroke="rgb(var(--muted))" />
          <text x={x0 - 7} y={y(t) + 4} textAnchor="end" {...txt}>
            {fmt(t, 1)}
          </text>
        </g>
      ))}
      <text x={16} y={G.top + G.ph / 2} transform={`rotate(-90 16 ${G.top + G.ph / 2})`} textAnchor="middle" {...txt}>
        E − Ev, eV
      </text>
      {[
        { p: P.k, t: 'Zona sxemasi E(k)' },
        { p: P.g, t: 'Holatlar zichligi g(E)' },
        { p: P.f, t: 'Fermi–Dirak f(E)' },
        { p: P.c, t: 'Tashuvchilar n(E), p(E)' },
      ].map((x) => (
        <g key={x.t}>
          <rect x={x.p.x} y={G.top} width={x.p.w} height={G.ph} fill="none" stroke="rgb(var(--line))" strokeWidth={0.8} />
          <text x={x.p.x + x.p.w / 2} y={G.top - 10} textAnchor="middle" fill="rgb(var(--ink))" fontSize={12} fontWeight={600}>
            {x.t}
          </text>
        </g>
      ))}
      {/* E(k) */}
      <polyline points={G.vb} fill="none" stroke={VB} strokeWidth={2.2} />
      {G.cbs.map((c, i) => (
        <polyline key={i} points={c} fill="none" stroke={CB} strokeWidth={2.2} />
      ))}
      {G.k0 === 0 ? (
        <line x1={G.xk(0)} x2={G.xk(0)} y1={y(0)} y2={y(s.Ec)} stroke="rgb(var(--ink))" strokeWidth={1.2} markerEnd="url(#arr)" />
      ) : (
        <line x1={G.xk(0)} x2={G.xk(G.k0)} y1={y(0)} y2={y(s.Ec)} stroke="rgb(var(--ink))" strokeWidth={1.2} strokeDasharray="5 3" markerEnd="url(#arr)" />
      )}
      <text x={G.xk(0)} y={G.top + G.ph + 14} textAnchor="middle" {...txt}>
        Γ
      </text>
      {G.k0 !== 0 && (
        <text x={G.xk(G.k0)} y={G.top + G.ph + 14} textAnchor="middle" {...txt}>
          {kLabel}
        </text>
      )}
      <text x={P.k.x + P.k.w / 2} y={G.top + G.ph + 30} textAnchor="middle" {...txt}>
        k, Å⁻¹ (sxematik)
      </text>
      {/* g(E), f(E), n(E), p(E) */}
      <polygon points={G.gcPoly} fill={CB} fillOpacity={0.35} stroke={CB} />
      <polygon points={G.gvPoly} fill={VB} fillOpacity={0.35} stroke={VB} />
      <text x={P.g.x + P.g.w / 2} y={G.top + G.ph + 30} textAnchor="middle" {...txt}>
        nisbiy birlik
      </text>
      <polyline points={G.fLine} fill="none" stroke={EF} strokeWidth={2} />
      {[0, 0.5, 1].map((v) => (
        <text key={v} x={P.f.x + v * P.f.w} y={G.top + G.ph + 14} textAnchor="middle" {...txt}>
          {fmt(v, v === 0.5 ? 1 : 0)}
        </text>
      ))}
      <polygon points={G.nPoly} fill={CB} fillOpacity={0.5} stroke={CB} />
      <polygon points={G.pPoly} fill={VB} fillOpacity={0.5} stroke={VB} />
      <text x={P.c.x + P.c.w / 2} y={G.top + G.ph + 30} textAnchor="middle" {...txt}>
        har biri o‘z maksimumiga normallangan
      </text>
      {lvl(s.Ec, 'Ec', CB)}
      {lvl(0, 'Ev', VB)}
      {lvl(s.Ei, 'Ei', 'rgb(var(--muted))', '2 4')}
      {lvl(s.Ef, 'EF', EF, '7 4')}
      <defs>
        <marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="rgb(var(--ink))" />
        </marker>
      </defs>
    </svg>
  );
}

function TempChart({ m, Nd, Na, T }: { m: SemiMaterial; Nd: number; Na: number; T: number }) {
  const data = useMemo(() => {
    const rows: Array<{ T: number; ni: number; n: number; p: number }> = [];
    for (let t = 150; t <= 800; t += 10) {
      const c = carriers(m, t, Nd, Na);
      rows.push({ T: t, ni: Math.max(c.ni, 1e-30), n: Math.max(c.n, 1e-30), p: Math.max(c.p, 1e-30) });
    }
    return rows;
  }, [m, Nd, Na]);
  const doped = Nd > 0 || Na > 0;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line) / 0.5)" />
          <XAxis dataKey="T" type="number" domain={[150, 800]} tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }} label={{ value: 'T, K', position: 'insideBottomRight', offset: -2, fontSize: 11, fill: 'rgb(var(--muted))' }} />
          <YAxis
            scale="log"
            domain={[1e0, 1e21]}
            allowDataOverflow
            ticks={[1e0, 1e3, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21]}
            tickFormatter={(v: number) => fmtSci(v, 0).replace('1 × ', '')}
            tick={{ fontSize: 10, fill: 'rgb(var(--muted))' }}
            width={56}
            label={{ value: 'sm⁻³', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'rgb(var(--muted))' }}
          />
          <Tooltip
            formatter={(v: number, name: string) => [fmtSci(v) + ' sm⁻³', name]}
            labelFormatter={(t: number) => `T = ${t} K`}
            contentStyle={{ background: 'rgb(var(--panel))', border: '1px solid rgb(var(--line))', borderRadius: 8, fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine x={T} stroke="rgb(var(--violet))" strokeDasharray="4 3" />
          <Line type="monotone" dataKey="ni" name="nᵢ (xususiy)" stroke="rgb(var(--violet))" dot={false} strokeWidth={2} isAnimationActive={false} />
          {doped && <Line type="monotone" dataKey="n" name="n (elektronlar)" stroke={CB} dot={false} strokeWidth={2} isAnimationActive={false} />}
          {doped && <Line type="monotone" dataKey="p" name="p (kovaklar)" stroke={VB} dot={false} strokeWidth={2} isAnimationActive={false} />}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function Res({ k, v }: { k: string; v: string }) {
  return (
    <div className="kv-row">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-mono">{v}</dd>
    </div>
  );
}

export function BandsTab({ sel, onSel }: { sel: string; onSel: (id: string) => void }) {
  const m = SEMICONDUCTORS.find((x) => x.id === sel) ?? SEMICONDUCTORS[0];
  const [T, setT] = useState(300);
  const [dop, setDop] = useState<Doping>('n');
  const [logN, setLogN] = useState(16);
  const N = Math.pow(10, logN);
  const Nd = dop === 'n' ? N : 0;
  const Na = dop === 'p' ? N : 0;
  const s = useMemo(() => carriers(m, T, Nd, Na), [m, T, Nd, Na]);
  const massApprox = m.approx.includes('me') || m.approx.includes('mh') || m.approx.includes('eg');

  return (
    <div className="space-y-5">
      <MaterialChips sel={m.id} onSel={onSel} />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="glass p-4">
          <h2 className="h-section">
            {m.name} — energetik diagramma, T = {T} K
          </h2>
          <p className="mb-2 mt-1 rounded-lg border border-violet/40 bg-violet/10 p-2 text-xs">
            <b>Sxematik model.</b> Zonalar chetlari yaqinida parabolik (samarali massa) yaqinlashuvi qo‘llangan. Bu birinchi tamoyillar asosidagi haqiqiy
            zona tuzilishi emas: E(k) shakli faqat tirqish turi va zona chetlari joylashuvini ko‘rsatadi. Eg, m* va Nc, Nv — jadvaldagi eksperimental
            qiymatlardan.
          </p>
          <BandFigure m={m} s={s} />
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
            <span>
              <b style={{ color: CB }}>━</b> o‘tkazuvchanlik zonasi
            </span>
            <span>
              <b style={{ color: VB }}>━</b> valent zona
            </span>
            <span>
              <b className="text-violet">╍</b> Fermi sathi EF
            </span>
            <span>┄ xususiy sath Ei</span>
            <span>↗ {m.gap === 'to‘g‘ri' ? 'to‘g‘ri optik o‘tish (k o‘zgarmaydi)' : 'bilvosita o‘tish (fonon ishtirokida, k o‘zgaradi)'}</span>
          </div>
        </section>

        <aside className="glass space-y-3 p-4">
          <Slider label="Harorat" value={T} min={100} max={800} step={10} onChange={setT} text={`${T} K`} />
          <div>
            <div className="mb-1 text-sm">Legirlash turi</div>
            <div className="flex gap-1.5">
              {(['xususiy', 'n', 'p'] as const).map((d) => (
                <button key={d} onClick={() => setDop(d)} className={`btn flex-1 px-2 py-1 text-xs ${dop === d ? 'btn-active' : ''}`}>
                  {d === 'xususiy' ? 'Xususiy' : d === 'n' ? 'n-tur (donor)' : 'p-tur (akseptor)'}
                </button>
              ))}
            </div>
          </div>
          {dop !== 'xususiy' && (
            <Slider label={dop === 'n' ? 'Donorlar Nd' : 'Akseptorlar Na'} value={logN} min={12} max={20} step={0.25} onChange={setLogN} text={`${fmtSci(N, 1)} sm⁻³`} />
          )}
          <dl>
            <Res k="Eg(T)" v={`${fmt(s.eg, 3)} eV`} />
            <Res k="Nc" v={`${fmtSci(s.Nc)} sm⁻³`} />
            <Res k="Nv" v={`${fmtSci(s.Nv)} sm⁻³`} />
            <Res k="nᵢ" v={`${fmtSci(s.ni)} sm⁻³`} />
            <Res k="n (elektronlar)" v={`${fmtSci(s.n)} sm⁻³`} />
            <Res k="p (kovaklar)" v={`${fmtSci(s.p)} sm⁻³`} />
            <Res k="EF − Ev" v={`${fmt(s.Ef, 3)} eV`} />
            <Res k="EF − Ei" v={`${fmt(s.Ef - s.Ei, 3)} eV`} />
            <Res k="kT" v={`${fmt(s.kT * 1000, 1)} meV`} />
          </dl>
          {s.degenerate && (
            <p className="rounded-lg border border-red-400/60 bg-red-500/10 p-2 text-xs">
              Ogohlantirish: tashuvchilar konsentratsiyasi Nc (yoki Nv) ga yaqin — yarimo‘tkazgich aynigan, Boltsman yaqinlashuvi aniq emas. EF qiymati faqat
              taxminiy.
            </p>
          )}
          <ul className="list-disc space-y-1 pl-4 text-[11px] text-muted">
            <li>{s.egModel ? 'Eg(T) — Varshni formulasi (eksperimental parametrlar).' : 'Bu material uchun Eg(T) parametrlari mavjud emas: Eg 300 K dagi qiymatda o‘zgarmas olingan.'}</li>
            {m.varshniNote && <li>{m.varshniNote}</li>}
            <li>Aralashmalar to‘liq ionlashgan deb olingan (past haroratdagi muzlash sohasi hisobga olinmagan).</li>
            <li>Nc, Nv ∝ T^(3/2),samarali massalar haroratga bog‘liq emas deb olingan.</li>
            {massApprox && (
              <li>
                Bu material uchun Eg yoki samarali massalarning ba’zilari taxminiy <ApproxBadge /> — natijalar sifat jihatdan to‘g‘ri, son jihatdan taxminiy.
              </li>
            )}
          </ul>
        </aside>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass p-5">
          <h2 className="h-section">Tashuvchilar konsentratsiyasining haroratga bog‘liqligi</h2>
          <p className="mb-2 mt-1 text-xs text-muted">
            Logarifmik o‘q. Past haroratda n ≈ Nd (yoki p ≈ Na) — aralashma sohasi; nᵢ legirlash darajasiga yetganda material xususiy o‘tkazuvchanlikka
            o‘tadi. Vertikal chiziq — tanlangan harorat.
          </p>
          <TempChart m={m} Nd={Nd} Na={Na} T={T} />
        </section>

        <section className="glass p-5 text-sm leading-relaxed">
          <h2 className="h-section mb-2">Asosiy formulalar</h2>
          <p>Taqiqlangan soha kengligining haroratga bog‘liqligi (Varshni empirik formulasi):</p>
          <Tex block>{'E_g(T)=E_g(0)-\\frac{\\alpha T^2}{T+\\beta}'}</Tex>
          <p>Zonalarning samarali holatlar zichligi va xususiy konsentratsiya:</p>
          <Tex block>{'N_c=2\\left(\\frac{2\\pi m_e^{*}kT}{h^2}\\right)^{3/2},\\qquad n_i=\\sqrt{N_cN_v}\\,e^{-E_g/2kT}'}</Tex>
          <p>Elektroneytrallik sharti va massalar ta’siri qonuni:</p>
          <Tex block>{'n-p=N_d-N_a,\\qquad np=n_i^2'}</Tex>
          <p>Fermi sathi (aynimagan holat, Boltsman yaqinlashuvi):</p>
          <Tex block>{'E_F=E_c-kT\\ln\\frac{N_c}{n}=E_v+kT\\ln\\frac{N_v}{p}'}</Tex>
          <p className="text-muted">
            Parabolik zonada holatlar zichligi <Tex>{'g_c(E)\\propto (m_e^{*})^{3/2}\\sqrt{E-E_c}'}</Tex>, elektronlarning energiya bo‘yicha taqsimoti esa{' '}
            <Tex>{'n(E)=g_c(E)\\,f(E)'}</Tex>, bu yerda <Tex>{'f(E)=1/(1+e^{(E-E_F)/kT})'}</Tex> — Fermi–Dirak taqsimoti.
          </p>
        </section>
      </div>

      <section className="glass p-5">
        <h2 className="h-section">Qisman holatlar zichligi (PDOS) va zona chetlarining orbital tabiati</h2>
        <p className="mt-1 text-sm">
          Qisman holatlar zichligi — umumiy holatlar zichligining alohida atomlar va orbitallar (s, p, d) bo‘yicha taqsimoti. U faqat birinchi tamoyillar
          (DFT va undan aniqroq usullar) hisobi orqali olinadi. Bu platformada bunday hisob bajarilmaydi, shuning uchun{' '}
          <b>soxta PDOS egri chiziqlari ko‘rsatilmaydi</b>. Quyida adabiyotda aniqlangan zona chetlarining orbital tabiati keltirilgan — u PDOS ning eng
          muhim sifat xulosasidir.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-1.5 pr-3 font-medium">Material</th>
                <th className="py-1.5 pr-3 font-medium">Valent zona shipi</th>
                <th className="py-1.5 pr-3 font-medium">O‘tkazuvchanlik zonasi tubi</th>
                <th className="py-1.5 font-medium">Minimum joyi</th>
              </tr>
            </thead>
            <tbody>
              {SEMICONDUCTORS.map((x) => (
                <tr key={x.id} onClick={() => onSel(x.id)} className={`cursor-pointer border-t border-line/30 hover:bg-accent/5 ${x.id === m.id ? 'bg-accent/10' : ''}`}>
                  <td className="py-1.5 pr-3 font-semibold">{x.formula}</td>
                  <td className="py-1.5 pr-3">{x.vbChar}</td>
                  <td className="py-1.5 pr-3">{x.cbChar}</td>
                  <td className="py-1.5 text-xs text-muted">{x.cbMin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

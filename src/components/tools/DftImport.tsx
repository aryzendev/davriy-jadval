import { useMemo, useState } from 'react';
import { parseDftFile, type DftResult } from '../../lib/dftImport';
import { downloadCSV } from '../../lib/exporter';
import { fmt } from '../../lib/format';
import { C1, C2, C3, Note, Plot, type Series } from '../solid/Charts1';
import { Card } from '../spin/SpinTabs';

const MAX_BYTES = 60 * 1024 * 1024;

export function DftImport() {
  const [res, setRes] = useState<DftResult | null>(null);
  const [file, setFile] = useState('');
  const [err, setErr] = useState('');
  const [efTxt, setEfTxt] = useState('');
  const [shift, setShift] = useState(true);
  const [win, setWin] = useState(8);

  const load = async (f: File | undefined) => {
    if (!f) return;
    setErr('');
    setRes(null);
    setFile(f.name);
    if (f.size > MAX_BYTES) {
      setErr('Fayl juda katta (60 MB dan ortiq).');
      return;
    }
    try {
      const r = parseDftFile(f.name, await f.text());
      setRes(r);
      setEfTxt(r.ef !== null ? String(r.ef).replace('.', ',') : '');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Faylni o‘qishda xato');
    }
  };

  const efIn = Number(efTxt.trim().replace(',', '.').replace('−', '-'));
  const ef = efTxt.trim() !== '' && Number.isFinite(efIn) ? efIn : null;
  const z = shift && ef !== null ? ef : 0;
  const eLabel = shift && ef !== null ? 'E − E_F, eV' : 'E, eV';

  const bandSeries = useMemo<Series[]>(() => {
    if (!res?.bands) return [];
    const { x, channels } = res.bands;
    const lo = (ef ?? z) - z - win;
    const hi = (ef ?? z) - z + win;
    const out: Series[] = [];
    channels.forEach((ch, ci) => {
      ch.e.forEach((band, b) => {
        const ys = band.map((v) => v - z);
        if (ef !== null && !ys.some((y) => y >= lo && y <= hi)) return;
        out.push({ name: `${ch.name} ${b + 1}`, color: ci ? C3 : C1, width: 1.2, legend: false, dash: ci === 1, pts: x.map((xx, k) => ({ x: xx, y: ys[k] })) });
      });
    });
    return out.slice(0, 160);
  }, [res, ef, z, win]);

  const dosSeries = useMemo<Series[]>(() => {
    if (!res?.dos) return [];
    return res.dos.channels.map((c, i) => ({ name: c.name, color: i ? C3 : C2, width: 1.4, pts: res.dos!.E.map((E, k) => ({ x: E - z, y: c.d[k] })) }));
  }, [res, z]);

  const gap = useMemo(() => {
    if (!res?.bands || ef === null) return null;
    let vbm = -Infinity;
    let cbm = Infinity;
    for (const ch of res.bands.channels)
      for (const band of ch.e)
        for (const v of band) {
          if (v <= ef && v > vbm) vbm = v;
          if (v > ef && v < cbm) cbm = v;
        }
    if (!Number.isFinite(vbm) || !Number.isFinite(cbm)) return null;
    // Sath zonani kesib o‘tsa (metall) — tirqish yo‘q
    const crosses = res.bands.channels.some((ch) => ch.e.some((band) => Math.min(...band) < ef && Math.max(...band) > ef));
    return crosses ? { metal: true, vbm, cbm, g: 0 } : { metal: false, vbm, cbm, g: cbm - vbm };
  }, [res, ef]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-3 text-sm">
        <b>Diqqat:</b> fayl brauzerda faqat o‘qiladi va tasvirlanadi; hech qanday DFT hisoblash bajarilmaydi. Natijalar sizning hisoblashingizga (funksional, psevdopotensial,
        k-to‘r, yaqinlashish mezonlari) to‘liq bog‘liq. Fayl serverga yuborilmaydi.
      </div>
      <Card title="Natija faylini tanlash">
        <input
          type="file"
          data-dft-input
          onChange={(e) => load(e.target.files?.[0])}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[rgb(var(--accent)/0.15)] file:px-3 file:py-2 file:text-[rgb(var(--accent))]"
        />
        <ul className="mt-3 grid gap-1 text-xs text-muted sm:grid-cols-2">
          <li>• Quantum ESPRESSO pw.x chiqishi (scf / nscf / bands): Fermi energiyasi, to‘liq energiya, alat, «k = … bands (ev)» bloklari</li>
          <li>• bands.x: *.dat.gnu yoki «filband» fayli</li>
          <li>• VASP EIGENVAL: zonalar (ISPIN = 1 yoki 2)</li>
          <li>• VASP DOSCAR: to‘liq holatlar zichligi va E_F; OUTCAR: E-fermi, TOTEN</li>
        </ul>
        {file && <p className="mt-2 text-sm">Fayl: <span className="font-mono">{file}</span></p>}
        {err && <p className="mt-2 rounded-lg border border-red-400/50 bg-red-400/10 p-2 text-sm" data-dft-error>{err}</p>}
      </Card>

      {res && (
        <>
          <Card title={`${res.program} — ${res.kind}`}>
            <div data-dft-meta>
              {res.meta.map(([k, v]) => (
                <div key={k} className="kv-row">
                  <span className="text-muted">{k}</span>
                  <span className="text-right font-mono">{v}</span>
                </div>
              ))}
            </div>
            {res.warnings.map((w) => (
              <p key={w} className="mt-2 text-xs text-amber-500">{w}</p>
            ))}
            {(res.bands || res.dos) && (
              <div className="mt-3 flex flex-wrap items-end gap-3 text-sm">
                <label>
                  <span className="mb-1 block text-xs text-muted">Fermi energiyasi E_F, eV</span>
                  <input value={efTxt} onChange={(e) => setEfTxt(e.target.value)} placeholder="Ma’lumot mavjud emas" className="w-40 rounded-lg border border-line bg-bg2 px-2 py-1.5 font-mono" />
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={shift} onChange={(e) => setShift(e.target.checked)} /> Energiyani E_F ga nisbatan ko‘rsatish
                </label>
                {res.bands && ef !== null && (
                  <label>
                    <span className="mb-1 block text-xs text-muted">Oyna: E_F ± {win} eV</span>
                    <input type="range" min={2} max={30} value={win} onChange={(e) => setWin(Number(e.target.value))} />
                  </label>
                )}
              </div>
            )}
          </Card>

          {res.bands && (
            <Card title="Energetik zonalar (fayldan o‘qilgan)">
              {bandSeries.length ? (
                <Plot series={bandSeries} xLabel={res.bands.xLabel} yLabel={eLabel} legend={false} h={380} refY={ef !== null ? [{ v: ef - z, label: 'E_F' }] : []} xFmt={(v) => fmt(Math.round(v * 1000) / 1000)} />
              ) : (
                <p className="text-sm text-muted">Tanlangan oynada zona yo‘q.</p>
              )}
              {gap && (
                <p className="mt-2 text-sm" data-dft-gap>
                  {gap.metal ? 'Fermi sathi zonani kesib o‘tadi — metall yoki yarim metall (tirqish yo‘q).' : `Fayldagi k-nuqtalar bo‘yicha: VBM = ${fmt(gap.vbm, 3)} eV, CBM = ${fmt(gap.cbm, 3)} eV, tirqish ≈ ${fmt(gap.g, 3)} eV.`}
                </p>
              )}
              <Note>
                Zonalar fayldagi tartibda chizilgan; yuqori simmetriya nuqtalari belgilari faylda bo‘lmagani uchun qo‘yilmagan. Tirqish faqat hisoblangan k-nuqtalar bo‘yicha aniqlanadi
                (haqiqiy minimum/maksimum ular orasida bo‘lishi mumkin). Yarim-lokal funksionallar (LDA/GGA) tirqishni odatda kam baholaydi.
              </Note>
              <button
                className="btn mt-2 px-3 py-1.5 text-sm"
                onClick={() =>
                  downloadCSV(
                    res.bands!.x.map((x, k) => Object.fromEntries([['k', x], ...res.bands!.channels.flatMap((ch) => ch.e.map((b, i) => [`${ch.name} ${i + 1}`, b[k]]))])),
                    'zonalar.csv',
                  )
                }
              >
                Zonalarni CSV ko‘rinishida yuklab olish
              </button>
            </Card>
          )}

          {res.dos && (
            <Card title="Holatlar zichligi (fayldan o‘qilgan)">
              <Plot series={dosSeries} xLabel={eLabel} yLabel="DOS, holat/eV" h={300} refX={ef !== null ? [{ v: ef - z, label: 'E_F' }] : []} tip />
            </Card>
          )}
        </>
      )}
    </div>
  );
}

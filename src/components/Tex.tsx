import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useMemo, useState } from 'react';
import { copyText } from '../lib/exporter';

export function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = useMemo(
    () => katex.renderToString(children, { displayMode: block, throwOnError: false, strict: false }),
    [children, block],
  );
  const [ok, setOk] = useState<null | boolean>(null);
  if (!block) return <span dangerouslySetInnerHTML={{ __html: html }} />;
  const copy = async () => {
    setOk(await copyText(children));
    setTimeout(() => setOk(null), 1500);
  };
  return (
    <div className="group relative">
      <div className="overflow-x-auto py-1 pr-14" dangerouslySetInnerHTML={{ __html: html }} />
      <button
        type="button"
        onClick={copy}
        title="Formulani LaTeX ko‘rinishida nusxalash"
        className="absolute right-0 top-1 rounded-md border border-line/60 bg-panel/80 px-1.5 py-0.5 text-[10px] font-semibold text-muted opacity-60 transition hover:text-ink hover:opacity-100 group-hover:opacity-100"
      >
        {ok === null ? 'LaTeX' : ok ? 'Nusxalandi' : 'Xato'}
      </button>
    </div>
  );
}

import { useEffect, useState } from "react";

const ESCALAS = [{ v: "90", r: "A-", d: "Letra menor" }, { v: "100", r: "A", d: "Letra padrão" }, { v: "120", r: "A+", d: "Letra grande" }];
const CHAVE = "tamanho-letra";

export function TamanhoFonte() {
  const [atual, setAtual] = useState("100");
  useEffect(() => { const s = localStorage.getItem(CHAVE); if (s && ESCALAS.some((e) => e.v === s)) setAtual(s); }, []);
  useEffect(() => { document.documentElement.style.fontSize = atual === "100" ? "" : `${atual}%`; }, [atual]);
  return (
    <div role="group" aria-label="Tamanho da letra" className="flex items-center gap-1">
      <span className="mr-1 text-xs text-muted-foreground">Tamanho da letra:</span>
      {ESCALAS.map((e) => (
        <button key={e.v} type="button" aria-pressed={atual === e.v} aria-label={e.d} title={e.d}
          onClick={() => { setAtual(e.v); localStorage.setItem(CHAVE, e.v); }}
          className={`min-h-9 min-w-9 rounded-md border bg-card px-2 text-sm font-semibold ${atual === e.v ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>
          {e.r}
        </button>
      ))}
    </div>
  );
}

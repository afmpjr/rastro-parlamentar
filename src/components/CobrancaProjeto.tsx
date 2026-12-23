import { useState } from "react";
import { mensagemCobrancaProjeto } from "@/lib/situacao";
import { Button } from "@/components/ui/button";

export function CobrancaProjeto(d: Parameters<typeof mensagemCobrancaProjeto>[0]) {
  const [status, setStatus] = useState("");
  const mensagem = mensagemCobrancaProjeto(d);
  return <section className="mt-6 rounded-lg border border-border bg-secondary p-5" aria-labelledby="acompanhar-projeto">
    <h2 id="acompanhar-projeto" className="text-xl font-bold">Como acompanhar e cobrar este projeto</h2>
    <p className="mt-2 text-sm">{d.orgao ? `Órgão informado na tramitação: ${d.orgao}.` : "A fonte não identificou o órgão atual neste recorte."} {d.relator && `Relatoria registrada: ${d.relator}.`}</p>
    <p className="mt-2 text-sm text-muted-foreground">A situação oficial informa a etapa, não quem causou a demora. A pauta depende do rito legislativo; em projetos que tramitam em conjunto, confira também o projeto principal. Relatorias e competências podem mudar.</p>
    <ol className="mt-3 list-inside list-decimal space-y-2 text-sm">
      <li><a href={d.linkOficial} target="_blank" rel="noreferrer" className="text-primary underline">Confira a página oficial e a tramitação</a>.</li>
      <li><a href={d.casa === "camara" ? "https://www.camara.leg.br/comissoes" : "https://legis.senado.leg.br/comissoes/"} target="_blank" rel="noreferrer" className="text-primary underline">Localize a comissão e os contatos oficiais</a>. Não presumimos e-mail ou WhatsApp de gabinete.</li>
      <li><a href={d.casa === "camara" ? "https://www.camara.leg.br/fale-conosco" : "https://www12.senado.leg.br/institucional/falecomosenado"} target="_blank" rel="noreferrer" className="text-primary underline">Use o canal oficial de participação</a> e guarde o protocolo.</li>
    </ol>
    <Button className="mt-4 h-auto min-h-11 whitespace-normal" onClick={async () => {
      try { await navigator.clipboard.writeText(mensagem); setStatus("Mensagem copiada. Revise e cole no canal oficial escolhido."); }
      catch { setStatus("Não foi possível copiar. Selecione o texto abaixo."); }
    }}>Copiar mensagem sobre o andamento</Button>
    <p role="status" className="mt-2 text-sm">{status}</p>
    <details className="mt-2 text-sm"><summary className="cursor-pointer font-medium text-primary">Ler mensagem antes de enviar</summary><p className="mt-3 whitespace-pre-wrap">{mensagem}</p></details>
  </section>;
}
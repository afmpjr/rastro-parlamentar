import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/metodologia")({
  head: () => ({ meta: [
    { title: "Metodologia e limitações — Plenário Aberto" },
    { name: "description", content: "Fontes, critérios, limitações e lacunas conhecidas do monitor de parlamentares." },
    { property: "og:title", content: "Metodologia e limitações — Plenário Aberto" },
    { property: "og:description", content: "Como coletamos, o que mostramos e o que ainda falta." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Met,
});

const lacunas = [
  ["Presença por parlamentar e votações de deputados", "Médio", "Agregar votações nominais por sessão"],
  ["Histórico/versões das coletas", "Médio", "Armazenar snapshots com hash e data"],
  ["Contratos, emendas, transferências, estados e municípios", "Fora do MVP", "Fases seguintes"],
];

function Met() {
  return (
    <article className="max-w-3xl space-y-6">
      <h1 className="text-4xl font-bold">Metodologia e limitações</h1>
      <p>Os dados vêm diretamente das APIs de Dados Abertos da Câmara dos Deputados e do Senado Federal, consultadas no momento do acesso (com reutilização das consultas por até 1 hora). Se uma atualização falhar, as telas com cache podem mostrar a última consulta bem-sucedida de até 24 horas atrás, com aviso e o horário original preservado. Quando a API de despesas da Câmara volta vazia, lemos o arquivo anual oficial (ZIP/CSV) publicado pela Câmara. Cada página lista as URLs exatas consultadas e o horário da coleta.</p>
      <h2 className="text-2xl font-bold">Como ler</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li><b>Dado oficial</b>: reproduzido como publicado pela fonte.</li>
        <li><b>Cálculo da plataforma</b>: somas e rankings feitos por nós a partir dos dados oficiais.</li>
        <li>Valores altos, fornecedores recorrentes ou anomalias <b>não comprovam irregularidade</b>.</li>
        <li>Os mesmos critérios se aplicam a todos os parlamentares, independentemente de partido.</li>
      </ul>
      <h2 className="text-2xl font-bold">Despesas e fornecedores</h2>
      <p>O ranking soma os valores líquidos das notas por CNPJ ou CPF; na ausência do documento, usa o nome publicado. Estornos entram como valores negativos, e o percentual usa o total líquido dos filtros. Um saldo não positivo não permite calcular percentual. O ranking cobre apenas as notas retornadas pela fonte no período consultado, não todos os contratos do fornecedor.</p>
      <h2 className="text-2xl font-bold">Alinhamento nas votações</h2>
      <p>Na Câmara, governo e oposição são comparados às orientações oficiais registradas pelas respectivas lideranças, não a uma classificação editorial do parlamentar. Contam somente pares de voto e orientação Sim ou Não; ausências, abstenções, obstrução e bancada liberada ficam de fora. O número de votações comparáveis acompanha o percentual. Seguir o partido é uma medida separada: compara o voto com a maioria da bancada naquela votação.</p>
      <p>Sem orientações oficiais comparáveis, não há percentual — isso não significa 0%. O Senado mantém a comparação de votos sem atribuir orientação de governo ou oposição. Votações simbólicas e secretas não entram neste comparativo nominal.</p>
      <h2 className="text-2xl font-bold">Registro de lacunas</h2>
      <table className="w-full text-sm"><thead><tr className="border-b-2 border-foreground text-left"><th className="py-1">Lacuna</th><th>Impacto</th><th>Como fechar</th></tr></thead>
        <tbody>{lacunas.map(([a, b, c]) => <tr key={a} className="border-b border-border"><td className="py-2 pr-2">{a}</td><td className="pr-2">{b}</td><td>{c}</td></tr>)}</tbody></table>
      <h2 className="text-2xl font-bold">Correções</h2>
      <p>Encontrou um erro? A fonte original prevalece; correções são registradas com data.</p>
    </article>
  );
}

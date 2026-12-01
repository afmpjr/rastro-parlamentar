/**
 * Leitor de CSV em fluxo (separador ";"), que respeita aspas, aspas duplicadas
 * e quebras de linha dentro de campos — os arquivos da Câmara têm ementas com várias linhas.
 * Puro: recebe pedaços de texto e devolve as linhas completas já divididas em campos.
 */
export function criarLeitorCsv(sep = ";") {
  let campo = "", linha: string[] = [], aspas = false, anterior = "";
  const prontas: string[][] = [];
  const fechaLinha = () => { linha.push(campo); campo = ""; if (linha.length > 1 || linha[0] !== "") prontas.push(linha); linha = []; };
  return {
    /** Processa um pedaço; com `fim`, fecha a última linha. Retorna as linhas completas. */
    ler(txt: string, fim = false): string[][] {
      for (let i = 0; i < txt.length; i++) {
        const ch = txt[i]!;
        if (aspas) {
          if (ch === '"') { aspas = false; anterior = '"'; continue; }
          campo += ch;
        } else if (ch === '"') {
          if (anterior === '"') campo += '"'; // aspas duplicadas dentro de campo
          aspas = true;
        } else if (ch === sep) { linha.push(campo); campo = ""; }
        else if (ch === "\n") fechaLinha();
        else if (ch !== "\r" && ch !== "\uFEFF") campo += ch;
        anterior = ch === '"' ? anterior : "";
      }
      if (fim && (campo !== "" || linha.length)) fechaLinha();
      return prontas.splice(0);
    },
  };
}

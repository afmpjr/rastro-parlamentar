import { NOMES_UF } from "./ufs";
/** O arquivo da CGU usa o nome completo do estado; links internos também podem enviar a sigla. */
export function estadoEmendas(uf: string) {
  const texto = uf.trim().toUpperCase();
  return (NOMES_UF[texto] ?? texto).toUpperCase();
}

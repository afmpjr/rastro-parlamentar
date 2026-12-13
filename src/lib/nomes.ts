const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e"]);

/** Nome em maiúsculas (como o TSE publica) escrito com iniciais maiúsculas; nomes já mistos ficam como estão. */
export function nomeLegivel(nome: string) {
  if (!nome || nome !== nome.toUpperCase()) return nome;
  return nome.toLowerCase().split(/(\s+|-)/).map((p, i) => (i > 0 && PARTICULAS.has(p)) || !/\p{L}/u.test(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)).join("");
}

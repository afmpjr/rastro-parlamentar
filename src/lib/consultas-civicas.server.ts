import { criarConsultasCivicas, type PersistenciaCivica } from "./persistencia";

export async function consultasCivicas(repositorios?: PersistenciaCivica) {
  if (repositorios) return criarConsultasCivicas(repositorios);
  const { criarPersistenciaCloud } = await import("./persistencia-cloud.server");
  return criarConsultasCivicas(await criarPersistenciaCloud());
}
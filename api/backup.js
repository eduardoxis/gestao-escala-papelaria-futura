import { sessaoServidor } from "../server/firebase-servidor.mjs";
import { ErroEscala, ehGestorEscalas } from "../server/escalas-acesso.mjs";
import { COLECOES_BACKUP, codificarValor } from "../js/backup.js";
export async function paginaBackup(db, uid, colecao, cursor) {
  const perfil = await db.doc("usuarios/" + uid).get();
  if (
    !perfil.exists ||
    perfil.data().ativo === false ||
    !ehGestorEscalas(perfil.data())
  )
    throw new ErroEscala("Somente o gestor pode exportar o backup.", 403);
  if (
    !COLECOES_BACKUP.includes(colecao) ||
    (cursor &&
      (typeof cursor !== "string" ||
        cursor.includes("/") ||
        cursor.length > 300))
  )
    throw new ErroEscala("Coleção ou cursor inválido.");
  let consulta = db.collection(colecao).orderBy("__name__").limit(101);
  if (cursor) consulta = consulta.startAfter(cursor);
  const snap = await consulta.get();
  const docs = snap.docs.slice(0, 100);
  return {
    documentos: docs.map((d) => ({
      path: colecao + "/" + d.id,
      dados: codificarValor(d.data()),
    })),
    cursor: snap.docs.length > 100 ? docs.at(-1).id : null,
  };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vary", "Authorization");
  try {
    if (req.method !== "GET") throw new ErroEscala("Utilize GET.", 405);
    const { db, uid } = await sessaoServidor(req);
    const q = {
      ...Object.fromEntries(new URL(req.url, "https://localhost").searchParams),
      ...req.query,
    };
    return res
      .status(200)
      .json(await paginaBackup(db, uid, q.colecao, q.cursor));
  } catch (erro) {
    return res
      .status(erro instanceof ErroEscala ? erro.status : 500)
      .json({
        erro:
          erro instanceof ErroEscala
            ? erro.message
            : "O backup não foi concluído. Nenhum arquivo parcial será oferecido.",
      });
  }
}

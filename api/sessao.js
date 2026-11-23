import { sessaoServidor } from "../server/firebase-servidor.mjs";
import { ErroEscala } from "../server/escalas-acesso.mjs";
export async function consultarPerfil(db, uid) {
  const snap = await db.doc("usuarios/" + uid).get();
  if (!snap.exists || snap.data().ativo === false)
    throw new ErroEscala(
      "Conta sem cadastro ativo. Solicite acesso ao responsável.",
      403,
    );
  const p = snap.data();
  return {
    nome: p.nome || p.email || "",
    roles: Array.isArray(p.roles) ? p.roles : [p.role || "user"],
  };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vary", "Authorization");
  try {
    if (req.method !== "GET") throw new ErroEscala("Utilize GET.", 405);
    const { db, uid } = await sessaoServidor(req);
    return res.status(200).json({ perfil: await consultarPerfil(db, uid) });
  } catch (erro) {
    return res
      .status(erro instanceof ErroEscala ? erro.status : 500)
      .json({
        erro:
          erro instanceof ErroEscala
            ? erro.message
            : "Não foi possível conferir o acesso. Confira a configuração do servidor.",
      });
  }
}

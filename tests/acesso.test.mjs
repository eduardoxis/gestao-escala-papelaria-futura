import test from "node:test";
import assert from "node:assert/strict";
import { fixtures } from "./escalas-fixture.mjs";
import sessao, { consultarPerfil } from "../api/sessao.js";
import backup, { paginaBackup } from "../api/backup.js";

function banco() {
  const { db: mem } = fixtures();
  const wrap = (ref) =>
    new Proxy(ref, {
      get(alvo, chave) {
        if (chave === "get")
          return () => mem.runTransaction((tx) => tx.get(alvo));
        const v = alvo[chave];
        return typeof v === "function"
          ? (...args) => wrap(v.apply(alvo, args))
          : v;
      },
    });
  return {
    mem,
    db: {
      doc: (p) => wrap(mem.doc(p)),
      collection: (p) => wrap(mem.collection(p)),
    },
  };
}
test("sessão devolve apenas o próprio perfil mínimo e bloqueia conta desativada", async () => {
  const { db, mem } = banco();
  mem.registros.set("usuarios/gestor", {
    nome: "Ana",
    roles: ["gestor_escalas"],
    observacaoPrivada: "segredo",
  });
  assert.deepEqual(await consultarPerfil(db, "gestor"), {
    nome: "Ana",
    roles: ["gestor_escalas"],
  });
  mem.registros.get("usuarios/gestor").ativo = false;
  await assert.rejects(
    () => consultarPerfil(db, "gestor"),
    (e) => e.status === 403,
  );
});
test("backup pagina sem repetição, mantém dados e não acessa coleções do sistema de vendas", async () => {
  const { db, mem } = banco();
  for (let i = 0; i < 105; i++)
    mem.registros.set("pf_escalas/" + String(i).padStart(4, "0"), {
      semana: "2026-11-30",
      revisao: i,
    });
  const a = await paginaBackup(db, "gestor", "pf_escalas"),
    b = await paginaBackup(db, "gestor", "pf_escalas", a.cursor);
  assert.equal(a.documentos.length, 100);
  assert.equal(b.documentos.length, 5);
  assert.equal(b.cursor, null);
  assert.equal(
    new Set([...a.documentos, ...b.documentos].map((d) => d.path)).size,
    105,
  );
  await assert.rejects(
    () => paginaBackup(db, "ana", "pf_escalas"),
    (e) => e.status === 403,
  );
  await assert.rejects(
    () => paginaBackup(db, "gestor", "cotacoes"),
    (e) => e.status === 400,
  );
  await assert.rejects(
    () => paginaBackup(db, "gestor", "pf_escalas", "../usuarios"),
    (e) => e.status === 400,
  );
});
test("sessão e exportação recusam chamadas sem autenticação antes de acessar o banco", async () => {
  for (const handler of [sessao, backup]) {
    const res = {
      setHeader() {},
      status(n) {
        this.codigo = n;
        return this;
      },
      json(v) {
        this.dados = v;
        return this;
      },
    };
    await handler({ method: "GET", headers: {}, url: "/api/teste" }, res);
    assert.equal(res.codigo, 401);
  }
});

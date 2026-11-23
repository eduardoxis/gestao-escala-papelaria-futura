import test from "node:test";
import assert from "node:assert/strict";
import { criarServidor } from "../tools/servidor-local.mjs";

test("servidor local oferece apenas o aplicativo e impede acesso a arquivos privados", async (t) => {
  const servidor = criarServidor();
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  t.after(() => {
    servidor.closeAllConnections();
    servidor.close();
  });
  const base = "http://127.0.0.1:" + servidor.address().port;
  const inicio = await fetch(base);
  assert.equal(inicio.status, 200);
  assert.match(await inicio.text(), /Gestão Escala Papelaria Futura/);
  assert.equal((await fetch(base + "/js/app.js")).status, 200);
  for (const caminho of [
    "/.env.local",
    "/server/firebase-servidor.mjs",
    "/node_modules/firebase-admin/package.json",
    "/package.json",
    "/js/%2e%2e%2fserver/firebase-servidor.mjs",
  ])
    assert.equal((await fetch(base + caminho)).status, 404, caminho);
  assert.equal((await fetch(base, { method: "HEAD" })).status, 200);
});

test("APIs locais reais exigem autenticação e respeitam aliases do calendário", async (t) => {
  const servidor = criarServidor();
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  t.after(() => {
    servidor.closeAllConnections();
    servidor.close();
  });
  const base = "http://127.0.0.1:" + servidor.address().port;
  for (const caminho of [
    "/api/sessao",
    "/api/backup",
    "/api/feriados?ano=2026",
    "/api/feriados/status?ano=2026",
  ]) {
    const r = await fetch(base + caminho);
    assert.equal(r.status, 401);
    assert.equal(typeof (await r.json()).erro, "string");
    assert.match(r.headers.get("cache-control"), /no-store/);
  }
  const r = await fetch(base + "/api/escalas", {
    method: "POST",
    body: JSON.stringify({ acao: "carregar" }),
  });
  assert.equal(r.status, 401);
  assert.equal((await fetch(base + "/api/desconhecida")).status, 404);
});

test("servidor recusa JSON inválido e corpo excessivo antes de executar a API", async (t) => {
  const servidor = criarServidor({ limiteCorpo: 100 });
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  t.after(() => {
    servidor.closeAllConnections();
    servidor.close();
  });
  const url = "http://127.0.0.1:" + servidor.address().port + "/api/escalas";
  assert.equal((await fetch(url, { method: "POST", body: "{" })).status, 400);
  assert.equal(
    (await fetch(url, { method: "POST", body: "x".repeat(200) })).status,
    413,
  );
});

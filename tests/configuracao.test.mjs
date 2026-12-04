import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { conferirConfiguracao } from "../tools/verificar-config.mjs";

test("diagnóstico identifica falta de configuração sem exibir valores privados", () => {
  const r = conferirConfiguracao({ PORT: "invalida" }, "22.0.0");
  assert.equal(r.erros.length, 3);
  assert.equal(r.avisos.length, 1);
  const segredo = "VALOR_PRIVADO_DO_TESTE";
  const invalido = conferirConfiguracao(
    { FIREBASE_SERVICE_ACCOUNT_JSON: segredo },
    "24.0.0",
  );
  assert.ok(invalido.erros.some((e) => e.includes("JSON válido")));
  assert.ok(!JSON.stringify(invalido).includes(segredo));
});
test("diagnóstico confere projeto, conta e chave sem consultar ou alterar o Firebase", () => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 1024,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const conta = {
    type: "service_account",
    project_id: "gestao-escala-papelaria-futura",
    client_email: "teste@gestao-escala-papelaria-futura.iam.gserviceaccount.com",
    private_key: privateKey,
  };
  const ambiente = {
    FIREBASE_SERVICE_ACCOUNT_JSON: JSON.stringify(conta),
    CRON_SECRET: "x".repeat(40),
  };
  assert.deepEqual(conferirConfiguracao(ambiente, "24.0.0"), {
    erros: [],
    avisos: [],
  });
  conta.project_id = "outro-projeto";
  ambiente.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify(conta);
  assert.ok(
    conferirConfiguracao(ambiente, "24.0.0").erros.some((e) =>
      e.includes("gestao-escala-papelaria-futura"),
    ),
  );
});

import { createPrivateKey } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

export function conferirConfiguracao(ambiente, versao = process.versions.node) {
  const erros = [],
    avisos = [];
  if (Number(versao.split(".")[0]) < 24)
    erros.push(
      "Utilize Node.js 24 ou superior para executar todos os comandos deste projeto.",
    );
  const porta = Number(ambiente.PORT || 4173);
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535)
    erros.push("PORT deve ser um número de 1 a 65535.");
  if (!ambiente.FIREBASE_SERVICE_ACCOUNT_JSON) {
    erros.push(
      "Configure FIREBASE_SERVICE_ACCOUNT_JSON em .env.local ou nas variáveis do servidor.",
    );
  } else {
    let conta;
    try {
      conta = JSON.parse(ambiente.FIREBASE_SERVICE_ACCOUNT_JSON);
    } catch {
      erros.push("FIREBASE_SERVICE_ACCOUNT_JSON não contém um JSON válido.");
    }
    if (conta) {
      if (conta.project_id !== "gestao-escala-papelaria-futura")
        erros.push(
          "A conta de serviço deve pertencer ao Firebase gestao-escala-papelaria-futura, usado pelo aplicativo.",
        );
      if (
        conta.type !== "service_account" ||
        !/^[^\s@]+@[^\s@]+\.gserviceaccount\.com$/.test(
          conta.client_email || "",
        )
      )
        erros.push(
          "Use o JSON de uma conta de serviço do Firebase, com type e client_email válidos.",
        );
      try {
        createPrivateKey(conta.private_key || "");
      } catch {
        erros.push(
          "A chave privada da conta de serviço está ausente ou não pôde ser lida. Preserve os caracteres de quebra de linha do JSON original.",
        );
      }
    }
  }
  if (!ambiente.CRON_SECRET || ambiente.CRON_SECRET.length < 32)
    avisos.push(
      "Configure CRON_SECRET com pelo menos 32 caracteres para ativar a atualização diária na Vercel. A atualização manual continua disponível ao gestor.",
    );
  return { erros, avisos };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const resultado = conferirConfiguracao(process.env);
  if (
    !fs.existsSync(
      new URL("../node_modules/firebase-admin/package.json", import.meta.url),
    )
  )
    resultado.erros.push("Instale as dependências com INSTALAR.cmd ou npm ci.");
  console.log("Verificação do Gestão Escala Papelaria Futura");
  for (const erro of resultado.erros) console.log("PENDENTE: " + erro);
  for (const aviso of resultado.avisos) console.log("AVISO: " + aviso);
  if (!resultado.erros.length)
    console.log(
      "Configuração local verificada. A validade da conta e suas permissões serão conferidas pelo Firebase ao entrar.",
    );
  else
    console.log(
      "Consulte README.md para concluir a configuração. Nenhuma chave foi exibida.",
    );
  process.exitCode = resultado.erros.length ? 1 : 0;
}

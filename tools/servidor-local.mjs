import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const rotas = {
  "/api/sessao": () => import("../api/sessao.js"),
  "/api/escalas": () => import("../api/escalas.js"),
  "/api/feriados": () => import("../api/feriados.js"),
  "/api/backup": () => import("../api/backup.js"),
};
const tipos = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};
const config = JSON.parse(
  await fs.readFile(new URL("../vercel.json", import.meta.url), "utf8"),
);

function responder(res, status, dados) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(dados));
}

export function criarServidor({ limiteCorpo = 700000 } = {}) {
  return http.createServer(async (req, res) => {
    for (const item of config.headers.find((item) => item.source === "/(.*)")
      ?.headers || [])
      res.setHeader(item.key, item.value);
    try {
      const url = new URL(req.url, "http://localhost");
      if (
        url.pathname === "/api/feriados/status" ||
        url.pathname === "/api/feriados/sincronizar"
      ) {
        url.searchParams.set(
          "acao",
          url.pathname.endsWith("status") ? "status" : "sincronizar",
        );
        url.pathname = "/api/feriados";
      }
      if (url.pathname.startsWith("/api/")) {
        const importar = rotas[url.pathname];
        if (!importar)
          return responder(res, 404, { erro: "Serviço não encontrado." });
        if (!["GET", "POST", "HEAD"].includes(req.method))
          return responder(res, 405, { erro: "Método não permitido." });
        if (req.method === "POST") {
          const partes = [];
          let total = 0;
          for await (const parte of req) {
            total += parte.length;
            if (total > limiteCorpo) {
              responder(res, 413, { erro: "Solicitação muito grande." });
              req.resume();
              return;
            }
            partes.push(parte);
          }
          try {
            req.body = JSON.parse(
              Buffer.concat(partes).toString("utf8") || "{}",
            );
          } catch {
            return responder(res, 400, {
              erro: "Dados enviados em formato inválido.",
            });
          }
        }
        req.url = url.pathname + url.search;
        req.query = Object.fromEntries(url.searchParams);
        res.status = (codigo) => {
          res.statusCode = codigo;
          return res;
        };
        res.json = (dados) => {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify(dados));
          return res;
        };
        const { default: handler } = await importar();
        return await handler(req, res);
      }
      if (!["GET", "HEAD"].includes(req.method))
        return responder(res, 405, { erro: "Método não permitido." });
      let relativo;
      try {
        relativo = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      } catch {
        return responder(res, 400, { erro: "Endereço inválido." });
      }
      if (!relativo) relativo = "index.html";
      const arquivo = path.resolve(raiz, relativo);
      const caminho = path.relative(raiz, arquivo);
      if (
        caminho.startsWith("..") ||
        path.isAbsolute(caminho) ||
        !(caminho === "index.html" || /^(js|css|img)[\\/]/.test(caminho)) ||
        !tipos[path.extname(arquivo)]
      )
        return responder(res, 404, { erro: "Página não encontrada." });
      let conteudo;
      try {
        conteudo = await fs.readFile(arquivo);
      } catch (erro) {
        if (["ENOENT", "EISDIR", "ENOTDIR"].includes(erro.code))
          return responder(res, 404, { erro: "Página não encontrada." });
        throw erro;
      }
      res.writeHead(200, {
        "Content-Type": tipos[path.extname(arquivo)],
        "Cache-Control": "no-cache",
      });
      res.end(req.method === "HEAD" ? undefined : conteudo);
    } catch (erro) {
      console.error("Falha no servidor local:", erro.code || erro.name);
      if (!res.headersSent)
        responder(res, 500, {
          erro: "Não foi possível concluir a operação. Confira a configuração do servidor.",
        });
      else if (!res.writableEnded) res.end();
    }
  });
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const porta = Number(process.env.PORT || 4173);
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
    console.error("Informe uma porta válida na variável PORT.");
    process.exitCode = 1;
  } else {
    const servidor = criarServidor();
    servidor.on("error", (erro) => {
      console.error(
        erro.code === "EADDRINUSE"
          ? "A porta está em uso. Feche a outra execução ou altere PORT."
          : "Não foi possível iniciar o servidor local.",
      );
      process.exitCode = 1;
    });
    servidor.listen(porta, "127.0.0.1", () => {
      console.log(`Gestão Escala Papelaria Futura: http://127.0.0.1:${porta}`);
      console.log(
        "Use Ctrl+C para encerrar. Os dados são acessados pelo Firebase configurado.",
      );
    });
    process.once("SIGINT", () => servidor.close());
  }
}

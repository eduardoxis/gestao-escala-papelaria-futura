// Teste do aplicativo isolado. APIs reais com banco em memória; login simulado.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import {
  apiTeste,
  apiCalendarioTeste,
  apiBackupTeste,
  verificar,
} from "./escalas-interface.mjs";
const repo = fileURLToPath(new URL("../", import.meta.url));
const pasta = fileURLToPath(
  new URL("../../escalas-ui/" + Date.now() + "/", import.meta.url),
);
fs.mkdirSync(pasta, { recursive: true });
const chrome =
  process.env.CHROME_BIN ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const sdk = `import {auth} from '/js/firebase-config.js';const observadores=[];const usuario={uid:'admin',email:'teste@example.test',getIdToken:async()=>'teste_escalas'};if(sessionStorage.getItem('loginQA'))auth.currentUser=usuario;export function onAuthStateChanged(a,cb){observadores.push(cb);queueMicrotask(()=>cb(auth.currentUser));return()=>{};}export async function signInWithEmailAndPassword(a,email,senha){sessionStorage.setItem('loginQA','1');auth.currentUser=usuario;observadores.forEach(cb=>cb(usuario));return {user:usuario};}export async function signOut(){sessionStorage.removeItem('loginQA');auth.currentUser=null;observadores.forEach(cb=>cb(null));}export async function sendPasswordResetEmail(){}`;
const servidor = http.createServer(async (req, res) => {
  let p = new URL(req.url, "http://localhost").pathname;
  if (p === "/api/escalas") return apiTeste(req, res);
  if (p === "/api/feriados") return apiCalendarioTeste(req, res);
  if (p === "/api/backup") return apiBackupTeste(req, res);
  if (p === "/api/sessao") {
    res.setHeader("content-type", "application/json");
    return res.end(
      JSON.stringify({ perfil: { nome: "Admin Teste", roles: ["admin"] } }),
    );
  }
  if (p === "/__authsdk.js") {
    res.setHeader("content-type", "text/javascript");
    return res.end(sdk);
  }
  if (p === "/js/firebase-config.js") {
    res.setHeader("content-type", "text/javascript");
    return res.end("export const auth={currentUser:null};export const db={};");
  }
  if (p === "/") p = "/index.html";
  const arq = path.resolve(repo, "." + p);
  if (!arq.startsWith(repo) || !fs.existsSync(arq)) {
    res.statusCode = 404;
    return res.end();
  }
  let b = fs.readFileSync(arq);
  if (p.endsWith(".js")) {
    res.setHeader("content-type", "text/javascript");
    b = b
      .toString()
      .replaceAll(
        "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js",
        "/__authsdk.js",
      );
  } else if (p.endsWith(".css")) res.setHeader("content-type", "text/css");
  else if (p.endsWith(".html")) {
    res.setHeader("content-type", "text/html");
    b = b
      .toString()
      .replace(
        "<head>",
        '<head><script>window.__erros=[];addEventListener("error",e=>window.__erros.push(e.message));addEventListener("unhandledrejection",e=>window.__erros.push(String(e.reason?.stack||e.reason)));</script>',
      );
  }
  res.end(b);
});
await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
const processo = spawn(
  chrome,
  [
    "--headless=new",
    "--disable-gpu",
    "--disable-background-networking",
    "--no-first-run",
    "--no-default-browser-check",
    "--remote-debugging-port=0",
    "--user-data-dir=" + pasta,
    "about:blank",
  ],
  { windowsHide: true, stdio: "ignore" },
);
let ws;
const pendentes = new Map();
let id = 0;
function comando(method, params = {}) {
  return new Promise((resolve, reject) => {
    const n = ++id;
    pendentes.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
}
try {
  const portaArquivo = path.join(pasta, "DevToolsActivePort");
  for (let i = 0; i < 200 && !fs.existsSync(portaArquivo); i++) await pausa(50);
  const porta = fs.readFileSync(portaArquivo, "utf8").split("\n")[0];
  const abas = await (
    await fetch("http://127.0.0.1:" + porta + "/json")
  ).json();
  ws = new WebSocket(abas.find((t) => t.type === "page").webSocketDebuggerUrl);
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pendentes.get(m.id);
      pendentes.delete(m.id);
      m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);
    }
  });
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const avaliar = async (expression) => {
    const r = await comando("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw Error(
        r.exceptionDetails.text +
          ": " +
          r.exceptionDetails.exception?.description,
      );
    return r.result.value;
  };
  await comando("Page.navigate", {
    url: "http://127.0.0.1:" + servidor.address().port + "/",
  });
  for (let i = 0; i < 200; i++) {
    if (
      await avaliar(
        '!!document.getElementById("formLogin")&&!document.getElementById("acesso").hidden',
      )
    )
      break;
    await pausa(50);
  }
  const cabecalhoOculto =
    'getComputedStyle(document.querySelector(".app-header")).display === "none"';
  assert.ok(await avaliar(cabecalhoOculto), "Cabeçalho visível no login");
  await avaliar(
    `document.getElementById('email').value='teste@example.test';document.getElementById('senha').value='senhaQA';document.getElementById('formLogin').requestSubmit();`,
  );
  for (let i = 0; i < 200; i++) {
    if (await avaliar('!!document.getElementById("esSemana")')) break;
    await pausa(50);
  }
  assert.ok(
    await avaliar('!!document.getElementById("esSemana")'),
    "Login não abriu escalas",
  );
  assert.equal(await avaliar(cabecalhoOculto), false, "Cabeçalho oculto nas escalas");
  assert.equal(await avaliar('document.body.textContent.includes("Conferir no servidor")'), false);
  const larguras = [320, 360, 375, 390, 414, 430, 480, 600, 768, 820, 1024, 1280, 1366, 1440, 1920, 2560, 3840];
  const paisagem = [[740, 360], [844, 390], [1024, 768], [1180, 820]];
  const telas = [
    ...larguras.map((width) => [width, width < 768 ? 844 : 900]),
    ...paisagem,
  ];
  const secoes = await avaliar('[...document.querySelectorAll(".es-abas button")].map((b) => b.dataset.aba)');
  assert.equal(secoes.length, 9);
  for (const [largura, altura] of telas) {
    await comando("Emulation.setDeviceMetricsOverride", {
      width: largura,
      height: altura,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const aba of secoes) {
      const estadoVisual = await avaliar(`(async () => {
        const seletor = '.es-abas [data-aba="' + ${JSON.stringify(aba)} + '"]';
        document.querySelector(seletor).click();
        const painel = document.querySelector('#esPainel');
        for (let i = 0; i < 100 && painel.querySelector('[aria-busy="true"]'); i++) {
          await new Promise((resolve) => setTimeout(resolve, 25));
        }
        return {
          selecionada: document.querySelector(seletor).getAttribute('aria-pressed'),
          vazia: !painel.textContent.trim(),
          excedeu: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        };
      })()`);
      assert.deepEqual(estadoVisual, { selecionada: "true", vazia: false, excedeu: false }, `${aba} em ${largura}×${altura}`);
    }
  }
  await comando("Emulation.clearDeviceMetricsOverride");
  console.log(`OK LAYOUT: ${secoes.length} seções em ${telas.length} dimensões.`);
  await comando("Page.reload");
  for (let i = 0; i < 200; i++) {
    if (await avaliar('!!document.getElementById("esSemana")')) break;
    await pausa(50);
  }
  await verificar({ avaliar, comando, pausa, pasta });
  await comando("Browser.setDownloadBehavior", { behavior: "deny" });
  await avaliar(
    `window.__backupTexto=null;const criar=URL.createObjectURL;URL.createObjectURL=b=>{b.text().then(t=>window.__backupTexto=t);return criar(b);};document.querySelector('.app-conta summary').click();document.getElementById('btnBackup').click();`,
  );
  for (let i = 0; i < 200; i++) {
    if (
      await avaliar(
        '!!window.__backupTexto&&!document.getElementById("btnBackup").disabled',
      )
    )
      break;
    await pausa(50);
  }
  const backup = await avaliar("JSON.parse(window.__backupTexto)");
  assert.ok(backup.totalDocumentos > 0);
  assert.equal(backup.escopo, "futura-escalas");
  assert.ok(backup.documentos.every((d) => !d.path.startsWith("cotacoes/")));
  await avaliar('document.getElementById("btnSair").click()');
  for (let i = 0; i < 200; i++) {
    if (
      await avaliar(
        '!!document.getElementById("acesso")&&!document.getElementById("acesso").hidden',
      )
    )
      break;
    await pausa(50);
  }
  assert.ok(
    await avaliar(
      '!document.getElementById("acesso").hidden&&document.getElementById("page-escalas").hidden',
    ),
    "Sair não protegeu a tela",
  );
  assert.ok(await avaliar(cabecalhoOculto), "Cabeçalho visível após sair");
  console.log(
    "OK APLICATIVO INDEPENDENTE: login, sessão restaurada, escalas, calendário, publicação, impressão e logout. " +
      pasta,
  );
} finally {
  if (ws?.readyState === 1) {
    await Promise.race([comando("Browser.close").catch(() => {}), pausa(1000)]);
    ws.close();
  }
  processo.kill();
  servidor.close();
}

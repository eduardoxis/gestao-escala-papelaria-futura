import "./componentes.js";
import { auth } from "./firebase-config.js";
import {
  entrar,
  sair,
  recuperar,
  acompanharSessao,
  perfilAtual,
  temCargo,
} from "./auth.js";
import { iniciarEscalas } from "./escalas-ui.js";
import { baixarBackup } from "./backup-ui.js";
const el = (id) => document.getElementById(id);
let iniciou = false;
el("formLogin").onsubmit = async (e) => {
  e.preventDefault();
  el("btnEntrar").disabled = true;
  el("erroLogin").textContent = "";
  try {
    await entrar(el("email").value.trim(), el("senha").value);
  } catch {
    el("erroLogin").textContent =
      "Não foi possível entrar. Confira seu e-mail, senha e conexão.";
  } finally {
    el("btnEntrar").disabled = false;
  }
};
el("btnRecuperar").onclick = async () => {
  if (!el("email").reportValidity() || !el("email").value) return;
  el("btnRecuperar").disabled = true;
  try {
    await recuperar(el("email").value.trim());
    window.mostrarToast(
      "Se o endereço estiver cadastrado, você receberá as instruções de recuperação.",
    );
  } catch {
    window.mostrarToast(
      "Não foi possível solicitar a recuperação. Tente novamente.",
      "error",
    );
  } finally {
    el("btnRecuperar").disabled = false;
  }
};
el("btnSair").onclick = async () => {
  try {
    await sair();
  } catch {
    window.mostrarToast("Não foi possível sair. Tente novamente.", "error");
  }
};
el("btnBackup").onclick = async () => {
  el("btnBackup").disabled = true;
  try {
    await baixarBackup();
    window.mostrarToast("Backup de escalas e calendário baixado.");
  } catch (erro) {
    window.mostrarToast(erro.message, "error");
  } finally {
    el("btnBackup").disabled = false;
  }
};
acompanharSessao(async (usuario) => {
  if (iniciou) {
    location.reload();
    return;
  }
  el("acesso").hidden = !!usuario;
  el("estadoSessao").hidden = !usuario;
  el("cabecalhoApp").hidden = !usuario;
  if (!usuario) {
    el("estadoSessao").hidden = true;
    return;
  }
  try {
    const perfil = await perfilAtual();
    if (auth.currentUser?.uid !== usuario.uid) return;
    const nome = perfil.nome || usuario.email || "Usuário";
    el("nomeUsuario").textContent = nome;
    el("avatarUsuario").textContent = nome.slice(0, 1).toLocaleUpperCase("pt-BR");
    el("cargoUsuario").textContent = temCargo(perfil, "admin")
      ? "Administrador"
      : temCargo(perfil, "gestor_escalas") ? "Gestor de escalas" : "Colaborador";
    el("acoesSessao").hidden = false;
    el("btnBackup").hidden = !(
      temCargo(perfil, "admin") || temCargo(perfil, "gestor_escalas")
    );
    el("estadoSessao").hidden = true;
    el("page-escalas").hidden = false;
    iniciou = true;
    iniciarEscalas(usuario, perfil);
    document.dispatchEvent(
      new CustomEvent("navegacao", { detail: { page: "escalas" } }),
    );
  } catch (erro) {
    const sec = el("estadoSessao");
    sec.replaceChildren();
    const titulo = document.createElement("h1");
    titulo.textContent = "Não foi possível carregar seu acesso";
    const texto = document.createElement("p");
    texto.textContent = erro.message;
    const tentar = document.createElement("button");
    tentar.className = "btn-primary";
    tentar.textContent = "Tentar novamente";
    tentar.onclick = () => location.reload();
    sec.append(titulo, texto, tentar);
  }
});

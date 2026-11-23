import { auth } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
export const temCargo = (perfil, cargo) =>
  (Array.isArray(perfil?.roles)
    ? perfil.roles
    : [perfil?.role || "user"]
  ).includes(cargo);
export const entrar = (email, senha) =>
  signInWithEmailAndPassword(auth, email, senha);
export const sair = () => signOut(auth);
export const recuperar = (email) => sendPasswordResetEmail(auth, email);
export const acompanharSessao = (callback) =>
  onAuthStateChanged(auth, callback);
export async function perfilAtual() {
  const token = await auth.currentUser.getIdToken();
  const resposta = await fetch("/api/sessao", {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
  });
  const dados = await resposta
    .json()
    .catch(() => ({
      erro: "Servidor indisponível. Confira a configuração do projeto.",
    }));
  if (!resposta.ok)
    throw Error(dados.erro || "Não foi possível conferir seu acesso.");
  return dados.perfil;
}

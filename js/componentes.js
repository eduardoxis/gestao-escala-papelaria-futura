export function escHtml(valor) {
  return String(valor ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
let focoAnterior;
window.abrirModal = (titulo, corpo, rodape = "") => {
  focoAnterior = document.activeElement;
  document.getElementById("modalTitulo").textContent = titulo;
  document.getElementById("modalBody").innerHTML = corpo;
  document.getElementById("modalFooter").innerHTML = rodape;
  document.getElementById("modalBackdrop").style.display = "flex";
  document.body.classList.add("modal-aberto");
  document.getElementById("btnFecharModal").focus();
};
window.fecharModal = () => {
  document.getElementById("modalBackdrop").style.display = "none";
  document.body.classList.remove("modal-aberto");
  focoAnterior?.focus();
};
document.getElementById("btnFecharModal").onclick = window.fecharModal;
document.getElementById("modalBackdrop").onclick = (e) => {
  if (e.target === e.currentTarget) window.fecharModal();
};
document.addEventListener("keydown", (e) => {
  if (document.getElementById("modalBackdrop").style.display === "none") return;
  if (e.key === "Escape") window.fecharModal();
  if (e.key === "Tab") {
    const campos = [
      ...document.querySelectorAll(
        "#modal button,#modal input,#modal select,#modal textarea,#modal a[href]",
      ),
    ].filter((el) => !el.disabled && el.getClientRects().length);
    const primeiro = campos[0],
      ultimo = campos.at(-1);
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro?.focus();
    }
  }
});
window.mostrarToast = (mensagem, tipo = "success") => {
  const item = document.createElement("div");
  item.className = "toast toast--show toast--" + tipo;
  const texto = document.createElement("span");
  texto.className = "toast-msg";
  texto.textContent = mensagem;
  const fechar = document.createElement("button");
  fechar.className = "toast-close";
  fechar.type = "button";
  fechar.setAttribute("aria-label", "Fechar aviso");
  fechar.textContent = "×";
  fechar.onclick = () => item.remove();
  item.append(texto, fechar);
  document.getElementById("toastContainer").append(item);
  setTimeout(() => item.remove(), 9000);
};

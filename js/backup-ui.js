import { auth } from "./firebase-config.js";
import { COLECOES_BACKUP } from "./backup.js";
export async function baixarBackup() {
  const token = await auth.currentUser.getIdToken();
  const iniciadoEm = new Date().toISOString();
  const documentos = [],
    contagens = {};
  for (const colecao of COLECOES_BACKUP) {
    let cursor = null;
    contagens[colecao] = 0;
    do {
      const q = new URLSearchParams({ colecao, ...(cursor ? { cursor } : {}) });
      const r = await fetch("/api/backup?" + q, {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      const pagina = await r
        .json()
        .catch(() => ({ erro: "Servidor de backup indisponível." }));
      if (!r.ok)
        throw Error(
          pagina.erro || "Não foi possível exportar o backup completo.",
        );
      documentos.push(...pagina.documentos);
      contagens[colecao] += pagina.documentos.length;
      cursor = pagina.cursor;
    } while (cursor);
  }
  const dados = {
    formato: "papelaria-futura-backup",
    versao: 1,
    escopo: "futura-escalas",
    projectId: "gestao-escala-papelaria-futura",
    iniciadoEm,
    concluidoEm: new Date().toISOString(),
    documentos,
    contagens,
    totalDocumentos: documentos.length,
    preferencias: {},
    colecoesExcluidas: [],
    observacoes: [
      "Inclui as coleções de escalas e calendário. Não inclui contas/senhas do Authentication, cadastros das outras áreas, regras ou arquivos externos. Evite edições durante a exportação.",
    ],
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Backup_Gestao_Escala_Papelaria_Futura_" + iniciadoEm.slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

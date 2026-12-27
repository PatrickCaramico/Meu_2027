/* Meu 2027: backup em JSON. Só sai do aparelho quando a pessoa pede, e um arquivo ruim nunca estraga o que está salvo. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, modelo } = M27;
  const APP = 'meu-2027';
  const AVISO_DIAS = 30;

  const exportar = (e, quando = new Date().toISOString()) => JSON.stringify({ app: APP, tipo: 'backup', formato: modelo.FORMATO, versao: modelo.VERSAO_APP, exportadoEm: quando, estado: e }, null, 1);

  /** Confere o arquivo sem mexer em nada: { erro } ou { estado, resumo }. */
  function ler(conteudo, hoje) {
    let b;
    try { b = JSON.parse(String(conteudo).replace(/^\uFEFF/, '')); } catch (_) { return { erro: 'Este arquivo não é um backup válido: o conteúdo está cortado ou não é JSON.' }; }
    if (!b || b.app !== APP || b.tipo !== 'backup' || !b.estado || typeof b.estado !== 'object' || Array.isArray(b.estado)) return { erro: 'Este arquivo não é um backup do Meu 2027.' };
    if (!(b.formato <= modelo.FORMATO)) return { erro: 'Este backup veio de uma versão mais nova do app. Atualize e tente de novo.' };
    const estado = modelo.limparEstado(b.estado, hoje);
    const lidas = Array.isArray(b.estado.metas) ? b.estado.metas.length : 0;
    return {
      estado,
      resumo: { exportadoEm: typeof b.exportadoEm === 'string' && D.valida(b.exportadoEm.slice(0, 10)) ? b.exportadoEm.slice(0, 10) : '', alteradoEm: estado.alteradoEm, metas: estado.metas.length, revisoes: estado.revisoes.filter((r) => r.feitaEm).length, conquistas: estado.conquistas.filter((c) => !c.oculta).length, tempos: estado.tempo.registros.length, prioridades: estado.prioridades.length, partidas: estado.comeca.sessoes.length, descartadas: lidas - estado.metas.length }
    };
  }
  /** O backup foi feito antes da última mudança deste aparelho? */
  const maisAntigo = (estado, atual) => !!(atual.alteradoEm && estado.alteradoEm < atual.alteradoEm);
  /** `modo`: 'juntar' acrescenta o que falta; 'trocar' substitui tudo. O tema continua o deste aparelho. */
  function aplicar(atual, novo, modo, hoje) {
    const e = modo === 'trocar' ? structuredClone(novo) : modelo.juntarEstados(atual, novo, hoje);
    e.config = { ...e.config, tema: atual.config.tema, backupEm: atual.config.backupEm };
    e.abertura.feita = e.abertura.feita || atual.abertura.feita || e.metas.length > 0;
    return e;
  }
  /** Já faz tempo que o que está aqui não é guardado em outro lugar? */
  const vencido = (e, hoje) => (e.metas.some((m) => !m.exemplo) || e.tempo.registros.length > 0 || e.prioridades.length > 0 || e.comeca.sessoes.length > 0) && D.dif(e.config.backupEm || e.criadoEm, hoje) >= AVISO_DIAS;
  M27.backup = { exportar, ler, maisAntigo, aplicar, vencido };
})();

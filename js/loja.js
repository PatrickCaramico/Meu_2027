/* Meu 2027: guarda o estado no navegador e cuida do desfazer. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const D = M27.datas;
  const CHAVE = 'meu-2027';
  const QUEBRADO = 'meu-2027:recuperar'; // se o que está salvo não puder ser lido, fica guardado aqui em vez de ser apagado
  const VOLTAS = 10;
  const loja = { estado: null, pilha: [], aoMudar: () => {}, aoFalhar: () => {} };
  const op = () => ({ hoje: D.hoje(), agora: D.agora(), instante: Date.now() });

  function carregar() {
    let bruto = null;
    try { bruto = localStorage.getItem(CHAVE); } catch (_) { /* navegador sem armazenamento */ }
    loja.estado = null;
    if (bruto) {
      try { loja.estado = M27.modelo.limparEstado(JSON.parse(bruto), D.hoje()); } catch (_) {
        try { localStorage.setItem(QUEBRADO, bruto); } catch (e) { /* sem espaço para a cópia */ }
      }
    }
    if (!loja.estado) loja.estado = M27.modelo.estadoInicial(D.hoje());
    return loja.estado;
  }
  function gravar() {
    loja.estado.alteradoEm = new Date().toISOString();
    try { localStorage.setItem(CHAVE, JSON.stringify(loja.estado)); return true; } catch (_) { loja.aoFalhar(); return false; }
  }
  /** Faz uma mudança com desfazer. `fazer` recebe o estado e devolve algo; `false` ou `null` cancela. */
  function mudar(rotulo, fazer) {
    const antes = JSON.stringify(loja.estado);
    const r = fazer(loja.estado, op());
    if (r === false || r === null) { loja.estado = JSON.parse(antes); return r; }
    loja.pilha.push({ rotulo, antes });
    if (loja.pilha.length > VOLTAS) loja.pilha.shift();
    gravar();
    loja.aoMudar();
    return r;
  }
  /** Mudança pequena, sem entrar no desfazer. `calado` grava sem redesenhar, para não interromper quem digita. */
  function ajustar(fazer, { calado = false } = {}) {
    fazer(loja.estado, op());
    gravar();
    if (!calado) loja.aoMudar();
  }
  function desfazer() {
    const x = loja.pilha.pop();
    if (!x) return '';
    loja.estado = JSON.parse(x.antes);
    gravar();
    loja.aoMudar();
    return x.rotulo;
  }
  const trocar = (rotulo, novo) => mudar(rotulo, () => { loja.estado = novo; return true; });
  function apagarTudo() {
    for (const k of [CHAVE, QUEBRADO]) { try { localStorage.removeItem(k); } catch (_) { /* nada a apagar */ } }
    loja.pilha = [];
    loja.estado = M27.modelo.estadoInicial(D.hoje());
    loja.aoMudar();
  }
  /** Outra aba mudou os dados: esta acompanha, para uma não apagar o que a outra fez. */
  addEventListener('storage', (ev) => {
    if (ev.key !== CHAVE && ev.key !== null) return;
    carregar();
    loja.pilha = [];
    loja.aoMudar();
  });
  M27.loja = Object.assign(loja, { CHAVE, carregar, mudar, ajustar, desfazer, trocar, apagarTudo, op });
})();

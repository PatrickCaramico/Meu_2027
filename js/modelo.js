/* Meu 2027: o formato dos dados. Cada módulo registra a sua fatia do estado (como nasce, como é limpa e como se junta com um backup).
   É por aqui que entram os módulos novos: registrar uma fatia basta para ela ser salva, exportada e importada. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const VERSAO_APP = '1.3.0';
  const FORMATO = 5; // sobe quando um campo muda de sentido ou uma fatia nova não puder ser perdida por versões antigas. 1: metas; 2: não usado; 3: tempo; 4: prioridades; 5: Começa Aí!
  const fatias = new Map();

  const novoId = () => globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const objeto = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const vetor = (x, max = 1000) => (Array.isArray(x) ? x.slice(0, max) : []);
  const texto = (x, max = 200) => (typeof x === 'string' ? x.slice(0, max) : '');
  const num = (x, padrao = 0, min = -1e12, max = 1e12) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : padrao);
  const um = (x, lista, padrao) => (lista.includes(x) ? x : padrao);
  const data = (x, padrao = '') => (M27.datas.valida(x) ? x : padrao);
  const id = (x) => (typeof x === 'string' && /^[\w:.-]{1,80}$/.test(x) ? x : novoId());
  /** Limpa uma lista de coisas com id, sem repetir. */
  const comId = (lista, limpar, max) => { const vistos = new Set(); return vetor(lista, max).map((x) => limpar(objeto(x))).filter((x) => x && !vistos.has(x.id) && vistos.add(x.id)); };
  /** Junta por id: o que já está no aparelho fica como está. */
  const juntarPorId = (atual, novo) => { const tem = new Set(atual.map((x) => x.id)); return [...atual, ...novo.filter((x) => !tem.has(x.id))]; };

  /** `limpar(bruto, { hoje, estado })` recebe qualquer coisa e devolve algo válido; `estado` traz as fatias já limpas, na ordem de registro. */
  const fatia = (nome, { inicial, limpar, juntar }) => { fatias.set(nome, { inicial, limpar, juntar }); };

  /** Fatias que esta versão não conhece passam inteiras: um backup de um módulo que falta aqui não perde nada, e quem o registrar depois limpa. Nada delas vai para a tela. */
  const desconhecidas = (b) => Object.entries(b).filter(([k]) => /^[a-z]\w{1,30}$/i.test(k) && !fatias.has(k) && !['formato', 'criadoEm', 'alteradoEm'].includes(k));

  function estadoInicial(hoje) {
    const e = { formato: FORMATO, criadoEm: hoje, alteradoEm: '' };
    for (const [nome, f] of fatias) e[nome] = f.inicial();
    return e;
  }
  function limparEstado(bruto, hoje) {
    const b = objeto(bruto);
    const e = { formato: FORMATO, criadoEm: data(b.criadoEm, hoje), alteradoEm: texto(b.alteradoEm, 40) };
    for (const [nome, f] of fatias) e[nome] = f.limpar(b[nome], { hoje, estado: e });
    return Object.assign(e, Object.fromEntries(desconhecidas(b)));
  }
  /** Acrescenta ao estado o que só existe em `novo`. */
  function juntarEstados(atual, novo, hoje) {
    const e = structuredClone(atual);
    for (const [nome, f] of fatias) if (f.juntar) e[nome] = f.juntar(e[nome], structuredClone(novo[nome]));
    for (const [k, v] of desconhecidas(novo)) if (!(k in e)) e[k] = structuredClone(v);
    return limparEstado(e, hoje);
  }

  fatia('config', {
    inicial: () => ({ tema: 'escuro', backupEm: '' }),
    limpar: (b) => ({ tema: um(objeto(b).tema, ['escuro', 'claro', 'sistema'], 'escuro'), backupEm: data(objeto(b).backupEm) })
  });

  M27.modelo = { VERSAO_APP, FORMATO, fatias, fatia, estadoInicial, limparEstado, juntarEstados, juntarPorId, novoId, limpos: { objeto, vetor, texto, num, um, data, id, comId } };
})();

/* Meu 2027: a matriz de prioridades. Anotar é rápido, decidir é um toque, e soltar vale tanto quanto fazer.
   Cada item mora em um de quatro lugares, conforme importa e tem pressa. Sem lugar, espera na caixa de entrada. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, metas, modelo } = M27;
  const { texto, um, data, id, comId } = modelo.limpos;
  const LUGARES = {
    fazer: { nome: 'Fazer agora', quando: 'Importa e tem pressa' },
    agendar: { nome: 'Dar uma data', quando: 'Importa, mas sem pressa' },
    encurtar: { nome: 'Encurtar ou passar adiante', quando: 'Tem pressa, mas importa pouco' },
    soltar: { nome: 'Soltar', quando: 'Não importa nem tem pressa' }
  };
  const PERTO = 2; // dias: o que tem data para até depois de amanhã já tem pressa
  const CHEIO = 5; // acima disso, a tela sugere escolher
  const NA_TELA_HOJE = 3;

  modelo.fatia('prioridades', {
    inicial: () => [],
    limpar: (b, { hoje, estado }) => comId(b, (x) => {
      const nome = texto(x.nome, 160).trim();
      if (!nome) return null;
      const fechadaEm = data(x.fechadaEm);
      return { id: id(x.id), nome, lugar: um(x.lugar, Object.keys(LUGARES), ''), data: data(x.data), meta: metas.achar(estado, x.meta) ? x.meta : '', criadaEm: data(x.criadaEm, hoje), situacao: fechadaEm ? um(x.situacao, ['feita', 'solta'], 'feita') : 'aberta', fechadaEm };
    }, 5000),
    juntar: modelo.juntarPorId
  });

  const achar = (e, pid) => e.prioridades.find((p) => p.id === pid) || null;
  const abertas = (e) => e.prioridades.filter((p) => p.situacao === 'aberta');
  const fechadas = (e) => e.prioridades.filter((p) => p.situacao !== 'aberta').reverse().sort((a, b) => (a.fechadaEm < b.fechadaEm ? 1 : a.fechadaEm > b.fechadaEm ? -1 : 0));
  /** Onde o item aparece hoje. O que importa e tem data chegando passa sozinho para "Fazer agora"; o lugar escolhido não muda. */
  const lugarDe = (p, hoje) => (p.lugar === 'agendar' && p.data && D.dif(hoje, p.data) <= PERTO ? 'fazer' : p.lugar);
  /** Abertas de um lugar: primeiro as com data, da mais próxima para a mais distante; depois, na ordem em que entraram. */
  const em = (e, lugar, hoje) => abertas(e).filter((p) => lugarDe(p, hoje) === lugar).sort((a, b) => ((a.data || '9') < (b.data || '9') ? -1 : (a.data || '9') > (b.data || '9') ? 1 : 0));

  function conferir({ nome, lugar = '', data: d = '', meta = '' }) {
    const erros = {};
    const n = String(nome || '').trim().slice(0, 160);
    if (!n) erros.nome = 'Escreva o que é.';
    if (d && !D.valida(d)) erros.data = 'Essa data não existe.';
    return { erros, dados: { nome: n, lugar: um(lugar, Object.keys(LUGARES), ''), data: d, meta } };
  }
  function criar(e, campos, hoje) {
    const { erros, dados } = conferir(campos);
    if (Object.keys(erros).length) return false;
    const p = { id: modelo.novoId(), ...dados, meta: metas.achar(e, dados.meta) ? dados.meta : '', criadaEm: hoje, situacao: 'aberta', fechadaEm: '' };
    e.prioridades.push(p);
    return p;
  }
  function editar(e, pid, campos) {
    const p = achar(e, pid); const { erros, dados } = conferir(campos);
    if (!p || Object.keys(erros).length) return false;
    return Object.assign(p, dados, { meta: metas.achar(e, dados.meta) ? dados.meta : '' });
  }
  function mover(e, pid, lugar) { const p = achar(e, pid); if (!p || !LUGARES[lugar]) return false; p.lugar = lugar; return true; }
  /** `como`: 'feita' ou 'solta'. As duas fecham o item e ficam no histórico. */
  function fechar(e, pid, como, hoje) { const p = achar(e, pid); if (!p || p.situacao !== 'aberta' || !['feita', 'solta'].includes(como)) return false; p.situacao = como; p.fechadaEm = hoje; return true; }
  function reabrir(e, pid) { const p = achar(e, pid); if (!p || p.situacao === 'aberta') return false; p.situacao = 'aberta'; p.fechadaEm = ''; return true; }
  function excluir(e, pid) { const n = e.prioridades.length; e.prioridades = e.prioridades.filter((p) => p.id !== pid); return e.prioridades.length < n; }

  /** Próximos passos escritos nas metas ativas da pessoa que ainda não estão na matriz: [{ meta, nome }]. */
  const passosDasMetas = (e) => metas.ativas(e).filter((m) => m.passo.trim() && !e.prioridades.some((p) => p.meta === m.id && p.nome === m.passo.trim())).map((m) => ({ meta: m, nome: m.passo.trim() }));
  /** O passo de uma meta importa por definição: entra em "Dar uma data". */
  function trazer(e, mid, hoje) { const x = passosDasMetas(e).find((y) => y.meta.id === mid); return x ? criar(e, { nome: x.nome, lugar: 'agendar', meta: mid }, hoje) : false; }

  M27.prioridades = { LUGARES, CHEIO, NA_TELA_HOJE, achar, abertas, fechadas, lugarDe, em, conferir, criar, editar, mover, fechar, reabrir, excluir, passosDasMetas, trazer };
})();

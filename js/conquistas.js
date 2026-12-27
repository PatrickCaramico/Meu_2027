/* Meu 2027: parede de conquistas (marcos automáticos e os que a pessoa escreve) e a carta para dezembro. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, texto: T, habitos: H, metas, modelo } = M27;
  const { objeto, texto, um, data, id, comId } = modelo.limpos;

  modelo.fatia('conquistas', {
    inicial: () => [],
    limpar: (b, { hoje }) => comId(b, (x) => (texto(x.titulo).trim() ? { id: id(x.id), titulo: texto(x.titulo, 120).trim(), detalhe: texto(x.detalhe, 300), area: um(x.area, Object.keys(M27.areas), ''), data: data(x.data, hoje), oculta: x.oculta === true } : null), 2000),
    juntar: modelo.juntarPorId
  });
  modelo.fatia('carta', {
    inicial: () => ({ texto: '', em: '' }),
    limpar: (b) => ({ texto: texto(objeto(b).texto, 20000), em: data(objeto(b).em) }),
    juntar: (a, n) => (a.texto ? a : n)
  });

  /** Outros módulos acrescentam marcos aqui: cada função recebe o estado e devolve [{ id com ':', titulo, detalhe, area }]. */
  const fontes = [];
  /** Marcos que valem agora: [{ id fixo, titulo, detalhe, area }]. */
  function alcancados(e, hoje) {
    const lista = [];
    const por = (m, marco, titulo) => lista.push({ id: `${m.id}:${marco}`, titulo, detalhe: m.nome, area: m.area });
    for (const m of e.metas) {
      if (m.tipo === 'habito') {
        const s = H.sequencia(m, hoje);
        if (s.total) por(m, 'primeira', 'Primeira vez');
        for (const n of [10, 25, 50, 100, 200]) if (s.total >= n) por(m, `vezes-${n}`, `${n} vezes`);
        for (const n of [4, 12, 26, 52]) if (s.melhor >= n) por(m, `semanas-${n}`, `${n} semanas de sequência`);
      } else if (m.tipo !== 'limite') {
        const p = metas.progresso(m, hoje);
        for (const n of [25, 50, 75]) if (p.fracao >= n / 100 && (m.tipo === 'projeto' || m.atual !== m.inicial)) por(m, `parte-${n}`, `${n}% do caminho`);
        if (p.concluida) por(m, 'completa', 'Meta alcançada');
      }
    }
    for (const r of e.rotas) if (r.situacao === 'cumprida') { const m = metas.achar(e, r.meta); if (m) lista.push({ id: `volta:${r.id}`, titulo: 'Voltou depois de um furo', detalhe: m.nome, area: m.area }); }
    return [...lista, ...fontes.flatMap((f) => f(e))];
  }
  /** Põe na parede o que é novo e devolve a lista. O que foi ganho em outro dia fica, mesmo que o número caia; o de hoje sai se a marca foi desfeita. */
  function conferir(e, hoje) {
    const agora = alcancados(e, hoje);
    const valem = new Set(agora.map((x) => x.id));
    e.conquistas = e.conquistas.filter((c) => !c.id.includes(':') || c.data !== hoje || valem.has(c.id) || !metas.achar(e, c.id.split(':')[0]));
    const tem = new Set(e.conquistas.map((c) => c.id));
    const novas = agora.filter((x) => !tem.has(x.id)).map((x) => ({ ...x, data: hoje, oculta: false }));
    e.conquistas.push(...novas);
    return novas;
  }
  const visiveis = (e) => e.conquistas.filter((c) => !c.oculta).sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  function criar(e, { titulo, area, quando }, hoje) {
    const t = String(titulo || '').trim();
    if (!t) return false;
    const c = { id: modelo.novoId(), titulo: t.slice(0, 120), detalhe: '', area: M27.areas[area] ? area : '', data: D.valida(quando) && quando <= hoje ? quando : hoje, oculta: false };
    e.conquistas.push(c);
    return c;
  }
  /** As automáticas ficam ocultas em vez de apagadas, para não voltarem sozinhas. */
  function tirar(e, cid) {
    const c = e.conquistas.find((x) => x.id === cid);
    if (!c) return false;
    if (cid.includes(':')) c.oculta = true; else e.conquistas = e.conquistas.filter((x) => x !== c);
    return true;
  }
  M27.conquistas = { fontes, conferir, visiveis, criar, tirar, resumo: (n) => T.plural(n, 'conquista', 'conquistas') };
})();

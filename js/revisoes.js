/* Meu 2027: revisão da semana (5 minutos, três passos) e revisão do mês por área. A chave é a segunda-feira ou o mês. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, texto: T, habitos: H, metas, ritmo, modelo } = M27;
  const { objeto, vetor, texto, num, data, comId } = modelo.limpos;
  const MOTIVOS = { cansaco: 'Cansaço', tempo: 'Falta de tempo', imprevisto: 'Imprevisto', esqueci: 'Esqueci', vontade: 'Faltou vontade', grande: 'Meta grande demais' };
  const NOTAS = { 1: 'Parada', 2: 'Devagar', 3: 'Andando', 4: 'Bem', 5: 'Ótima' };
  const mesValido = (x) => typeof x === 'string' && D.valida(`${x}-01`);

  modelo.fatia('revisoes', {
    inicial: () => [],
    limpar: (b) => comId(b, (x) => {
      const semanal = x.tipo === 'semana';
      if (semanal ? !(D.valida(x.chave) && D.segunda(x.chave) === x.chave) : !(x.tipo === 'mes' && mesValido(x.chave))) return null;
      const r = { id: `${x.tipo}:${x.chave}`, tipo: x.tipo, chave: x.chave, feitaEm: data(x.feitaEm) };
      if (semanal) return { ...r, passo: Math.round(num(x.passo, 0, 0, 9)), avancei: texto(x.avancei, 2000), furou: texto(x.furou, 2000), foco: texto(x.foco, 2000), motivos: Object.fromEntries(Object.entries(objeto(x.motivos)).filter(([k, v]) => /^[\w:.-]{1,80}$/.test(k) && MOTIVOS[v]).slice(0, 300)) };
      const areas = objeto(x.areas);
      return { ...r, areas: Object.fromEntries(Object.keys(M27.areas).map((a) => [a, { nota: Math.round(num(objeto(areas[a]).nota, 0, 0, 5)), texto: texto(objeto(areas[a]).texto, 1000) }])) };
    }, 1000),
    juntar: modelo.juntarPorId
  });

  /** De sexta a domingo, a revisão é da semana que termina; de segunda a quinta, da que passou. */
  const semanaDaVez = (hoje) => { const seg = D.segunda(hoje); return D.dif(seg, hoje) >= 4 ? seg : D.somar(seg, -7); };
  /** Nos últimos 5 dias do mês, a revisão é dele; antes disso, do mês que passou. */
  const mesDaVez = (hoje) => (D.dif(hoje, D.fimDoMes(D.mes(hoje))) < 5 ? D.mes(hoje) : D.mes(D.somar(`${D.mes(hoje)}-01`, -1)));

  const achar = (e, tipo, chave) => e.revisoes.find((r) => r.id === `${tipo}:${chave}`) || null;
  /** Abre a revisão (ou o rascunho dela). */
  function abrir(e, tipo, chave) {
    const ja = achar(e, tipo, chave);
    if (ja) return ja;
    const limpa = modelo.fatias.get('revisoes').limpar([{ tipo, chave }])[0];
    if (!limpa) return null;
    e.revisoes.push(limpa);
    return limpa;
  }
  const feitas = (e, tipo) => e.revisoes.filter((r) => r.tipo === tipo && r.feitaEm).sort((a, b) => (a.chave < b.chave ? 1 : -1));

  /** O que aconteceu entre duas datas, tirado dos registros: { avancos: [frase], furos: [{ id, nome, texto }] }. */
  function aconteceu(e, de, ate, { area = '', hoje = '' } = {}) {
    const avancos = []; const furos = [];
    for (const m of e.metas) {
      if ((area && m.area !== area) || m.criadaEm > ate || (m.arquivadaEm && m.arquivadaEm < de)) continue;
      if (m.tipo === 'habito') {
        const semanas = [];
        for (let s = D.segunda(de); s <= ate; s = D.somar(s, 7)) if (D.somar(s, 6) <= ate) semanas.push(H.semana(m, s));
        const vezes = Object.keys(m.marcas).filter((d) => d >= de && d <= ate).length;
        if (vezes) avancos.push(`${m.nome}: ${T.plural(vezes, 'vez', 'vezes')}`);
        const aindaCabe = (s) => s.seg === D.segunda(hoje || ate) && hoje && H.situacao(m, hoje).estado !== 'furou'; // a semana de hoje só furou se já não couber
        const curtas = semanas.filter((s) => (s.estado === 'parcial' || s.estado === 'vazia') && !aindaCabe(s));
        if (curtas.length) furos.push({ id: m.id, nome: m.nome, texto: semanas.length === 1 ? `${curtas[0].feitas} de ${curtas[0].alvo}` : `${T.plural(curtas.length, 'semana', 'semanas')} abaixo do combinado` });
      } else if (m.tipo === 'resultado') {
        const antes = ritmo.valorEm(m, D.somar(de, -1)); const depois = ritmo.valorEm(m, ate);
        if ((depois - antes) * ritmo.sentido(m) > 0) avancos.push(`${m.nome}: de ${T.valor(antes, m.unidade)} para ${T.valor(depois, m.unidade)}`);
      } else if (m.tipo === 'projeto') {
        const n = m.etapas.filter((x) => x.feitaEm >= de && x.feitaEm <= ate && x.feitaEm);
        if (n.length) avancos.push(`${m.nome}: ${T.lista(n.map((x) => x.nome))}`);
      } else if (ate >= metas.usoDoLimite(m, ate).ate && !(hoje && hoje < ate)) { // só julga um período que já terminou
        const u = metas.usoDoLimite(m, ate);
        if (u.passou) furos.push({ id: m.id, nome: m.nome, texto: `${T.valor(u.usado, m.unidade)}, com limite de ${T.valor(m.maximo, m.unidade)}` });
        else avancos.push(`${m.nome}: dentro do limite`);
      }
    }
    return { avancos, furos };
  }
  const daSemana = (e, seg, hoje) => aconteceu(e, seg, D.somar(seg, 6), { hoje });
  const doMes = (e, mes, area, hoje) => aconteceu(e, `${mes}-01`, D.fimDoMes(mes), { area, hoje });

  /** Revisões que estão na vez e ainda não foram feitas: [{ tipo, chave }]. Só depois de existir algo para revisar. */
  function pendentes(e, hoje) {
    const desde = e.metas.reduce((x, m) => (m.criadaEm < x ? m.criadaEm : x), '9999-12-31');
    const lista = [];
    const seg = semanaDaVez(hoje); const mes = mesDaVez(hoje);
    if (desde <= D.somar(seg, 6) && !(achar(e, 'semana', seg) || {}).feitaEm) lista.push({ tipo: 'semana', chave: seg });
    if (desde <= D.fimDoMes(mes) && !(achar(e, 'mes', mes) || {}).feitaEm) lista.push({ tipo: 'mes', chave: mes });
    return lista;
  }
  M27.revisoes = { MOTIVOS, NOTAS, semanaDaVez, mesDaVez, achar, abrir, feitas, daSemana, doMes, pendentes };
})();

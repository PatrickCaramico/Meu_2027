/* Meu 2027: Começa Aí! A roleta escolhe o que já existe no app, um micro-passo de 2 minutos abre a porta e um timer curto roda com permissão de parar.
   Nada é cadastrado duas vezes: cada tarefa aponta para a prioridade, a meta ou o hábito de onde veio. O XP só soma. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, habitos: H, metas, prioridades: Q, recuperacao: V, tempo: P, conquistas, modelo } = M27;
  const { objeto, vetor, texto, num, um, data, id, comId } = modelo.limpos;
  const MIN = 60000;
  const TEMPOS = [5, 15, 30];
  const PEDE = { 5: 'até 5min', 15: 'até 15min', 30: 'até 30min', 60: 'mais de 30min' };
  const ENERGIAS = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
  const TIMERS = [5, 10, 25];
  const BLOCO = 5;
  const PARADA = 7; // dias: passando disso, destravar vale mais
  const XP = { micro: 10, timer: 15, parada: 20 };
  const NIVEIS = [[0, 'Chave na ignição'], [50, 'Primeira marcha'], [120, 'Pegou no tranco'], [220, 'Embalou'], [350, 'Vento no rosto'], [550, 'Pista livre'], [800, 'Turbo ligado'], [1100, 'Piloto da própria rota'], [1500, 'Velocidade de cruzeiro'], [2000, 'Lenda do primeiro passo']];
  const MODELOS = [
    ['Mandar a mensagem pedindo o que falta', /\b(ligar|mandar|responder|mensagem|e-?mail|marcar|agendar|pedir|perguntar|convidar|contratar|cancelar)\b/i],
    ['Escrever a primeira linha', /escrev|roteiro|texto|relat[oó]rio|artigo|\bcarta\b|curr[ií]culo|proposta|apresenta[cç]/i],
    ['Separar o material', /arrum|organiz|limp|trein|exerc[ií]cio|academia|cozinh|document|consert|compr|pint|grav|v[ií]deo/i],
    ['Abrir e deixar pronto', /./]
  ];
  const DESFECHOS = ['concluiu', 'minimo', 'avancou', 'parou'];
  const TIPOS = ['prioridade', 'passo', 'etapa', 'habito', 'avulsa'];
  const MAX = 20000;

  /* ---------- Formato ---------- */
  const instante = (x) => (typeof x === 'number' && x > 1e12 && x < 5e12 ? Math.round(x) : 0);
  const soma = (trechos) => trechos.reduce((s, [de, ate]) => s + ate - de, 0);
  const limparTarefa = (x) => ({ tipo: um(x.tipo, TIPOS, 'avulsa'), ref: id(x.ref), meta: texto(x.meta, 80), nome: texto(x.nome, 160).trim() });
  function limparRodada(b, hoje) {
    const x = objeto(b); const t = limparTarefa(x); const inicio = instante(x.inicio);
    if (!t.nome || !inicio) return null;
    let fim = 0;
    const trechos = vetor(x.trechos, 500).filter((p) => Array.isArray(p) && instante(p[0]) && instante(p[1]) > instante(p[0]) && instante(p[0]) >= fim && (fim = instante(p[1]))).map(([de, ate]) => [instante(de), instante(ate)]);
    return { id: id(x.id), ...t, micro: texto(x.micro, 160).trim(), microFeito: x.microFeito === true, minima: x.minima === true, dificil: x.dificil === true, parada: Math.round(num(x.parada, 0, 0, 99999)), dia: data(x.dia, hoje), inicio, minutos: um(x.minutos, TIMERS, 10), extra: Math.round(num(x.extra, 0, 0, 1440)), trechos, desde: instante(x.desde) };
  }
  function limparSessao(x, hoje) {
    const t = limparTarefa(x);
    if (!t.nome) return null;
    return { id: id(x.id), ...t, data: data(x.data, hoje), micro: texto(x.micro, 160).trim(), microFeito: x.microFeito === true, desfecho: um(x.desfecho, DESFECHOS, 'parou'), dificil: x.dificil === true, ms: Math.round(num(x.ms, 0, 0, 1e9)), timer: x.timer === true, parada: Math.round(num(x.parada, 0, 0, 99999)), xp: Math.round(num(x.xp, 0, 0, 1000)) };
  }
  modelo.fatia('comeca', {
    inicial: () => ({ opcoes: { som: true, animacao: true }, filtros: { tempo: 15, energia: 'media', area: '' }, avulsas: [], perfis: {}, rodada: null, sessoes: [], xpAntes: 0 }),
    limpar(bruto, { hoje, estado }) {
      const b = objeto(bruto); const o = objeto(b.opcoes); const f = objeto(b.filtros);
      const avulsas = comId(b.avulsas, (x) => (texto(x.nome).trim() ? { id: id(x.id), nome: texto(x.nome, 160).trim(), criadaEm: data(x.criadaEm, hoje) } : null), 200);
      const todas = comId(Array.isArray(b.sessoes) ? b.sessoes.slice(0, 2 * MAX) : [], (x) => limparSessao(x, hoje), 2 * MAX).sort((x, y) => (x.data < y.data ? -1 : x.data > y.data ? 1 : 0));
      const sobra = todas.slice(0, Math.max(0, todas.length - MAX)); // o que sai da lista deixa o XP guardado
      const rodada = limparRodada(b.rodada, hoje);
      const refs = new Set([...estado.metas.flatMap((m) => [m.id, ...(m.etapas || []).map((x) => x.id)]), ...estado.prioridades.map((p) => p.id), ...avulsas.map((a) => a.id)]);
      return {
        opcoes: { som: o.som !== false, animacao: o.animacao !== false },
        filtros: { tempo: um(f.tempo, TEMPOS, 15), energia: um(f.energia, Object.keys(ENERGIAS), 'media'), area: um(f.area, Object.keys(M27.areas), '') },
        avulsas, perfis: Object.fromEntries(Object.entries(objeto(b.perfis)).filter(([k, v]) => refs.has(k.split(':')[1]) && PEDE[objeto(v).minutos] && ENERGIAS[objeto(v).energia]).map(([k, v]) => [k, { minutos: v.minutos, energia: v.energia }])),
        rodada: rodada && !todas.some((s) => s.id === rodada.id) ? rodada : null, sessoes: todas.slice(sobra.length), xpAntes: Math.round(num(b.xpAntes, 0, 0, 1e9)) + sobra.reduce((s, x) => s + x.xp, 0)
      };
    },
    juntar: (a, n) => ({ ...a, avulsas: modelo.juntarPorId(a.avulsas, n.avulsas), perfis: { ...n.perfis, ...a.perfis }, rodada: a.rodada || n.rodada, sessoes: modelo.juntarPorId(a.sessoes, n.sessoes), xpAntes: Math.max(a.xpAntes, n.xpAntes) })
  });

  /* ---------- De onde vêm as tarefas ---------- */
  const chaveDe = (t) => `${t.tipo}:${t.ref}`;
  /** Quanto pede: o que a pessoa disse, ou uma estimativa marcada como tal. Avulsa foi digitada para agora, então cabe sempre. */
  function perfilDe(e, t) {
    const dito = e.comeca.perfis[chaveDe(t)];
    if (dito) return { ...dito, estimado: false };
    const m = t.meta && metas.achar(e, t.meta);
    if (t.tipo === 'avulsa') return { minutos: 5, energia: 'baixa', estimado: true };
    if (t.tipo === 'passo') return { minutos: 15, energia: 'baixa', estimado: true };
    if (t.tipo === 'prioridade') return { minutos: 15, energia: 'media', estimado: true };
    if (t.tipo === 'etapa') return { minutos: 30, energia: 'media', estimado: true };
    const dura = e.tempo.duracoes[m.id] || 30;
    return { minutos: [5, 15, 30].find((n) => dura <= n) || 60, energia: m.area === 'corpo' ? 'alta' : 'media', estimado: true };
  }
  /** Último sinal de vida, para saber há quantos dias está parada. */
  function paradaHa(e, t, hoje) {
    const m = t.meta && metas.achar(e, t.meta); const datas = e.comeca.sessoes.filter((s) => chaveDe(s) === chaveDe(t) || (t.tipo === 'passo' && s.meta === t.meta)).map((s) => s.data);
    if (t.tipo === 'avulsa') return 0;
    if (t.tipo === 'prioridade') { const p = Q.achar(e, t.ref); if (p) datas.push(p.criadaEm); } else if (m) {
      datas.push(m.criadaEm, ...m.pausas.map((p) => p.ate));
      if (m.tipo === 'habito') datas.push(...Object.keys(m.marcas));
      if (m.tipo === 'projeto') datas.push(...m.etapas.map((x) => x.feitaEm));
      if (m.tipo === 'resultado') datas.push(...m.historico.map((h) => h.data));
      if (m.tipo === 'limite') datas.push(...m.usos.map((u) => u.data));
    }
    const ultima = datas.filter(Boolean).sort().pop();
    return ultima ? Math.max(0, D.dif(ultima, hoje)) : 0;
  }
  /** Tudo o que pode ser começado agora, sem repetir: { tipo, ref, meta, nome, area, chave, minutos, energia, estimado, parada }. */
  function tarefas(e, hoje) {
    const lista = []; const vistas = new Set();
    const entra = (tipo, ref, nome, m) => {
      const t = { tipo, ref, meta: m ? m.id : '', nome };
      if (vistas.has(chaveDe(t))) return;
      vistas.add(chaveDe(t));
      lista.push({ ...t, area: m ? m.area : '', chave: chaveDe(t), ...perfilDe(e, t), parada: paradaHa(e, t, hoje) });
    };
    const daMatriz = (p) => entra('prioridade', p.id, p.nome, p.meta && metas.achar(e, p.meta));
    Q.em(e, 'fazer', hoje).forEach(daMatriz);
    for (const m of metas.ativas(e)) {
      if (m.tipo === 'habito') { const s = H.situacao(m, hoje); if (!s.feitoHoje && !['pausada', 'cumprida'].includes(s.estado)) entra('habito', m.id, m.nome, m); continue; }
      if (metas.progresso(m, hoje).concluida) continue;
      const passo = m.passo.trim();
      if (passo) { // se o passo já foi para a matriz, quem vale é a prioridade
        const iguais = e.prioridades.filter((p) => p.meta === m.id && p.nome === passo); const aberta = iguais.find((p) => p.situacao === 'aberta');
        if (!iguais.length) entra('passo', m.id, passo, m); else if (aberta && aberta.lugar !== 'soltar') daMatriz(aberta);
        continue;
      }
      const etapa = m.tipo === 'projeto' && m.etapas.find((x) => !x.feitaEm);
      if (etapa) entra('etapa', etapa.id, etapa.nome, m);
    }
    e.comeca.avulsas.forEach((a) => entra('avulsa', a.id, a.nome, null));
    return lista;
  }
  const NIVEL = Object.keys(ENERGIAS);
  /** Por que não cabe agora, ou ''. */
  function motivo(t, f) {
    if (t.minutos > f.tempo) return `pede ${PEDE[t.minutos]}`;
    if (NIVEL.indexOf(t.energia) > NIVEL.indexOf(f.energia)) return `pede energia ${ENERGIAS[t.energia].toLowerCase()}`;
    if (f.area && t.area !== f.area && t.tipo !== 'avulsa') return t.area ? `é de ${M27.areas[t.area].nome}` : 'não tem área';
    return '';
  }
  /** { cabem, fora: [{ …tarefa, motivo }] }. */
  function separar(e, hoje, f = e.comeca.filtros) {
    const todas = tarefas(e, hoje).map((t) => ({ ...t, motivo: motivo(t, f) }));
    return { cabem: todas.filter((t) => !t.motivo), fora: todas.filter((t) => t.motivo) };
  }

  /* ---------- Micro-passo e versão mínima ---------- */
  const semPonto = (t) => t.trim().replace(/[.;]+$/, '');
  /** Os quatro modelos, com o que mais combina na frente. */
  const modelos = (nome) => { const k = MODELOS.findIndex(([, r]) => r.test(nome)); return [MODELOS[k], ...MODELOS.filter((_, n) => n !== k)].map(([t]) => t); };
  /** O começo do próximo passo já escrito; sem ele, o modelo mais parecido. A pessoa edita antes de começar. */
  function sugerirMicro(e, t) {
    const m = t.meta && metas.achar(e, t.meta); const passo = m ? semPonto(m.passo) : '';
    if (t.tipo === 'habito' && passo) return passo;
    if (t.tipo === 'passo' || (passo && passo === semPonto(t.nome))) return `Só os 2 primeiros minutos: ${passo}`.slice(0, 160);
    return modelos(t.nome)[0];
  }
  /** A menor versão que ainda conta. Num hábito, é a que a pessoa escreveu, se couber no tempo. */
  function versaoMinima(e, t, minutos = 30) {
    const m = t.tipo === 'habito' && metas.achar(e, t.ref);
    if (!m) return modelos(t.nome)[0];
    const texto = V.minimoDe(m); const pede = texto.match(/(\d+)\s*min/i);
    return pede && +pede[1] > minutos ? `${m.nome}, por ${minutos} minutos` : texto;
  }
  /** Quando nada cabe: até três tarefas na versão mínima, primeiro as da área escolhida. */
  function minimas(e, hoje, f = e.comeca.filtros) {
    const { fora } = separar(e, hoje, f); const naArea = fora.filter((t) => t.area === f.area);
    return (naArea.length ? naArea : fora).slice(0, 3).map((t) => ({ tarefa: t, texto: versaoMinima(e, t, f.tempo) }));
  }
  /** Para trocar no meio: as que pedem menos, sem a atual. */
  const menores = (e, t, hoje) => tarefas(e, hoje).filter((x) => x.chave !== chaveDe(t)).sort((a, b) => a.minutos - b.minutos || NIVEL.indexOf(a.energia) - NIVEL.indexOf(b.energia)).slice(0, 3);

  /* ---------- Roleta: a mesma conta do Vem Girar! ---------- */
  const VOLTA = 2 * Math.PI;
  const mod = (x, n) => ((x % n) + n) % n;
  const sortear = (n, rnd = Math.random) => Math.min(n - 1, Math.floor(rnd() * n));
  /** Lê qual das `n` fatias iguais está sob o ponteiro nessa rotação. */
  const noPonteiro = (n, rot) => Math.min(n - 1, Math.floor(mod(-rot, VOLTA) / (VOLTA / n)));
  /** Rotação que para no miolo da fatia `k`, nunca na borda. */
  const rotacaoAte = (n, k, atual, voltas, rnd = Math.random) => atual + mod(-((k + 0.1 + 0.8 * rnd()) * (VOLTA / n)) - atual, VOLTA) + voltas * VOLTA;
  /** Arranque curto e desaceleração longa, de 0 a 1. */
  function curva(t) {
    const A = 0.09; const F = 2.6; const v = 1 / (A / 2 + (1 - A) / (F + 1));
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t < A ? (v * t * t) / (2 * A) : (v * A) / 2 + ((v * (1 - A)) / (F + 1)) * (1 - (1 - (t - A) / (1 - A)) ** (F + 1));
  }

  /* ---------- Avulsas ---------- */
  function anotar(e, nome, hoje) {
    const n = String(nome || '').trim().slice(0, 160);
    if (!n) return false;
    const a = { id: modelo.novoId(), nome: n, criadaEm: hoje };
    e.comeca.avulsas.push(a);
    return a;
  }
  function tirar(e, aid) { const n = e.comeca.avulsas.length; e.comeca.avulsas = e.comeca.avulsas.filter((a) => a.id !== aid); delete e.comeca.perfis[`avulsa:${aid}`]; return e.comeca.avulsas.length < n; }
  /** A avulsa muda de casa: vira prioridade em "Fazer agora" e deixa de ser avulsa. */
  function guardar(e, aid, hoje) {
    const a = e.comeca.avulsas.find((x) => x.id === aid);
    const p = a && Q.criar(e, { nome: a.nome, lugar: 'fazer' }, hoje);
    if (!p) return false;
    const perfil = e.comeca.perfis[`avulsa:${aid}`]; const r = e.comeca.rodada;
    if (perfil) e.comeca.perfis[`prioridade:${p.id}`] = perfil;
    if (r && r.tipo === 'avulsa' && r.ref === aid) Object.assign(r, { tipo: 'prioridade', ref: p.id });
    tirar(e, aid);
    return p;
  }
  function definirPerfil(e, chave, { minutos, energia }) {
    if (!PEDE[minutos] || !ENERGIAS[energia]) return false;
    e.comeca.perfis[chave] = { minutos: Number(minutos), energia };
    return true;
  }

  /* ---------- Timer: trechos com hora de verdade, para continuar certo depois de fechar o app ---------- */
  const total = (r) => (r.minutos + r.extra) * MIN;
  /** O instante em que o timer acaba, se estiver rodando. */
  const terminaEm = (r) => (r.desde ? r.desde + total(r) - soma(r.trechos) : 0);
  const usado = (r, agora) => Math.min(total(r), soma(r.trechos) + (r.desde ? Math.max(0, agora - r.desde) : 0));
  const acabou = (r, agora) => usado(r, agora) >= total(r);
  const fechar = (r, agora) => { if (!r.desde) return; const ate = Math.min(agora, terminaEm(r)); if (ate > r.desde) r.trechos.push([r.desde, ate]); r.desde = 0; };

  function iniciar(e, t, { micro, minutos, minima = false }, agora, hoje) {
    const passo = String(micro || '').trim().slice(0, 160);
    if (e.comeca.rodada || !passo || !TIMERS.includes(minutos)) return false;
    e.comeca.rodada = { id: modelo.novoId(), tipo: t.tipo, ref: t.ref, meta: t.meta, nome: t.nome, micro: passo, microFeito: false, minima, dificil: false, parada: paradaHa(e, t, hoje), dia: hoje, inicio: agora, minutos, extra: 0, trechos: [], desde: agora };
    return e.comeca.rodada;
  }
  function pausar(e, agora) { const r = e.comeca.rodada; if (!r || !r.desde) return false; fechar(r, agora); return true; }
  function continuar(e, agora) { const r = e.comeca.rodada; if (!r || r.desde || acabou(r, agora)) return false; r.desde = agora; return true; }
  /** Mais um bloco. Se já tinha acabado, recomeça de agora: o intervalo não conta como tempo de timer. */
  function estender(e, agora) {
    const r = e.comeca.rodada;
    if (!r || r.extra + BLOCO > 1440) return false;
    const fim = acabou(r, agora);
    if (fim) fechar(r, agora);
    r.extra += BLOCO;
    if (fim) r.desde = agora;
    return true;
  }
  function marcarMicro(e, sim) { const r = e.comeca.rodada; if (!r) return false; r.microFeito = sim; return true; }
  /** "Tá difícil": a mesma tarefa, menor. */
  function encolher(e) {
    const r = e.comeca.rodada;
    if (!r) return false;
    Object.assign(r, { micro: versaoMinima(e, r, 5), microFeito: false, minima: true, dificil: true });
    return true;
  }
  function descartar(e) { if (!e.comeca.rodada) return false; e.comeca.rodada = null; return true; }

  /** O passo da meta que esta tarefa representa, ou null. */
  function metaDoPasso(e, t) {
    const m = t.meta && metas.achar(e, t.meta);
    return m && m.tipo !== 'habito' && (t.tipo === 'passo' || (t.tipo === 'prioridade' && m.passo.trim() === t.nome)) ? m : null;
  }
  /** Leva o desfecho para a origem. Marcar o que já estava marcado não repete nada. */
  function refletir(e, r, desfecho, { proximo, etapa }, hoje) {
    const m = r.meta && metas.achar(e, r.meta); const passoDe = metaDoPasso(e, r);
    if (r.tipo === 'habito' && m && ['concluiu', 'minimo'].includes(desfecho)) {
      if (m.marcas[r.dia] !== 'feito') metas.marcar(e, m.id, r.dia, desfecho === 'minimo' ? 'minimo' : 'feito', hoje);
      return;
    }
    const feita = (eid) => { const x = m && m.etapas && m.etapas.find((k) => k.id === eid); if (x && !x.feitaEm) metas.alternarEtapa(e, m.id, eid, hoje); };
    if (desfecho === 'concluiu') {
      if (r.tipo === 'prioridade') Q.fechar(e, r.ref, 'feita', hoje);
      if (r.tipo === 'avulsa') tirar(e, r.ref);
      if (r.tipo === 'etapa') feita(r.ref);
      if (passoDe) { passoDe.passo = ''; delete e.comeca.perfis[`passo:${passoDe.id}`]; }
    }
    if (etapa) feita(etapa);
    if (passoDe && proximo !== undefined) { const p = String(proximo).trim().slice(0, 160); if (p && p !== r.nome) passoDe.passo = p; }
  }
  const destravou = (s) => s.microFeito || s.desfecho !== 'parou';
  /** A conta do XP, parcela por parcela. */
  const conta = (s) => [s.microFeito && ['micro-passo', XP.micro], s.timer && ['timer completo', XP.timer], s.parada > PARADA && destravou(s) && [`parada há ${s.parada} dias`, XP.parada]].filter(Boolean);
  /** Fecha a rodada: guarda a sessão, leva o resultado para a origem e, só se a pessoa escolheu uma categoria, registra o tempo. */
  function encerrar(e, { microFeito, desfecho, proximo, etapa = '', categoria = '' }, agora, hoje) {
    const r = e.comeca.rodada;
    if (!r || !DESFECHOS.includes(desfecho)) return false;
    fechar(r, agora);
    const ms = soma(r.trechos);
    const s = { id: r.id, tipo: r.tipo, ref: r.ref, meta: r.meta, nome: r.nome, data: r.dia, micro: r.micro, microFeito: microFeito === undefined ? r.microFeito : !!microFeito, desfecho, dificil: r.dificil, ms, timer: ms >= r.minutos * MIN, parada: r.parada, xp: 0 };
    s.xp = conta(s).reduce((x, [, n]) => x + n, 0);
    refletir(e, r, desfecho, { proximo, etapa }, hoje);
    if (categoria) r.trechos.forEach(([de, ate]) => P.registrar(e, { cat: categoria, de, ate }, agora));
    e.comeca.sessoes.push(s);
    e.comeca.rodada = null;
    return s;
  }

  /* ---------- XP, níveis e resumo ---------- */
  const xp = (e) => e.comeca.xpAntes + e.comeca.sessoes.reduce((s, x) => s + x.xp, 0);
  /** { n, nome, xp, falta, proximo, fracao }. No último nível, falta é 0 e o XP continua somando. */
  function nivel(pontos) {
    const k = NIVEIS.findLastIndex(([x]) => pontos >= x); const prox = NIVEIS[k + 1];
    return { n: k + 1, nome: NIVEIS[k][1], xp: pontos, falta: prox ? prox[0] - pontos : 0, proximo: prox ? prox[1] : '', fracao: prox ? (pontos - NIVEIS[k][0]) / (prox[0] - NIVEIS[k][0]) : 1 };
  }
  const PESO = { concluiu: 3, minimo: 2, avancou: 1, parou: 0 };
  /** Tarefas destravadas (cada uma conta uma vez), tempo de timer, XP e a maior vitória do período. */
  function resumo(e, de, ate) {
    const lista = e.comeca.sessoes.filter((s) => s.data >= de && s.data <= ate); const boas = lista.filter(destravou);
    const valor = (s) => PESO[s.desfecho] * 1e6 + Math.min(s.parada, 999) * 1e3 + Math.min(s.ms / MIN, 999);
    return { sessoes: lista.length, destravadas: new Set(boas.map((s) => (s.tipo === 'habito' ? `${chaveDe(s)}@${s.data}` : `${chaveDe(s)}|${s.nome}`))).size, ms: lista.reduce((x, s) => x + s.ms, 0), xp: lista.reduce((x, s) => x + s.xp, 0), vitoria: boas.reduce((m, s) => (!m || valor(s) > valor(m) ? s : m), null) };
  }
  const FEITO = { concluiu: 'concluída', minimo: 'versão mínima feita', avancou: 'andou', parou: 'saiu do lugar' };
  const fraseDaVitoria = (s) => `${semPonto(s.nome)}: ${s.parada > PARADA ? `estava parada há ${s.parada} dias e ` : ''}${s.tipo === 'habito' && s.desfecho === 'concluiu' ? 'feito completo' : FEITO[s.desfecho]}`;

  /** Marcos na parede que já existe. */
  conquistas.fontes.push((e) => {
    const boas = e.comeca.sessoes.filter(destravou); const n = nivel(xp(e)).n;
    const x = (marco, titulo, detalhe) => ({ id: `comeca:${marco}`, titulo, detalhe, area: '' });
    return [
      boas.length && x('primeira', 'Deu a partida', 'Primeira tarefa destravada'), ...[10, 50, 100].map((k) => boas.length >= k && x(`vezes-${k}`, `${k} partidas`, 'Tarefas destravadas no Começa Aí!')),
      boas.some((s) => s.parada > PARADA) && x('poeira', 'Tirou a poeira', `Destravou algo parado há mais de ${PARADA} dias`), ...[4, 7, 10].map((k) => n >= k && x(`nivel-${k}`, `Nível ${k}`, NIVEIS[k - 1][1]))
    ].filter(Boolean);
  });

  M27.comeca = {
    MIN, TEMPOS, PEDE, ENERGIAS, TIMERS, BLOCO, PARADA, XP, NIVEIS, VOLTA, semPonto, chaveDe, tarefas, motivo, separar, modelos, sugerirMicro, versaoMinima, minimas, menores, sortear, noPonteiro, rotacaoAte, curva,
    anotar, tirar, guardar, definirPerfil, total, terminaEm, usado, acabou, iniciar, pausar, continuar, estender, marcarMicro, encolher, descartar, metaDoPasso, encerrar, destravou, conta, xp, nivel, resumo, fraseDaVitoria
  };
})();

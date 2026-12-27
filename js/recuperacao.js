/* Meu 2027: modo recuperação, o coração do app. Quando algo fura, em vez de zerar ou cobrar em dobro, ele monta uma rota de volta:
   um compromisso entre 24 e 48 horas, uma versão mínima do hábito e a meta da semana ajustada ao que ainda cabe. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, habitos: H, metas, modelo } = M27;
  const { vetor, texto, num, um, data, id, comId } = modelo.limpos;
  const REGRA = 'Nunca perder duas vezes seguidas.';
  /** Hora sugerida e a última hora em que ainda vale chamar de manhã, tarde ou noite. */
  const PERIODOS = [['manha', 'de manhã', 480, 630], ['tarde', 'à tarde', 840, 990], ['noite', 'à noite', 1140, 1260]];

  modelo.fatia('rotas', {
    inicial: () => [],
    limpar: (b, { hoje, estado }) => comId(b, (x) => (metas.achar(estado, x.meta) && D.valida(x.data) && texto(x.fazer).trim() ? {
      id: id(x.id), meta: x.meta, origem: texto(x.origem, 20), criadaEm: data(x.criadaEm, hoje), data: x.data, hora: Math.round(num(x.hora, 1140, 0, 1439)), fazer: texto(x.fazer, 160).trim(),
      passos: vetor(x.passos, 6).filter((p) => typeof p === 'string').map((p) => p.slice(0, 240)), motivo: texto(x.motivo, 60), remarcada: Math.round(num(x.remarcada, 0, 0, 99)),
      situacao: um(x.situacao, ['aberta', 'cumprida', 'trocada'], 'aberta'), fechadaEm: data(x.fechadaEm)
    } : null), 500),
    juntar: modelo.juntarPorId
  });

  /** Os horários possíveis para voltar, sempre entre 24 e 48 horas a partir de agora: tempo de respirar, sem deixar esfriar. */
  function horarios(hoje, agora) {
    const lista = [];
    for (const dia of [1, 2]) for (const [periodo, nome, comum, ultima] of PERIODOS) {
      const cedo = Math.ceil((agora + 1440) / 30) * 30 - dia * 1440; // 24 horas, arredondadas para a meia hora
      const hora = Math.max(comum, cedo);
      if (hora > ultima || dia * 1440 + hora > agora + 2880) continue;
      const quando = D.somar(hoje, dia);
      lista.push({ valor: `${quando}@${hora}`, data: quando, hora, periodo, rotulo: `${dia === 1 ? 'Amanhã' : D.DIAS[D.diaSemana(quando)].replace(/^./, (c) => c.toUpperCase())} ${nome}, ${D.hora(hora)}` });
    }
    return lista;
  }

  /* ---------- Versão mínima ---------- */
  const MINIMOS = [
    [/caminh|corr(er|ida)|pedal|biciclet/i, 'Caminhada leve de 10 minutos'],
    [/trein|academia|muscula|exerc[ií]cio|gin[aá]stica|nata[cç]/i, 'Treino de 20 minutos'],
    [/\bler\b|leitura|livro/i, 'Ler 2 páginas'],
    [/estud|curso|aula|ingl[eê]s|idioma/i, 'Estudar por 15 minutos'],
    [/grav|v[ií]deo|canal|roteiro|escrev/i, 'Escrever 3 linhas do próximo roteiro'],
    [/medit|respira/i, 'Respirar com calma por 2 minutos'],
    [/dorm|sono/i, 'Deitar 15 minutos mais cedo'],
    [/[aá]gua/i, 'Beber 1 copo de água'],
    [/along/i, 'Alongar por 5 minutos']
  ];
  /** O que a pessoa escreveu, ou uma sugestão pelo nome do hábito. */
  function minimoDe(m) {
    if (m.tipo === 'habito') {
      if (m.minimo) return m.minimo;
      const achado = MINIMOS.find(([r]) => r.test(m.nome));
      return achado ? achado[1] : `${m.nome}, por 5 minutos`;
    }
    if (m.passo) return m.passo;
    const etapa = m.tipo === 'projeto' && m.etapas.find((x) => !x.feitaEm);
    return etapa ? `${etapa.nome}, por 10 minutos` : `${m.nome}: 10 minutos para o próximo passo`;
  }
  /** Um passo ainda menor: corta pela metade o número de minutos, ou propõe só começar. */
  function menorAinda(fazer) {
    let mudou = false;
    const t = fazer.replace(/(\d+)(\s*min)/i, (tudo, n, resto) => { const novo = Math.max(2, Math.ceil(n / 2)); mudou = novo < +n; return mudou ? `${novo}${resto}` : tudo; });
    if (mudou) return t;
    return /^Só começar: /.test(fazer) ? fazer : `Só começar: ${fazer.charAt(0).toLowerCase()}${fazer.slice(1)}`.slice(0, 160);
  }

  /* ---------- Meta da semana ---------- */
  /** Quantas vezes ainda fazem sentido nesta semana, voltando em `volta`. Nunca passa do combinado: furo não vira dívida. */
  function alvoSugerido(m, hoje, volta) {
    const { seg, feitas } = H.situacao(m, hoje);
    const dias = Math.max(0, D.dif(volta, D.somar(seg, 6)) + 1); // da volta até domingo
    const cabem = m.vezes >= 5 ? dias : Math.ceil(dias / 2); // quem faz poucas vezes ganha um dia de descanso entre elas
    return Math.max(1, Math.min(m.vezes, feitas + cabem));
  }
  function ajustarSemana(e, mid, alvo, hoje) {
    const m = metas.achar(e, mid);
    if (!m || m.tipo !== 'habito') return false;
    const seg = D.segunda(hoje);
    const n = Math.min(m.vezes, Math.max(1, Math.round(alvo)));
    if (n === m.vezes) delete m.ajustes[seg]; else m.ajustes[seg] = n;
    return true;
  }

  /* ---------- Rotas ---------- */
  const abertas = (e) => e.rotas.filter((r) => r.situacao === 'aberta').sort((a, b) => (a.data + String(a.hora).padStart(4, '0') < b.data + String(b.hora).padStart(4, '0') ? -1 : 1));
  const daMeta = (e, mid) => abertas(e).find((r) => r.meta === mid) || null;
  /** 'marcada', 'hoje' ou 'passou'. */
  const quando = (r, hoje) => (r.data > hoje ? 'marcada' : r.data === hoje ? 'hoje' : 'passou');

  /** Abre a rota da meta. Só existe uma por vez: a anterior é trocada, não acumulada. */
  function abrir(e, { meta, origem = 'furei', data: dia, hora, fazer, passos = [], motivo = '' }, hoje) {
    const m = metas.achar(e, meta);
    if (!m || !D.valida(dia)) return false;
    fechar(e, meta, 'trocada', hoje);
    const r = { id: modelo.novoId(), meta, origem, criadaEm: hoje, data: dia, hora, fazer: (fazer || '').trim().slice(0, 160) || minimoDe(m), passos, motivo, remarcada: 0, situacao: 'aberta', fechadaEm: '' };
    e.rotas.push(r);
    return r;
  }
  function fechar(e, mid, situacao, hoje) { for (const r of abertas(e)) if (r.meta === mid) { r.situacao = situacao; r.fechadaEm = hoje; } }
  /** Fez o combinado. Num hábito, também marca o dia. */
  function cumprir(e, rid, tipo, hoje) {
    const r = abertas(e).find((x) => x.id === rid);
    if (!r) return false;
    const m = metas.achar(e, r.meta);
    if (m.tipo === 'habito') metas.marcar(e, m.id, hoje, tipo, hoje);
    fechar(e, r.meta, 'cumprida', hoje);
    return true;
  }
  /** Não deu de novo: outro horário, com um passo menor. Nada é somado. */
  function remarcar(e, rid, { data: dia, hora, fazer }) {
    const r = abertas(e).find((x) => x.id === rid);
    if (!r || !D.valida(dia)) return false;
    Object.assign(r, { data: dia, hora, fazer: (fazer || '').trim().slice(0, 160) || menorAinda(r.fazer), remarcada: r.remarcada + 1 });
    return true;
  }
  const cancelar = (e, rid) => { const n = e.rotas.length; e.rotas = e.rotas.filter((r) => r.id !== rid); return e.rotas.length < n; };

  /** Hábitos que pedem uma rota: a semana já não cabe, ou a anterior ficou vazia. Quem já tem rota ou dispensou nesta semana fica de fora. */
  const precisam = (e, hoje) => metas.habitos(e).filter((m) => ['furou', 'volta'].includes(H.situacao(m, hoje).estado) && !daMeta(e, m.id) && m.dispensada !== D.segunda(hoje));
  function dispensar(e, mid, hoje) { const m = metas.achar(e, mid); if (!m) return false; m.dispensada = D.segunda(hoje); return true; }

  // Marcar o hábito por qualquer caminho cumpre a rota; arquivar ou excluir a meta leva a rota junto.
  metas.ouvintes.marcou.push((e, m, dia) => { const r = daMeta(e, m.id); if (r && dia >= r.criadaEm) fechar(e, m.id, 'cumprida', dia); });
  metas.ouvintes.saiu.push((e, mid) => { if (metas.achar(e, mid)) fechar(e, mid, 'trocada', M27.datas.hoje()); else e.rotas = e.rotas.filter((r) => r.meta !== mid); });

  M27.recuperacao = { REGRA, horarios, minimoDe, menorAinda, alvoSugerido, ajustarSemana, abertas, daMeta, quando, abrir, cumprir, remarcar, cancelar, precisam, dispensar };
})();

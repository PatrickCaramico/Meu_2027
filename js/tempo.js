/* Meu 2027: pra onde foi o tempo. Um registro aberto por vez, em milissegundos; a divisão por dia acontece na hora de contar, no fuso do aparelho.
   Descanso merecido nunca é vazamento, e nenhuma conta usa meta que a pessoa não cadastrou. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { datas: D, texto: T, metas, modelo } = M27;
  const { objeto, vetor, texto, num, um, id, comId } = modelo.limpos;
  const MIN = 60000; const HORA = 60 * MIN;
  const MAX = 40000; // registros guardados; passando disso, saem os mais antigos
  const ESQUECIDO = 4 * HORA; // depois disso, a tela pergunta se ainda é isso mesmo
  const PASSO = 15; // minutos do experimento da semana
  const INTENCOES = { intencional: 'Intencional', neutra: 'Neutra', vazamento: 'Vazamento' };
  const CORES = { ciano: 'Ciano', azul: 'Azul', roxo: 'Roxo', rosa: 'Rosa', coral: 'Coral', ambar: 'Âmbar', verde: 'Verde' };
  const PADRAO = [
    ['foco', 'Foco e trabalho', 'azul', 'intencional'], ['estudo', 'Estudo', 'roxo', 'intencional'], ['projeto', 'Projeto pessoal', 'verde', 'intencional'], ['canal', 'Canal e criação', 'rosa', 'intencional'],
    ['casa', 'Casa e família', 'ambar', 'intencional'], ['descanso', 'Descanso merecido', 'ciano', 'intencional'], ['jogo', 'Jogo', 'verde', 'neutra'], ['video', 'Vídeo e filme', 'azul', 'neutra'],
    ['rolagem', 'Rolagem e redes', 'coral', 'vazamento'], ['espera', 'Espera', 'roxo', 'neutra'], ['tarefa', 'Tarefa chata', 'ambar', 'neutra']
  ].map(([cid, nome, cor, intencao]) => ({ id: cid, nome, cor, intencao, arquivada: false }));
  /** As seis que aparecem primeiro na tela Hoje enquanto não há uso para comparar. */
  const PRIMEIRAS = ['foco', 'estudo', 'casa', 'descanso', 'video', 'rolagem'];

  /* ---------- Formato ---------- */
  const intencaoDe = (cid, x, padrao) => { const i = um(x, Object.keys(INTENCOES), padrao); return cid === 'descanso' && i === 'vazamento' ? 'intencional' : i; };
  function limparCategoria(b) {
    const nome = texto(b.nome, 40).trim();
    if (!nome) return null;
    const cid = id(b.id);
    return { id: cid, nome, cor: um(b.cor, Object.keys(CORES), 'ciano'), intencao: intencaoDe(cid, b.intencao, 'neutra'), arquivada: b.arquivada === true };
  }
  const instante = (x) => (typeof x === 'number' && x > 1e12 && x < 5e12 ? Math.round(x) : 0);
  /** `como` só existe quando este registro conta diferente da categoria. */
  function limparRegistro(b) {
    const r = { id: id(b.id), cat: id(b.cat), de: instante(b.de), ate: instante(b.ate) };
    if (!r.de || r.ate <= r.de) return null;
    const como = intencaoDe(r.cat, b.como, '');
    if (como) r.como = como;
    return r;
  }
  function limpar(bruto, { estado }) {
    const b = objeto(bruto);
    const categorias = Array.isArray(b.categorias) ? comId(b.categorias, limparCategoria, 200) : structuredClone(PADRAO);
    if (!categorias.some((c) => !c.arquivada)) categorias.push(...structuredClone(PADRAO).filter((c) => !categorias.some((x) => x.id === c.id)));
    if (!categorias.some((c) => !c.arquivada)) categorias.forEach((c) => { c.arquivada = false; });
    const conhecida = (cid) => { if (!categorias.some((c) => c.id === cid)) categorias.push({ id: cid, nome: 'Sem nome', cor: 'ciano', intencao: 'neutra', arquivada: true }); };
    const vistos = new Set(); const registros = [];
    let fim = 0;
    for (const r of (Array.isArray(b.registros) ? b.registros : []).map((x) => limparRegistro(objeto(x))).filter(Boolean).sort((x, y) => x.de - y.de)) {
      if (vistos.has(r.id)) continue;
      r.de = Math.max(r.de, fim); // nunca dois ao mesmo tempo
      if (r.ate <= r.de) continue;
      vistos.add(r.id); registros.push(r); fim = r.ate; conhecida(r.cat);
    }
    let aberto = null;
    const a = objeto(b.aberto);
    if (instante(a.de) && typeof a.cat === 'string') { aberto = { cat: id(a.cat), de: Math.max(instante(a.de), fim) }; conhecida(aberto.cat); }
    const existe = (mid) => estado.metas.some((m) => m.id === mid);
    return {
      categorias, registros: registros.slice(-MAX), aberto,
      duracoes: Object.fromEntries(Object.entries(objeto(b.duracoes)).filter(([k, v]) => existe(k) && Number.isInteger(v) && v >= 1 && v <= 1440)),
      experimentos: comId(b.experimentos, (x) => {
        if (!D.valida(x.semana) || D.segunda(x.semana) !== x.semana || !categorias.some((c) => c.id === x.cat)) return null;
        const antes = Math.round(num(x.antes, 0, 0, 10080));
        return antes < PASSO ? null : { id: x.semana, semana: x.semana, cat: x.cat, antes, alvo: antes - PASSO, dias: Math.round(num(x.dias, 0, 0, 7)) };
      }, 600)
    };
  }
  /** Tira de [de, ate) o que já está ocupado e devolve os pedaços livres. */
  function livres(ocupados, { de, ate }) {
    let pedacos = [[de, ate]];
    for (const o of ocupados) if (o.de < ate && o.ate > de) pedacos = pedacos.flatMap(([x, y]) => (o.de >= y || o.ate <= x ? [[x, y]] : [[x, o.de], [o.ate, y]].filter(([p, q]) => q > p)));
    return pedacos;
  }
  /** O que já está no aparelho fica como está; do backup entra só o que cabe nos horários livres. */
  function juntar(aqui, novo) {
    const tem = new Set(aqui.registros.map((r) => r.id));
    const ocupados = aqui.aberto ? [...aqui.registros, { de: aqui.aberto.de, ate: Infinity }] : aqui.registros;
    const entram = novo.registros.filter((r) => !tem.has(r.id)).flatMap((r) => livres(ocupados, r).map(([de, ate], k) => ({ ...r, id: k ? modelo.novoId() : r.id, de, ate })));
    const ultimo = aqui.registros.reduce((x, r) => Math.max(x, r.ate), 0);
    return {
      categorias: modelo.juntarPorId(aqui.categorias, novo.categorias), registros: [...aqui.registros, ...entram],
      aberto: aqui.aberto || (novo.aberto && novo.aberto.de >= ultimo ? novo.aberto : null),
      duracoes: { ...novo.duracoes, ...aqui.duracoes }, experimentos: modelo.juntarPorId(aqui.experimentos, novo.experimentos)
    };
  }
  modelo.fatia('tempo', { inicial: () => ({ categorias: structuredClone(PADRAO), registros: [], aberto: null, duracoes: {}, experimentos: [] }), limpar, juntar });

  /* ---------- Consultas ---------- */
  const categoria = (e, cid) => e.tempo.categorias.find((c) => c.id === cid) || null;
  const ativas = (e) => e.tempo.categorias.filter((c) => !c.arquivada);
  const achar = (e, rid) => e.tempo.registros.find((r) => r.id === rid) || null;
  /** Como este registro conta: o que foi dito nele, ou o da categoria. */
  const intencao = (e, r) => r.como || categoria(e, r.cat).intencao;
  const decorrido = (e, agora) => (e.tempo.aberto ? Math.max(0, agora - e.tempo.aberto.de) : 0);
  const temRegistro = (e) => !!e.tempo.aberto || e.tempo.registros.length > 0;

  const meiaNoite = (dia) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d).getTime(); };
  const diaDe = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  /** Um registro repartido pelos dias que atravessa: [{ dia, de, ate }]. */
  function porDia({ de, ate }) {
    const partes = [];
    for (let x = de; x < ate;) { const dia = diaDe(x); const fim = Math.min(ate, meiaNoite(D.somar(dia, 1))); partes.push({ dia, de: x, ate: fim }); x = fim; }
    return partes;
  }
  /** Registros que tocam o período de dias [de, ate], já cortados nas pontas. O que está rodando entra até agora, com `aberto: true`. */
  function noPeriodo(e, de, ate, agora) {
    const x = meiaNoite(de); const y = meiaNoite(D.somar(ate, 1));
    const todos = e.tempo.aberto && agora > e.tempo.aberto.de ? [...e.tempo.registros, { id: '', ...e.tempo.aberto, ate: agora, aberto: true }] : e.tempo.registros;
    return todos.filter((r) => r.de < y && r.ate > x).map((r) => ({ ...r, de: Math.max(r.de, x), ate: Math.min(r.ate, y), antes: r.de < x, depois: r.ate > y }));
  }
  /** Tudo o que o relatório mostra, em milissegundos. */
  function resumo(e, de, ate, agora) {
    const zero = () => ({ intencional: 0, neutra: 0, vazamento: 0 });
    const r = { total: 0, ...zero(), categorias: [], dias: [], horas: Array(24).fill(0), diasComRegistro: 0 };
    const cats = new Map(); const dias = new Map();
    for (let d = de; d <= ate; d = D.somar(d, 1)) dias.set(d, { dia: d, total: 0, ...zero() });
    for (const reg of noPeriodo(e, de, ate, agora)) {
      const i = intencao(e, reg);
      for (const p of porDia(reg)) {
        const ms = p.ate - p.de; const dia = dias.get(p.dia);
        r.total += ms; r[i] += ms; dia.total += ms; dia[i] += ms;
        const c = cats.get(reg.cat) || { cat: reg.cat, ms: 0, ...zero() };
        c.ms += ms; c[i] += ms; cats.set(reg.cat, c);
        if (i === 'vazamento') for (let x = p.de; x < p.ate;) { const h = new Date(x); const fim = Math.min(p.ate, x + HORA - (h.getMinutes() * MIN + h.getSeconds() * 1000 + h.getMilliseconds())); r.horas[h.getHours()] += fim - x; x = fim; }
      }
    }
    r.categorias = [...cats.values()].sort((a, b) => b.ms - a.ms);
    r.dias = [...dias.values()]; r.diasComRegistro = r.dias.filter((d) => d.total).length;
    return r;
  }
  /** As duas horas seguidas em que mais vaza: { de, ate, ms }, ou null se não há vazamento. */
  function pico(horas) {
    let melhor = null;
    horas.forEach((x, h) => { const ms = x + horas[(h + 1) % 24]; if (ms > 0 && (!melhor || ms > melhor.ms)) melhor = { h, ms }; });
    if (!melhor) return null;
    const { h, ms } = melhor; const [a, b] = [horas[h], horas[(h + 1) % 24]]; // hora vazia na ponta não entra na frase
    return { de: a ? h : (h + 1) % 24, ate: b ? (h + 2) % 24 : (h + 1) % 24, ms };
  }
  /** As seis mais usadas em duas semanas, sempre na mesma ordem, para o dedo achar no mesmo lugar. A que está rodando nunca some. */
  function rapidas(e, agora, quantas = 6) {
    const uso = new Map(resumo(e, D.somar(diaDe(agora), -13), diaDe(agora), agora).categorias.map((c) => [c.cat, c.ms]));
    const peso = (c) => (e.tempo.aberto && e.tempo.aberto.cat === c.id ? Infinity : uso.get(c.id) || (PRIMEIRAS.includes(c.id) ? 1 : 0));
    const lista = e.tempo.categorias.filter((c) => !c.arquivada || peso(c) === Infinity);
    const escolhidas = new Set([...lista].sort((a, b) => peso(b) - peso(a) || 0).slice(0, quantas));
    return lista.filter((c) => escolhidas.has(c));
  }

  /* ---------- Cronômetro ---------- */
  const guardar = (e, r) => { if (r.ate > r.de) { e.tempo.registros.push(r); e.tempo.registros.sort((a, b) => a.de - b.de); return r; } return null; };
  /** Para o que está rodando. `ate` pode ser antes de agora, para quem esqueceu ligado. */
  function parar(e, agora, ate = agora) {
    const a = e.tempo.aberto;
    if (!a || ate > agora || ate < a.de && ate !== agora) return false;
    e.tempo.aberto = null;
    guardar(e, { id: modelo.novoId(), cat: a.cat, de: a.de, ate });
    return true;
  }
  /** Play ou troca: o anterior fecha no mesmo instante em que este abre. */
  function comecar(e, cid, agora) {
    const c = categoria(e, cid);
    if (!c || (e.tempo.aberto && e.tempo.aberto.cat === cid)) return false;
    const ultimo = e.tempo.registros.reduce((x, r) => Math.max(x, r.ate), 0);
    const de = Math.max(agora, ultimo, e.tempo.aberto ? e.tempo.aberto.de : 0); // se o relógio do aparelho voltou, não sobrepõe
    if (e.tempo.aberto) parar(e, de);
    e.tempo.aberto = { cat: cid, de };
    return true;
  }

  /* ---------- Registros passados ---------- */
  /** Abre espaço em [de, ate): apara, divide ou tira o que estava ali, inclusive o que está rodando. Devolve os ids das categorias mexidas. */
  function recortar(e, de, ate) {
    const mexidas = new Set(); const ficam = [];
    for (const r of e.tempo.registros) {
      if (r.ate <= de || r.de >= ate) { ficam.push(r); continue; }
      mexidas.add(r.cat);
      if (r.de < de) ficam.push({ ...r, ate: de });
      if (r.ate > ate) ficam.push({ ...r, id: r.de < de ? modelo.novoId() : r.id, de: ate });
    }
    e.tempo.registros = ficam;
    const a = e.tempo.aberto;
    if (a && a.de < ate) {
      mexidas.add(a.cat);
      guardar(e, { id: modelo.novoId(), cat: a.cat, de: a.de, ate: de });
      a.de = ate;
    }
    return [...mexidas];
  }
  /** Confere um horário escrito à mão. Devolve a frase do erro ou ''. */
  function erroNoHorario(de, ate, agora) {
    if (!de || !ate) return 'Preencha o começo e o fim.';
    if (ate <= de) return 'O fim precisa vir depois do começo.';
    if (ate > agora) return 'Esse horário ainda não chegou.';
    return ate - de > 24 * HORA ? 'Um registro vai até 24 horas. Divida em dois.' : '';
  }
  /** Registra algo que já passou. `como` vale só para este registro. Devolve { registro, mexidas } ou false. */
  function registrar(e, { cat, de, ate, como = '' }, agora) {
    const c = categoria(e, cat);
    if (!c || erroNoHorario(de, ate, agora)) return false;
    const mexidas = recortar(e, de, ate);
    const registro = { id: modelo.novoId(), cat, de, ate };
    const i = intencaoDe(cat, como, '');
    if (i && i !== c.intencao) registro.como = i;
    guardar(e, registro);
    return { registro, mexidas };
  }
  /** "Fui sugado": conta como vazamento, seja qual for a categoria, menos descanso. */
  const sugado = (e, { cat, minutos, ate }, agora) => registrar(e, { cat, de: ate - minutos * MIN, ate, como: 'vazamento' }, agora);
  function editar(e, rid, { cat, de, ate, como = '' }, agora) {
    const r = achar(e, rid);
    if (!r || !categoria(e, cat) || erroNoHorario(de, ate, agora)) return false;
    e.tempo.registros = e.tempo.registros.filter((x) => x !== r);
    const x = registrar(e, { cat, de, ate, como }, agora);
    x.registro.id = rid;
    return x;
  }
  function dividir(e, rid, em, cat) {
    const r = achar(e, rid);
    if (!r || !(em > r.de && em < r.ate) || !categoria(e, cat)) return false;
    const segunda = { ...r, id: modelo.novoId(), cat, de: em };
    if (cat !== r.cat) delete segunda.como;
    r.ate = em;
    guardar(e, segunda);
    return true;
  }
  function excluir(e, rid) { const r = achar(e, rid); if (!r) return false; e.tempo.registros = e.tempo.registros.filter((x) => x !== r); return true; }
  /** Muda quando começou o que está rodando. */
  function ajustarInicio(e, de, agora) {
    const a = e.tempo.aberto;
    if (!a || !de || de > agora) return false;
    e.tempo.aberto = null;
    const mexidas = recortar(e, de, agora);
    e.tempo.aberto = { cat: a.cat, de };
    return { mexidas };
  }

  /* ---------- Categorias ---------- */
  /** { erro } ou a categoria. Sem `cid`, cria. Mudar a intenção vale também para o que já foi registrado. */
  function salvarCategoria(e, cid, { nome, cor, intencao: i }) {
    const n = String(nome || '').trim().slice(0, 40);
    if (!n) return { erro: 'Dê um nome para a categoria.' };
    if (e.tempo.categorias.some((c) => c.id !== cid && c.nome.toLowerCase() === n.toLowerCase())) return { erro: 'Já existe uma categoria com esse nome.' };
    const nova = limparCategoria({ id: cid || modelo.novoId(), nome: n, cor, intencao: i });
    const c = cid && categoria(e, cid);
    if (cid && !c) return { erro: 'Essa categoria não existe mais.' };
    if (c) return Object.assign(c, { ...nova, arquivada: c.arquivada });
    e.tempo.categorias.push(nova);
    return nova;
  }
  function arquivarCategoria(e, cid, sim) {
    const c = categoria(e, cid);
    if (!c || (sim && (ativas(e).length < 2 || (e.tempo.aberto && e.tempo.aberto.cat === cid)))) return false;
    c.arquivada = sim;
    return true;
  }

  /* ---------- Custo de oportunidade ---------- */
  /** Hábitos e projetos da própria pessoa que ainda valem. Exemplo não é meta dela. */
  const comparaveis = (e) => metas.ativas(e).filter((m) => !m.exemplo && (m.tipo === 'habito' || (m.tipo === 'projeto' && m.etapas.some((x) => !x.feitaEm))));
  function definirDuracao(e, mid, minutos) {
    if (!comparaveis(e).some((m) => m.id === mid) || !Number.isInteger(minutos) || minutos < 1 || minutos > 1440) return false;
    e.tempo.duracoes[mid] = minutos;
    return true;
  }
  /** Quantas vezes de cada meta caberiam nesse tempo. Só entra meta cuja duração a pessoa informou: { itens: [{ meta, minutos, vezes }], faltam: [meta] }. */
  function equivalentes(e, ms) {
    const lista = comparaveis(e);
    return {
      itens: lista.filter((m) => e.tempo.duracoes[m.id]).map((m) => ({ meta: m, minutos: e.tempo.duracoes[m.id], vezes: Math.floor(ms / (e.tempo.duracoes[m.id] * MIN)) })).filter((x) => x.vezes > 0),
      faltam: lista.filter((m) => !e.tempo.duracoes[m.id])
    };
  }

  /* ---------- Experimento da semana ---------- */
  const semana = (e, seg, agora) => resumo(e, seg, D.somar(seg, 6), agora);
  const vazou = (r, cid) => (r.categorias.find((c) => c.cat === cid) || { vazamento: 0 }).vazamento;
  const experimentoDe = (e, seg) => e.tempo.experimentos.find((x) => x.semana === seg) || null;
  /** O que dá para propor depois de olhar a semana `seg`: { cat, antes, alvo, semana, dias }, ou null se quase nada vazou ou se a semana do experimento já passou. */
  function proposta(e, seg, agora) {
    const r = semana(e, seg, agora);
    const [maior] = [...r.categorias].sort((a, b) => b.vazamento - a.vazamento);
    const antes = maior ? Math.floor(maior.vazamento / MIN) : 0;
    const alvo = D.somar(seg, 7);
    if (antes < PASSO || D.segunda(diaDe(agora)) > alvo) return null;
    return { cat: maior.cat, antes, alvo: antes - PASSO, semana: alvo, dias: r.diasComRegistro };
  }
  function combinar(e, seg, agora) {
    const p = proposta(e, seg, agora);
    if (!p) return false;
    e.tempo.experimentos = [...e.tempo.experimentos.filter((x) => x.semana !== p.semana), { id: p.semana, ...p }];
    return true;
  }
  const desistir = (e, seg) => { const n = e.tempo.experimentos.length; e.tempo.experimentos = e.tempo.experimentos.filter((x) => x.semana !== seg); return e.tempo.experimentos.length < n; };
  /** Como foi: 'antes' (ainda não começou), 'andamento', 'funcionou', 'diminuiu', 'igual' ou 'poucos' (dias demais sem registro para comparar com justiça). */
  function resultado(e, x, agora) {
    const r = semana(e, x.semana, agora); const minutos = Math.floor(vazou(r, x.cat) / MIN);
    const hoje = diaDe(agora);
    let estado;
    if (hoje < x.semana) estado = 'antes';
    else if (hoje <= D.somar(x.semana, 6)) estado = 'andamento';
    else if (!r.diasComRegistro || r.diasComRegistro * 2 < x.dias) estado = 'poucos';
    else estado = minutos <= x.alvo ? 'funcionou' : minutos < x.antes ? 'diminuiu' : 'igual';
    return { minutos, dias: r.diasComRegistro, estado };
  }

  /* ---------- Frases ---------- */
  /** 5400000 vira "1h30". */
  function duracao(ms) {
    const m = Math.floor(ms / MIN);
    if (m < 1) return ms > 0 ? 'menos de 1min' : '0min';
    return m < 60 ? `${m}min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
  }
  const horario = (ms) => { const d = new Date(ms); return D.hora(d.getHours() * 60 + d.getMinutes()); };
  /** "2 vezes de Treinar (1h30 cada), da sua meta de 3 por semana". */
  function fraseDoEquivalente({ meta, minutos, vezes }) {
    const cada = duracao(minutos * MIN);
    if (meta.tipo === 'projeto') return `${T.plural(vezes, 'sessão', 'sessões')} de ${cada} em ${meta.nome}`;
    const alvo = vezes >= meta.vezes ? (vezes >= 2 * meta.vezes ? `ou ${Math.floor(vezes / meta.vezes)} semanas da sua meta de ${meta.vezes} por semana` : `ou a semana inteira da sua meta de ${meta.vezes} por semana`) : `da sua meta de ${meta.vezes} por semana`;
    return `${T.plural(vezes, 'vez', 'vezes')} de ${meta.nome} (${cada} cada), ${alvo}`;
  }

  M27.tempo = {
    MIN, HORA, PASSO, ESQUECIDO, INTENCOES, CORES, PADRAO, categoria, ativas, achar, intencao, decorrido, temRegistro, meiaNoite, diaDe, porDia, noPeriodo, resumo, pico, rapidas,
    parar, comecar, registrar, sugado, editar, dividir, excluir, ajustarInicio, erroNoHorario, salvarCategoria, arquivarCategoria,
    comparaveis, definirDuracao, equivalentes, semana, experimentoDe, proposta, combinar, desistir, resultado, duracao, horario, fraseDoEquivalente
  };
})();

/* Meu 2027: o relatório do tempo, sem bronca: quanto foi intencional, quanto vazou, em que horários e o que caberia ali. E o experimento da semana.
   Todo gráfico tem o mesmo conteúdo em texto ou em tabela; o desenho fica escondido do leitor de tela. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, tempo: P, datas: D, revisoes: R } = M27;
  const { esc, ico, acao, botao, elo, janela, mostrarErros } = ui;
  const TIPOS = Object.keys(P.INTENCOES);
  const T = () => M27.telaTempo;
  const pct = (n, total) => `${((n / total) * 100).toFixed(2)}%`;
  const h = (n) => `${n}h`;
  const tabela = (rotulo, colunas, linhas) => `<details><summary>Ver ${rotulo} em tabela</summary><div class="rola" tabindex="0" role="group" aria-label="Tabela: ${rotulo}"><table><thead><tr>${colunas.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(([a, ...r]) => `<tr><th scope="row">${a}</th>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

  const partes = (r) => TIPOS.filter((t) => r[t]).map((t) => `<i data-tipo="${t}" style="flex-grow:${r[t]}" title="${P.INTENCOES[t]}: ${P.duracao(r[t])}"></i>`).join('');
  function balanco(r, e, op, ate) {
    const frase = r.vazamento ? `Você registrou ${P.duracao(r.total)}: ${P.duracao(r.intencional)} de tempo intencional e ${P.duracao(r.vazamento)} de vazamento.` : `Você registrou ${P.duracao(r.total)}, e nada vazou.`;
    return `<section class="painel"><h2>Intencional e vazamento</h2><p>${frase}</p>
      <div class="partes" aria-hidden="true">${partes(r)}</div>
      <ul class="legenda">${TIPOS.map((t) => `<li><i data-tipo="${t}"></i>${P.INTENCOES[t]} <b>${P.duracao(r[t])}</b></li>`).join('')}</ul>${e.tempo.aberto && op.hoje <= ate ? `<p class="dica">Contando até ${P.horario(op.instante)}, com o que está rodando.</p>` : ''}</section>`;
  }
  function categorias(r, e) {
    const maior = r.categorias[0].ms;
    return `<section class="painel"><h2>Por categoria</h2><ul class="barras-t">${r.categorias.map((c) => { const k = P.categoria(e, c.cat); return `<li><p><span><i class="ponto" data-cor="${k.cor}"></i> ${esc(k.nome)}</span><b>${P.duracao(c.ms)}</b></p><div class="partes fina" aria-hidden="true" style="width:${pct(c.ms, maior)}">${partes(c)}</div>${c.vazamento && c.vazamento < c.ms ? `<small>${P.duracao(c.vazamento)} foram vazamento</small>` : ''}</li>`; }).join('')}</ul></section>`;
  }
  function horarios(r) {
    const p = P.pico(r.horas);
    if (!p) return '';
    const maior = Math.max(...r.horas);
    return `<section class="painel"><h2>Quando mais vaza</h2><p>Entre ${h(p.de)} e ${h(p.ate)}: ${P.duracao(p.ms)}. Se quiser mudar algo, é um bom horário para começar.</p>
      <div class="colunas-t horas" aria-hidden="true">${r.horas.map((x, k) => `<div title="${h(k)}: ${P.duracao(x)}"><span>${x ? `<i data-tipo="vazamento" style="height:${pct(x, maior)}"></i>` : ''}</span><small>${k % 6 ? '' : h(k)}</small></div>`).join('')}</div>
      ${tabela('os horários', ['Horário', 'Vazamento'], r.horas.map((x, k) => [`${h(k)} às ${h((k + 1) % 24)}`, x]).filter(([, x]) => x).map(([a, x]) => [a, P.duracao(x)]))}</section>`;
  }
  function dias(r, op) {
    const maior = Math.max(...r.dias.map((d) => d.total));
    const nome = (d) => D.DIAS[D.diaSemana(d)];
    return `<section class="painel"><h2>Dia a dia</h2><div class="colunas-t" aria-hidden="true">${r.dias.map((d) => `<div title="${nome(d.dia)}: ${P.duracao(d.total)}"><span>${[...TIPOS].reverse().filter((t) => d[t]).map((t) => `<i data-tipo="${t}" style="height:${pct(d[t], maior)}"></i>`).join('')}</span><small>${nome(d.dia).slice(0, 3)}</small></div>`).join('')}</div>
      ${tabela('os dias', ['Dia', ...Object.values(P.INTENCOES)], r.dias.filter((d) => d.dia <= op.hoje).map((d) => [`<a href="#tempo/dia/${d.dia}">${nome(d.dia)}, ${D.curta(d.dia)}</a>`, ...TIPOS.map((t) => P.duracao(d[t]))]))}</section>`;
  }

  /* ---------- O que caberia ---------- */
  function custo(e, r) {
    if (r.vazamento < P.MIN) return '';
    const { itens, faltam } = P.equivalentes(e, r.vazamento);
    const temMeta = P.comparaveis(e).length > 0;
    const lista = itens.map((x) => `<li>${ico('seguir')}<span>${esc(P.fraseDoEquivalente(x))}</span><button type="button" class="b-i" ${acao('tempo-duracao', { id: x.meta.id })} aria-label="Mudar a duração de ${esc(x.meta.nome)}">${ico('editar')}</button></li>`).join('');
    const perguntas = faltam.map((m) => botao(`Quanto dura: ${m.nome}?`, 'tempo-duracao', { id: m.id }, { icone: 'relogio' })).join('');
    let miolo;
    if (!temMeta) miolo = `<p class="obs">Com um hábito ou projeto seu cadastrado, aqui aparece o que caberia em ${P.duracao(r.vazamento)} de vazamento.</p><div class="linha">${elo('Ver as metas', 'metas')}</div>`;
    else miolo = `${lista ? `<p>${P.duracao(r.vazamento)} de vazamento dariam para ${itens.length > 1 ? 'uma destas coisas' : 'isto'}:</p><ul class="fatos cabe">${lista}</ul><p class="dica">É uma comparação, não uma dívida: nada se soma à próxima semana. Descanso merecido fica fora desta conta.</p>` : faltam.length ? '' : '<p class="obs">Foi pouco: não chega a uma vez de nenhum dos seus hábitos ou projetos.</p>'}${perguntas ? `<p class="obs">Para comparar, diga quanto dura cada vez. O app não chuta.</p><div class="linha">${perguntas}</div>` : ''}`;
    return `<section class="painel"><h2>O que caberia ali</h2>${miolo}</section>`;
  }
  function perguntarDuracao({ id }) {
    const m = P.comparaveis(loja.estado).find((x) => x.id === id);
    if (!m) return;
    janela({
      titulo: m.tipo === 'habito' ? 'Quanto dura cada vez?' : 'Quanto dura uma sessão?', classe: 'curta',
      corpo: `<p class="obs">${esc(m.nome)}</p>${T().campoDuracao('Mais ou menos', [15, 30, 45, 60, 90], loja.estado.tempo.duracoes[id] || 30)}`, ligar: T().ligarDuracao,
      enviar: (f, form) => {
        const n = T().minutosDe(f); const ok = T().minutosValidos(n);
        mostrarErros(form, ok ? {} : { minutos: T().ERRO_MINUTOS });
        return ok && !!T().fazer('duração', (e) => P.definirDuracao(e, id, n), 'Duração guardada.');
      }
    });
  }

  /* ---------- Experimento ---------- */
  const MIN = (n) => P.duracao(n * P.MIN);
  const FRASES = {
    antes: (x) => `Começa em ${D.curta(x.semana)}: até ${MIN(x.alvo)} na semana, contra ${MIN(x.antes)} na anterior.`,
    andamento: (x, r) => `${MIN(r.minutos)} até agora. A ideia é ficar até ${MIN(x.alvo)} na semana.`,
    funcionou: (x, r) => `Funcionou: ${MIN(r.minutos)}, contra ${MIN(x.antes)} na semana de antes.`,
    diminuiu: (x, r) => `Diminuiu um pouco: ${MIN(r.minutos)}, contra ${MIN(x.antes)}. Ainda não foram os ${P.PASSO} minutos, mas andou.`,
    igual: (x, r) => `Desta vez não mudou: ${MIN(r.minutos)}, contra ${MIN(x.antes)}. Saber disso já serve. Outro horário ou outra troca pode funcionar melhor.`,
    poucos: () => 'Poucos dias registrados para comparar com justiça.'
  };
  function acompanhar(e, x, op, titulo = 'Experimento da semana') {
    const r = P.resultado(e, x, op.instante);
    return `<section class="painel faixa experimento"><h2>${titulo}</h2><p><b>${esc(P.categoria(e, x.cat).nome)}: ${P.PASSO} minutos a menos.</b> ${FRASES[r.estado](x, r)}</p>${['antes', 'andamento'].includes(r.estado) ? botao('Largar o experimento', 'tempo-desistir', { semana: x.semana }, { classe: 'sutil' }) : ''}</section>`;
  }
  function propor(e, seg, op) {
    const x = P.experimentoDe(e, D.somar(seg, 7));
    if (x) return acompanhar(e, x, op, 'Experimento combinado');
    const p = P.proposta(e, seg, op.instante);
    return p ? `<section class="painel faixa experimento"><h2>Um experimento pequeno?</h2><p><b>${esc(P.categoria(e, p.cat).nome)}: ${P.PASSO} minutos a menos na semana de ${D.curta(p.semana)}.</b> De ${MIN(p.antes)} para até ${MIN(p.alvo)}. É opcional, e no fim você vê se funcionou.</p>${botao('Topo tentar', 'tempo-combinar', { semana: seg }, { icone: 'ok' })}</section>` : '';
  }
  app.registrar('', null, {
    'tempo-duracao': perguntarDuracao,
    'tempo-combinar': ({ semana }) => T().fazer('experimento', (e, op) => P.combinar(e, semana, op.instante), 'Combinado. O acompanhamento fica na tela Hoje e em Tempo.'),
    'tempo-desistir': ({ semana }) => T().fazer('experimento', (e) => P.desistir(e, semana), 'Experimento largado. Sem problema.')
  });

  /* ---------- Montagem ---------- */
  const periodo = (e, de, ate, op) => { const r = P.resumo(e, de, ate, op.instante); return balanco(r, e, op, ate) + categorias(r, e) + horarios(r); };
  function semana(e, seg, op) {
    const fim = D.somar(seg, 6); const r = P.semana(e, seg, op.instante); const x = P.experimentoDe(e, seg);
    return `<div class="colunas"><div class="coluna">${balanco(r, e, op, fim)}${dias(r, op)}${categorias(r, e)}</div><div class="coluna">${x ? acompanhar(e, x, op) : ''}${custo(e, r)}${horarios(r)}${R.semanaDaVez(op.hoje) === seg ? propor(e, seg, op) : ''}</div></div>`;
  }
  function linhaDoExperimento(e, op) {
    const x = P.experimentoDe(e, D.segunda(op.hoje));
    return x ? `<p class="dica">Experimento, ${esc(P.categoria(e, x.cat).nome)}: ${FRASES.andamento(x, P.resultado(e, x, op.instante))} <a href="#tempo/semana">Ver a semana</a></p>` : '';
  }
  app.passo({
    titulo: 'Fechar o tempo da semana', convite: 'Ver meu tempo (opcional)',
    existe: (e, seg, op) => P.noPeriodo(e, seg, D.somar(seg, 6), op.instante).length > 0,
    desenhar(e, seg, op) { const r = P.semana(e, seg, op.instante); const x = P.experimentoDe(e, seg); return `${balanco(r, e, op, D.somar(seg, 6))}${x ? acompanhar(e, x, op) : ''}${custo(e, r)}${propor(e, seg, op)}`; },
    resumo(e, seg, op) { const r = P.semana(e, seg, op.instante); const x = P.experimentoDe(e, seg); return balanco(r, e, op, D.somar(seg, 6)) + (x ? acompanhar(e, x, op) : ''); }
  });
  M27.relatorioTempo = { periodo, semana, linhaDoExperimento };
})();

/* Meu 2027: lista de metas, página de cada uma, formulário e os registros do dia a dia. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, metas, habitos: H, ritmo, datas: D, texto: T, areas: AREAS } = M27;
  const { esc, $, $$, ico, acao, botao, elo, selo, vazio, opcoes, escolha, barra, campo, janela, confirmar, mostrarErros } = ui;
  const filtro = { area: '', arquivo: false };
  const cor = (m) => AREAS[m.area].cor;

  /* ---------- Peças ---------- */
  const NOME_DIA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  function sequencia(m, hoje) {
    const s = H.sequencia(m, hoje);
    if (s.atual) return `${T.plural(s.atual, 'semana', 'semanas')} de sequência${s.vazias ? ', em pausa' : ''}`;
    if (s.recomecou) return `Recomeço. Sua melhor sequência, de ${T.plural(s.melhor, 'semana', 'semanas')}, está guardada`;
    return s.total ? `${T.plural(s.total, 'vez', 'vezes')} até aqui` : 'A sequência começa na primeira semana cumprida';
  }
  /** A semana de um hábito: um botão por dia e a marcação rápida de hoje. */
  function semana(m, op) {
    const s = H.situacao(m, op.hoje);
    const dias = H.dias(s.seg).map((d, k) => {
      const marca = m.marcas[d]; const nome = `${D.longa(d)}: ${marca === 'feito' ? 'feito' : marca ? 'versão mínima' : d > op.hoje ? 'ainda não chegou' : 'sem marca'}`;
      return `<button type="button" class="dia ${marca || ''}${d === op.hoje ? ' hoje' : ''}" ${acao('marcar', { id: m.id, dia: d, tipo: marca ? '' : 'feito' })} aria-pressed="${!!marca}" aria-label="${esc(nome)}"${d > op.hoje ? ' disabled' : ''}><span aria-hidden="true">${NOME_DIA[k]}</span>${marca ? ico(marca === 'feito' ? 'ok' : 'meio') : '<i></i>'}</button>`;
    }).join('');
    return `<div class="semana" data-cor="${cor(m)}" role="group" aria-label="Dias da semana: ${esc(m.nome)}">${dias}</div>`;
  }
  function botoesDeHoje(m, op) {
    const { feitoHoje, estado } = H.situacao(m, op.hoje);
    if (estado === 'pausada') return '';
    if (feitoHoje) return botao(feitoHoje === 'feito' ? 'Feito hoje' : 'Mínimo feito hoje', 'marcar', { id: m.id, dia: op.hoje, tipo: '' }, { icone: 'ok', classe: 'ligado', extra: `aria-label="${feitoHoje === 'feito' ? 'Feito hoje' : 'Mínimo feito hoje'}: ${esc(m.nome)}. Tocar desmarca"` });
    return botao('Fiz hoje', 'marcar', { id: m.id, dia: op.hoje, tipo: 'feito' }, { icone: 'ok', classe: 'forte', extra: `aria-label="Fiz hoje: ${esc(m.nome)}"` }) + botao('Fiz o mínimo', 'marcar', { id: m.id, dia: op.hoje, tipo: 'minimo' }, { extra: `aria-label="Fiz o mínimo hoje: ${esc(m.nome)}"` });
  }
  const nome = (m, tag = 'h3') => `<${tag} class="m-nome"><a href="#meta/${m.id}" data-foco="nome:${m.id}">${esc(m.nome)}</a></${tag}>`;
  function cartaoHabito(m, op) {
    const s = H.situacao(m, op.hoje);
    const pausa = m.pausas.find((p) => p.de <= op.hoje && op.hoje <= p.ate);
    return `<li class="habito"><div class="cabeca">${selo(m.area)}<div>${nome(m)}<small>${esc(sequencia(m, op.hoje))}</small></div><span class="conta"><b>${s.feitas}</b> de ${s.alvo}${s.ajustada ? '<small>semana ajustada</small>' : ''}</span></div>
      ${pausa ? `<p class="dica">Em pausa até ${D.curta(pausa.ate)}. A sequência espera por você.</p>` : `${semana(m, op)}<div class="linha">${botoesDeHoje(m, op)}</div>`}</li>`;
  }
  /** A ação que mais se usa em cada tipo. */
  function rapida(m, op) {
    if (metas.progresso(m, op.hoje).concluida) return botao('Guardar no arquivo', 'arquivar', { id: m.id }, { icone: 'arquivo' });
    if (m.tipo === 'habito') return botoesDeHoje(m, op);
    if (m.tipo === 'resultado') return botao('Atualizar valor', 'valor', { id: m.id }, { icone: 'editar', extra: `aria-label="Atualizar valor: ${esc(m.nome)}"` });
    if (m.tipo === 'projeto') { const x = m.etapas.find((k) => !k.feitaEm); return x ? botao(`Concluir: ${x.nome}`, 'etapa', { id: m.id, etapa: x.id }, { icone: 'ok' }) : ''; }
    return botao('Registrar 1', 'uso', { id: m.id, n: 1 }, { icone: 'mais', extra: `aria-label="Registrar 1 em ${esc(m.nome)}"` }) + botao('Outro valor', 'uso-outro', { id: m.id }, { classe: 'sutil', extra: `aria-label="Registrar outro valor em ${esc(m.nome)}"` });
  }
  function medidor(m, op) {
    const p = metas.progresso(m, op.hoje);
    return `<div class="medidor"><p><b>${esc(p.texto)}</b>${p.concluida ? ' <span class="chegou">Alcançada</span>' : ''}</p>${barra(p.fracao, `Progresso: ${m.nome}`, cor(m), p.passou ? 'passou' : '')}${p.passou ? '<p class="dica">Passou do limite, e o próximo período começa do zero, sem desconto.</p>' : ''}</div>`;
  }
  const passo = (m) => (m.passo ? `<p class="passo">${ico('seguir')}<span><span class="so-leitor">Próximo passo: </span>${esc(m.passo)}</span></p>` : '');
  const cartao = (m, op, tag = 'h3') => `<li class="meta" data-cor="${cor(m)}"><div class="cabeca">${selo(m.area)}<div>${nome(m, tag)}<small>${AREAS[m.area].nome}${m.prazo ? `, até ${D.curta(m.prazo)}` : ''}${m.exemplo ? ', exemplo' : ''}</small></div></div>${medidor(m, op)}${m.tipo === 'resultado' && m.prazo && !metas.progresso(m, op.hoje).concluida ? `<p class="dica">${esc(ritmo.frases(m, op.hoje).necessario)}</p>` : ''}${passo(m)}<div class="linha">${rapida(m, op)}</div></li>`;

  /* ---------- Lista ---------- */
  app.registrar('metas', {
    titulo: 'Metas', menu: { nome: 'Metas', icone: 'metas', ordem: 20 },
    desenhar(e, op) {
      const base = e.metas.filter((m) => !!m.arquivadaEm === filtro.arquivo);
      const guardadas = e.metas.filter((m) => m.arquivadaEm).length;
      const usadas = Object.keys(AREAS).filter((a) => base.some((m) => m.area === a));
      if (!usadas.includes(filtro.area)) filtro.area = '';
      const mostrar = base.filter((m) => !filtro.area || m.area === filtro.area);
      const chips = usadas.length > 1 ? `<div class="chips" role="group" aria-label="Filtrar por área">${[['', 'Todas'], ...usadas.map((a) => [a, AREAS[a].nome])].map(([a, n]) => `<button type="button" ${acao('filtrar', { a })} aria-pressed="${filtro.area === a}">${a ? `<i class="ponto" data-cor="${AREAS[a].cor}"></i>` : ''}${n}</button>`).join('')}</div>` : '';
      const lista = Object.keys(AREAS).filter((a) => mostrar.some((m) => m.area === a)).map((a) => `<section class="grupo"><h2 data-cor="${AREAS[a].cor}"><i class="ponto"></i>${AREAS[a].nome}</h2><ul class="cartoes">${mostrar.filter((m) => m.area === a).map((m) => cartao(m, op)).join('')}</ul></section>`).join('');
      const nada = filtro.arquivo ? vazio('O arquivo está vazio', 'Metas encerradas ou alcançadas ficam guardadas aqui, com todo o histórico.')
        : vazio('Nenhuma meta por enquanto', 'Comece com uma só. Uma meta pequena que anda vale mais do que dez paradas.', botao('Criar a primeira meta', 'nova-meta', {}, { icone: 'mais', classe: 'forte' }) + botao('Ver exemplos', 'exemplos', {}), `<div class="vazio-areas" aria-hidden="true">${Object.keys(AREAS).map(selo).join('')}</div>`);
      return `<div class="titulo"><h1 tabindex="-1">${filtro.arquivo ? 'Arquivo de metas' : 'Metas'}</h1><div class="linha">${guardadas || filtro.arquivo ? botao(filtro.arquivo ? 'Voltar às ativas' : `Arquivo (${guardadas})`, 'ver-arquivo', {}, { classe: 'sutil', icone: filtro.arquivo ? 'voltar' : 'arquivo' }) : ''}${base.length && !filtro.arquivo ? botao('Nova meta', 'nova-meta', {}, { icone: 'mais', classe: 'forte' }) : ''}</div></div>
        ${e.metas.some((m) => m.exemplo) && !filtro.arquivo ? `<div class="painel faixa"><p>Há metas de exemplo aqui. Editar uma delas faz dela sua.</p>${botao('Remover exemplos', 'sem-exemplos', {})}</div>` : ''}${chips}${lista || nada}`;
    }
  }, {
    filtrar: (d) => { filtro.area = d.a; app.desenhar(); },
    'ver-arquivo': () => { filtro.arquivo = !filtro.arquivo; app.desenhar({ focar: true }); },
    exemplos: () => app.fazer('exemplos', (e, op) => { metas.criarExemplos(e, op.hoje); }, 'Exemplos no painel. Eles saem com um toque.'),
    'sem-exemplos': () => app.fazer('remoção dos exemplos', (e) => metas.removerExemplos(e) > 0, 'Exemplos removidos.')
  });

  /* ---------- Página da meta ---------- */
  app.registrar('meta', {
    titulo: 'Meta', sob: 'metas',
    desenhar(e, op, [mid]) {
      const m = metas.achar(e, mid);
      if (!m) return ui.telaVazia('Esta meta não está mais aqui', 'Ela pode ter sido excluída.', elo('Ver as metas', 'metas'));
      const f = m.tipo === 'resultado' ? ritmo.frases(m, op.hoje) : null;
      const partes = [];
      if (m.tipo === 'habito') partes.push(`<section class="painel"><ul>${cartaoHabito(m, op).replace(/<div class="cabeca">.*?<\/span><\/div>/s, `<p class="conta"><b>${H.situacao(m, op.hoje).feitas}</b> de ${H.situacao(m, op.hoje).alvo} nesta semana</p><small>${esc(sequencia(m, op.hoje))}</small>`)}</ul>${m.minimo ? `<p class="dica">Versão mínima: ${esc(m.minimo)}.</p>` : ''}</section>`);
      else partes.push(`<section class="painel">${medidor(m, op)}${f ? `<p>${esc(f.necessario)}</p>${f.projecao ? `<p class="obs">${esc(f.projecao)}</p>` : ''}` : ''}<div class="linha">${rapida(m, op)}</div></section>`);
      if (m.tipo === 'projeto') partes.push(`<section class="painel"><h2>Etapas</h2><ul class="etapas">${m.etapas.map((x) => `<li><button type="button" ${acao('etapa', { id: m.id, etapa: x.id })} aria-pressed="${!!x.feitaEm}"><span class="caixa">${x.feitaEm ? ico('ok') : ''}</span><span>${esc(x.nome)}${x.feitaEm ? `<small>${D.curta(x.feitaEm)}</small>` : ''}</span></button></li>`).join('')}</ul></section>`);
      const registros = m.tipo === 'resultado' ? m.historico.map((h) => [h.data, T.valor(h.valor, m.unidade)]) : m.tipo === 'limite' ? m.usos.map((u) => [u.data, T.valor(u.valor, m.unidade), u.id]) : [];
      if (registros.length) partes.push(`<section class="painel"><h2>Registros</h2><ul class="registros">${registros.slice(-12).reverse().map(([d, v, u]) => `<li><span>${D.curta(d)}</span><b>${esc(v)}</b>${u ? `<button type="button" class="b-i" ${acao('uso-tirar', { id: m.id, uso: u })} aria-label="Apagar o registro de ${D.curta(d)}">${ico('fechar')}</button>` : ''}</li>`).join('')}</ul></section>`);
      return `<div class="titulo"><div class="cabeca">${selo(m.area)}<div><h1 tabindex="-1">${esc(m.nome)}</h1><p class="suave">${AREAS[m.area].nome}, ${metas.TIPOS[m.tipo].nome.toLowerCase()}${m.prazo ? `, até ${D.curta(m.prazo)}` : ''}</p></div></div></div>
        ${m.arquivadaEm ? `<div class="painel faixa"><p>Guardada no arquivo em ${D.curta(m.arquivadaEm)}.</p>${botao('Reabrir', 'desarquivar', { id: m.id }, { classe: 'forte' })}</div>` : ''}
        <div class="colunas"><div class="coluna">${partes.join('')}</div><div class="coluna"><section class="painel"><h2>Por que isso importa</h2><p class="obs">${m.porque ? esc(m.porque) : 'Sem porquê escrito. Uma frase aqui ajuda nos dias difíceis.'}</p><h2>Menor próximo passo</h2>${m.passo ? passo(m) : '<p class="obs">Qual é a menor coisa que dá para fazer em 10 minutos?</p>'}</section>
        ${!m.arquivadaEm && app.telas.conselho ? `<section class="painel"><h2>Travou?</h2><div class="linha">${Object.entries(M27.conselhos.LISTA).map(([k, c]) => elo(c.titulo, `conselho/${k}/${m.id}`)).join('')}</div></section>` : ''}
        <section class="painel linha">${m.arquivadaEm ? '' : `<button type="button" class="b" ${acao('focar', { id: m.id, v: m.foco ? 0 : 1 })} aria-pressed="${m.foco}">${ico('alvo')}<span>${m.foco ? 'Em foco' : 'Pôr em foco'}</span></button>${botao('Editar', 'editar-meta', { id: m.id }, { icone: 'editar' })}${botao('Arquivar', 'arquivar', { id: m.id }, { icone: 'arquivo' })}`}${botao('Excluir', 'excluir', { id: m.id }, { icone: 'lixo', classe: 'perigo-t' })}</section></div></div>`;
    }
  }, {
    marcar: (d) => app.fazer('marcação do dia', (e, op) => metas.marcar(e, d.id, d.dia, d.tipo, op.hoje), d.tipo === 'minimo' ? 'Mínimo feito. Conta igual.' : d.tipo ? 'Marcado.' : 'Desmarcado.'),
    etapa: (d) => { const m = metas.achar(loja.estado, d.id); const x = m.etapas.find((k) => k.id === d.etapa); app.fazer('etapa', (e, op) => metas.alternarEtapa(e, d.id, d.etapa, op.hoje), x.feitaEm ? 'Etapa reaberta.' : 'Etapa concluída.'); },
    uso: (d) => app.fazer('registro', (e, op) => metas.registrarUso(e, d.id, Number(d.n), op.hoje), 'Registrado.'),
    'uso-tirar': (d) => app.fazer('registro apagado', (e) => { const m = metas.achar(e, d.id); m.usos = m.usos.filter((u) => u.id !== d.uso); }, 'Registro apagado.'),
    'uso-outro': (d) => pedirNumero(d.id, 'Quanto foi?', 'Registrar', '', (e, n, op) => metas.registrarUso(e, d.id, n, op.hoje), 'Registrado.', (n) => n > 0),
    valor: (d) => pedirNumero(d.id, 'Qual é o valor de hoje?', 'Guardar', metas.achar(loja.estado, d.id).atual, (e, n, op) => metas.registrarValor(e, d.id, n, op.hoje), 'Valor atualizado.', () => true),
    focar: (d) => { if (!app.fazer('foco', (e) => metas.focar(e, d.id, d.v === '1'), app.tela === 'revisao' ? '' : d.v === '1' ? 'Em foco na tela Hoje.' : 'Fora do foco.')) ui.avisar(`O foco cabe em ${metas.MAX_FOCO} metas. Tire uma para pôr esta.`); },
    arquivar: (d) => app.fazer('arquivamento', (e, op) => metas.arquivar(e, d.id, op.hoje), 'Guardada no arquivo, com todo o histórico.'),
    desarquivar: (d) => app.fazer('reabertura', (e, op) => metas.desarquivar(e, d.id, op.hoje), 'De volta às metas ativas.'),
    excluir: (d) => { const m = metas.achar(loja.estado, d.id); confirmar('Excluir esta meta?', `"${m.nome}" sai com todos os registros. Para só tirar do painel e manter o histórico, prefira arquivar. As conquistas dela continuam na parede.`, 'Excluir', () => { app.fazer('exclusão', (e) => metas.excluir(e, d.id), 'Meta excluída.'); app.ir('metas'); }); },
    'nova-meta': () => formulario(null),
    'editar-meta': (d) => formulario(metas.achar(loja.estado, d.id))
  });
  function pedirNumero(id, titulo, rotulo, valor, fazer, aviso, serve) {
    const m = metas.achar(loja.estado, id);
    janela({
      titulo, classe: 'curta', rotulo,
      corpo: `<p class="obs">${esc(m.nome)}</p>${campo(m.unidade ? `Valor (${m.unidade})` : 'Valor', 'n', `<input inputmode="decimal" autocomplete="off" value="${esc(valor === '' ? '' : T.numero(valor))}">`)}`,
      ligar: (el) => { const x = $('#c-n', el); x.focus(); x.select(); },
      enviar: (f, form) => { const n = T.lerNumero(f.n); if (n === null || !serve(n)) { mostrarErros(form, { n: 'Escreva um número, como 250 ou 99,90.' }); return false; } app.fazer('valor', (e, op) => fazer(e, n, op), aviso); return true; }
    });
  }

  /* ---------- Formulário ---------- */
  function formulario(m) {
    const v = m || { tipo: 'resultado', area: filtro.area || 'dinheiro', prazo: `${D.ANO}-12-31`, vezes: 3, periodo: 'semana' };
    const t = (x) => esc(x === undefined ? '' : typeof x === 'number' ? T.numero(x) : x);
    const so = (tipo, html) => (m ? (m.tipo === tipo ? html : '') : `<div class="so-tipo" data-tipo="${tipo}">${html}</div>`);
    const cabeFoco = m ? m.foco || metas.emFoco(loja.estado).length < metas.MAX_FOCO : metas.emFoco(loja.estado).length < metas.MAX_FOCO;
    janela({
      titulo: m ? 'Editar meta' : 'Nova meta', rotulo: m ? 'Salvar' : 'Criar meta',
      corpo: `${m ? '' : escolha('tipo', 'Que tipo de meta é?', Object.entries(metas.TIPOS).map(([k, x]) => [k, x.nome]), v.tipo) + '<p class="dica" id="dica-tipo" aria-live="polite"></p>'}
        ${campo('Nome', 'nome', `<input maxlength="80" autocomplete="off" value="${t(v.nome)}">`)}
        ${campo('Área', 'area', `<select>${opcoes(Object.fromEntries(Object.entries(AREAS).map(([k, a]) => [k, a.nome])), v.area)}</select>`)}
        ${so('resultado', `<div class="grade">${campo('Valor alvo', 'alvo', `<input inputmode="decimal" autocomplete="off" value="${t(v.alvo)}">`)}${m ? '' : campo('Valor de hoje', 'atual', '<input inputmode="decimal" autocomplete="off" placeholder="0">')}${campo('Unidade', 'unidade', `<input maxlength="16" autocomplete="off" placeholder="R$, kg, livros" value="${t(v.unidade)}">`)}</div>`)}
        ${so('habito', `${campo('Vezes por semana', 'vezes', `<select>${opcoes({ 1: '1 vez', 2: '2 vezes', 3: '3 vezes', 4: '4 vezes', 5: '5 vezes', 6: '6 vezes', 7: 'Todo dia' }, v.vezes)}</select>`)}${campo('Versão mínima', 'minimo', `<input maxlength="120" autocomplete="off" placeholder="Treino de 20 minutos" value="${t(v.minimo)}">`, { dica: 'O que ainda conta em um dia difícil. Se ficar vazio, o app sugere uma.' })}`)}
        ${so('projeto', campo('Etapas, uma por linha', 'etapas', `<textarea rows="5" maxlength="6000">${esc((v.etapas || []).map((x) => x.nome).join('\n'))}</textarea>`))}
        ${so('limite', `<div class="grade">${campo('No máximo', 'maximo', `<input inputmode="decimal" autocomplete="off" value="${t(v.maximo)}">`)}${campo('A cada', 'periodo', `<select>${opcoes({ semana: 'Semana', mes: 'Mês' }, v.periodo)}</select>`)}${campo('Unidade', m ? 'unidade' : 'unidadeLimite', `<input maxlength="16" autocomplete="off" placeholder="horas, pedidos, R$" value="${t(v.unidade)}">`)}</div>`)}
        ${campo('Por que isso importa?', 'porque', `<textarea rows="2" maxlength="600">${t(v.porque)}</textarea>`, { dica: 'O app devolve esta frase quando a motivação sumir.' })}
        ${campo('Menor próximo passo', 'passo', `<input maxlength="160" autocomplete="off" value="${t(v.passo)}">`, { dica: 'Algo que caiba em 10 minutos.' })}
        ${campo('Prazo', 'prazo', `<input type="date" value="${t(v.prazo)}">`)}
        <label class="marca"><input type="checkbox" name="foco" value="1"${m && m.foco ? ' checked' : ''}${cabeFoco ? '' : ' disabled'}><span>Pôr em foco na tela Hoje${cabeFoco ? '' : ` (já há ${metas.MAX_FOCO})`}</span></label>`,
      ligar(el) {
        const trocar = () => { const tipo = m ? m.tipo : $('[name="tipo"]:checked', el).value; $$('.so-tipo', el).forEach((x) => { x.hidden = x.dataset.tipo !== tipo; $$('input, select, textarea', x).forEach((c) => { c.disabled = x.hidden; }); }); if (!m) $('#dica-tipo', el).textContent = metas.TIPOS[tipo].dica; };
        el.addEventListener('change', (ev) => { if (ev.target.name === 'tipo') trocar(); });
        trocar();
      },
      enviar(f, form) {
        const tipo = m ? m.tipo : f.tipo;
        if (m && tipo === 'resultado') f.atual = String(m.atual).replace('.', ',');
        if (f.unidadeLimite !== undefined) f.unidade = f.unidadeLimite;
        const { erros, dados } = metas.conferir(f, tipo);
        if (Object.keys(erros).length) { mostrarErros(form, erros); return false; }
        let novo = null;
        app.fazer(m ? 'edição da meta' : 'meta nova', (e, op) => {
          novo = m ? metas.editar(e, m.id, dados) : metas.criar(e, tipo, dados, op.hoje);
          metas.focar(e, novo.id, f.foco === '1');
        }, m ? 'Meta salva.' : 'Meta criada.');
        if (!m && app.tela === 'metas') { filtro.area = ''; app.desenhar(); }
        return true;
      }
    });
  }
  M27.telaMetas = { cartao, cartaoHabito, sequencia };
})();

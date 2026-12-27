/* Meu 2027: revisão da semana em três passos, revisão do mês por área e o histórico das duas. O texto é guardado enquanto se escreve. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, metas, revisoes: R, datas: D, areas: AREAS } = M27;
  const { esc, $, $$, ico, acao, botao, elo, selo, vazio, opcoes, escolha } = ui;

  const nomeSemana = (seg) => `Semana de ${D.curta(seg)} a ${D.curta(D.somar(seg, 6))}`;
  const nome = (r) => (r.tipo === 'semana' ? nomeSemana(r.chave) : D.nomeMes(r.chave).replace(/^./, (c) => c.toUpperCase()));
  const itens = (l, nada) => (l.length ? `<ul class="fatos">${l.map((x) => `<li>${ico('ok')}<span>${esc(x)}</span></li>`).join('')}</ul>` : `<p class="obs">${nada}</p>`);

  app.cartao({
    ordem: 25, lado: 'principal',
    desenhar(e, op) {
      const p = R.pendentes(e, op.hoje);
      return p.length ? `<section class="painel faixa"><p><b>Hora de olhar para trás por 5 minutos.</b></p><div class="linha">${p.map((x) => elo(x.tipo === 'semana' ? 'Revisar a semana' : `Revisar ${D.nomeMes(x.chave).split(' ')[0]}`, `revisao/${x.tipo}/${x.chave}`, { icone: 'revisoes' })).join('')}</div></section>` : '';
    }
  });

  app.registrar('revisoes', {
    titulo: 'Revisões', menu: { nome: 'Revisões', icone: 'revisoes', ordem: 40 },
    desenhar(e, op) {
      const seg = R.semanaDaVez(op.hoje); const mes = R.mesDaVez(op.hoje);
      const porta = (tipo, chave, titulo, texto) => { const r = R.achar(e, tipo, chave); return `<section class="painel"><h2>${titulo}</h2><p class="obs">${texto}</p><div class="linha">${elo(r && r.feitaEm ? 'Rever' : r ? 'Continuar' : 'Começar', `revisao/${tipo}/${chave}`, { classe: r && r.feitaEm ? '' : 'forte' })}${r && r.feitaEm ? `<small>Feita em ${D.curta(r.feitaEm)}</small>` : ''}</div></section>`; };
      const historico = (tipo) => R.feitas(e, tipo).map((r) => `<li><a href="#ver-revisao/${r.tipo}/${r.chave}">${ico('revisoes')}<span><b>${esc(nome(r))}</b><small>${esc((r.tipo === 'semana' ? r.foco || r.avancei : Object.entries(r.areas).filter(([, a]) => a.nota).map(([k, a]) => `${AREAS[k].nome}: ${R.NOTAS[a.nota].toLowerCase()}`).join(', ')).slice(0, 110)) || 'Sem anotações'}</small></span></a></li>`).join('');
      const semanas = historico('semana'); const meses = historico('mes');
      return `<div class="titulo"><h1 tabindex="-1">Revisões</h1></div><div class="colunas">${porta('semana', seg, 'Da semana', `${nomeSemana(seg)}. Três passos, 5 minutos.`)}${porta('mes', mes, 'Do mês', `${D.nomeMes(mes).replace(/^./, (c) => c.toUpperCase())}, área por área.`)}</div>
        <section class="painel"><h2>Histórico</h2>${semanas || meses ? `${meses ? `<h3>Meses</h3><ul class="links">${meses}</ul>` : ''}${semanas ? `<h3>Semanas</h3><ul class="links">${semanas}</ul>` : ''}` : vazio('Seu histórico começa na primeira revisão', 'Daqui a alguns meses, estas páginas contam o seu ano melhor do que a memória.')}</section>`;
    }
  });

  /* ---------- Fazer ---------- */
  const PASSOS = ['O que avancei', 'O que furou e por quê', 'Foco da próxima semana'];
  /** Tira o que está na tela para o rascunho, sem redesenhar. */
  function guardar() {
    const form = $('#revisao');
    if (!form) return;
    const f = new FormData(form); const { tipo, chave } = form.dataset;
    loja.ajustar((e) => {
      const r = R.abrir(e, tipo, chave);
      for (const [k, v] of f) {
        const [campo, x] = k.split('|');
        if (campo === 'motivo') { if (v) r.motivos[x] = v; else delete r.motivos[x]; } else if (campo === 'nota') r.areas[x].nota = Number(v); else if (campo === 'texto') r.areas[x].texto = v; else if (['avancei', 'furou', 'foco'].includes(campo)) r[campo] = v;
      }
    }, { calado: true });
  }
  const area = (nomeCampo, rotulo, valor, linhas = 4) => `<div class="campo"><label for="r-${esc(nomeCampo)}">${esc(rotulo)}</label><textarea id="r-${esc(nomeCampo)}" name="${esc(nomeCampo)}" rows="${linhas}" maxlength="2000">${esc(valor)}</textarea></div>`;

  function semanal(e, r, op) {
    const extras = app.passos.filter((p) => p.existe(e, r.chave, op)); const titulos = [...PASSOS, ...extras.map((p) => p.titulo)];
    const f = R.daSemana(e, r.chave, op.hoje); const n = Math.min(r.passo, titulos.length - 1); const extra = extras[n - PASSOS.length]; const proximo = extras[n + 1 - PASSOS.length];
    const miolo = extra ? '' : [
      () => `${itens(f.avancos, 'Nenhum registro nesta semana. Se algo andou fora do app, escreva abaixo.')}${area('avancei', 'O que mais valeu a pena?', r.avancei)}`,
      () => `${f.furos.length ? `<ul class="furos">${f.furos.map((x) => `<li><div><b>${esc(x.nome)}</b><small>${esc(x.texto)}</small></div><label><span class="so-leitor">Por que ${esc(x.nome)} furou?</span><select name="motivo|${x.id}">${opcoes({ '': 'Por quê?', ...R.MOTIVOS }, r.motivos[x.id] || '')}</select></label></li>`).join('')}</ul>` : '<p class="obs">Nada furou nos seus registros.</p>'}${area('furou', 'O que atrapalhou, e o que ajudaria?', r.furou)}<p class="dica">Aqui é para entender, não para cobrar. Nada disso se soma à próxima semana.</p>`,
      () => { const ativas = metas.ativas(e); return `${ativas.length ? `<fieldset class="focos"><legend>Até ${metas.MAX_FOCO} metas em foco</legend>${ativas.map((m) => `<button type="button" class="b" ${acao('focar', { id: m.id, v: m.foco ? 0 : 1 })} aria-pressed="${m.foco}">${selo(m.area)}<span>${esc(m.nome)}</span></button>`).join('')}</fieldset>` : ''}${area('foco', 'Uma frase para guiar a próxima semana', r.foco, 3)}`; }
    ][n]();
    return `<div class="fluxo largo"><div class="passos" role="progressbar" aria-label="Progresso da revisão" aria-valuemin="0" aria-valuemax="${titulos.length}" aria-valuenow="${n}">${titulos.map((_, k) => `<i class="${k < n ? 'feito' : k === n ? 'aqui' : ''}"></i>`).join('')}</div><p class="conta">${nomeSemana(r.chave)}</p><h1 tabindex="-1">${titulos[n]}</h1>
      <form id="revisao" data-tipo="semana" data-chave="${r.chave}"${extra ? '' : ' class="painel"'}>${miolo}</form>${extra ? extra.desenhar(e, r.chave, op) : ''}
      <div class="linha">${n < 2 ? botao('Continuar', 'revisao-passo', { n: n + 1 }, { classe: 'forte grande' }) : botao('Concluir revisão', 'revisao-fim', {}, { classe: 'forte grande', icone: 'ok' }) + (proximo ? botao(proximo.convite, 'revisao-passo', { n: n + 1 }, { classe: 'grande' }) : '')}${n ? botao('Voltar', 'revisao-passo', { n: n - 1 }, { classe: 'sutil', icone: 'voltar' }) : elo('Sair', 'revisoes', { classe: 'sutil', icone: 'voltar' })}</div></div>`;
  }
  function mensal(e, r, op) {
    return `<div class="fluxo largo"><h1 tabindex="-1">Revisão de ${D.nomeMes(r.chave)}</h1><p class="obs">Passe só pelas áreas que importaram. As outras podem ficar em branco.</p>
      <form id="revisao" data-tipo="mes" data-chave="${r.chave}">${Object.entries(AREAS).map(([k, a]) => {
        const f = R.doMes(e, r.chave, k, op.hoje);
        return `<section class="painel area-mes" data-cor="${a.cor}"><h2>${selo(k)}${a.nome}</h2>${f.avancos.length ? itens(f.avancos, '') : ''}${f.furos.length ? `<p class="dica">${esc(f.furos.map((x) => `${x.nome}: ${x.texto}`).join('. '))}.</p>` : ''}${escolha(`nota|${k}`, `Como foi ${a.nome}?`, Object.entries(R.NOTAS), r.areas[k].nota)}${area(`texto|${k}`, 'Uma anotação', r.areas[k].texto, 2)}</section>`;
      }).join('')}</form><div class="linha">${botao('Concluir revisão', 'revisao-fim', {}, { classe: 'forte grande', icone: 'ok' })}${elo('Sair', 'revisoes', { classe: 'sutil', icone: 'voltar' })}</div></div>`;
  }
  const naoAchei = () => ui.telaVazia('Não achei essa revisão', 'O endereço pode estar errado.', elo('Ver as revisões', 'revisoes'));
  /** Rascunho para desenhar sem gravar nada antes de a pessoa escrever. */
  const rascunho = (e, tipo, chave) => R.achar(e, tipo, chave) || R.abrir({ revisoes: [] }, tipo, chave);
  app.registrar('revisao', {
    titulo: 'Revisão', sob: 'revisoes',
    desenhar(e, op, [tipo, chave]) { const r = rascunho(e, tipo, chave); return r ? (tipo === 'semana' ? semanal : mensal)(e, r, op) : naoAchei(); },
    ligar(el) { const f = $('#revisao', el); if (f) { f.addEventListener('input', guardar); f.addEventListener('submit', (ev) => ev.preventDefault()); } }
  }, {
    'revisao-passo': (d) => { guardar(); const [, chave] = app.param; loja.ajustar((e) => { R.abrir(e, 'semana', chave).passo = Number(d.n); }, { calado: true }); app.desenhar({ focar: true }); },
    'revisao-fim': () => {
      guardar();
      const [tipo, chave] = app.param;
      app.fazer('revisão concluída', (e, op) => { const r = R.abrir(e, tipo, chave); r.feitaEm = op.hoje; if (tipo === 'semana') r.passo = 0; }, 'Revisão guardada no histórico.');
      app.ir('revisoes');
    }
  });

  /* ---------- Consultar ---------- */
  app.registrar('ver-revisao', {
    titulo: 'Revisão', sob: 'revisoes',
    desenhar(e, op, [tipo, chave]) {
      const r = R.achar(e, tipo, chave);
      if (!r) return naoAchei();
      const bloco = (t, x) => `<h2>${t}</h2><p class="obs">${x ? esc(x) : 'Sem anotações.'}</p>`;
      let corpo;
      if (tipo === 'semana') {
        const f = R.daSemana(e, chave, op.hoje);
        const motivos = Object.entries(r.motivos).map(([id, v]) => { const m = metas.achar(e, id); return m && `${m.nome}: ${R.MOTIVOS[v].toLowerCase()}`; }).filter(Boolean);
        corpo = `<section class="painel"><h2>Avanços</h2>${itens(f.avancos, 'Sem registros.')}${r.avancei ? `<p class="obs">${esc(r.avancei)}</p>` : ''}</section><section class="painel"><h2>Furos</h2>${motivos.length ? itens(motivos, '') : ''}<p class="obs">${r.furou ? esc(r.furou) : motivos.length ? '' : 'Sem anotações.'}</p></section><section class="painel">${bloco('Foco escolhido', r.foco)}</section>${app.passos.filter((p) => p.existe(e, chave, op)).map((p) => p.resumo(e, chave, op)).join('')}`;
      } else {
        const com = Object.entries(r.areas).filter(([, a]) => a.nota || a.texto);
        corpo = com.length ? com.map(([k, a]) => `<section class="painel area-mes" data-cor="${AREAS[k].cor}"><h2>${selo(k)}${AREAS[k].nome}${a.nota ? ` <small>${R.NOTAS[a.nota]}</small>` : ''}</h2><p class="obs">${a.texto ? esc(a.texto) : 'Sem anotações.'}</p></section>`).join('') : '<p class="obs">Sem anotações neste mês.</p>';
      }
      return `<div class="fluxo largo"><h1 tabindex="-1">${esc(nome(r))}</h1>${corpo}<div class="linha">${elo('Editar', `revisao/${tipo}/${chave}`, { icone: 'editar' })}${elo('Voltar', 'revisoes', { classe: 'sutil', icone: 'voltar' })}</div></div>`;
    }
  });
})();

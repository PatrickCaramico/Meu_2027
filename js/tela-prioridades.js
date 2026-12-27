/* Meu 2027: a matriz de prioridades na tela, o cartão em Hoje e a janela de cada item. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, prioridades: P, metas, datas: D, texto: T } = M27;
  const { esc, $, ico, acao, botao, elo, vazio, opcoes, escolha, campo, janela, mostrarErros } = ui;
  const NADA = { fazer: 'Nada com pressa. Bom sinal.', agendar: 'O que importa a longo prazo mora aqui.', encurtar: 'Nada para encurtar.', soltar: 'Nada para soltar.' };

  const prazo = (p, hoje) => (!p.data ? '' : p.data < hoje ? `a data era ${D.relativa(p.data, hoje)}, ainda importa?` : `para ${D.relativa(p.data, hoje)}`);
  function item(e, p, op, { triar = false } = {}) {
    const m = p.meta && metas.achar(e, p.meta);
    const notas = [m && `da meta ${m.nome}`, prazo(p, op.hoje)].filter(Boolean).map((x) => x.replace(/^./, (c) => c.toUpperCase())).join('. ');
    return `<li class="prio"><button type="button" class="b-i" ${acao('prio-fechar', { id: p.id, como: 'feita' })} aria-label="Concluir: ${esc(p.nome)}"><span class="caixa"></span></button>
      <button type="button" class="prio-nome" ${acao('prio-editar', { id: p.id })}><span class="so-leitor">Editar: </span><b>${esc(p.nome)}</b>${notas ? `<small>${esc(notas)}</small>` : ''}</button>
      ${p.lugar === 'soltar' ? botao('Soltar', 'prio-fechar', { id: p.id, como: 'solta' }, { extra: `aria-label="Soltar: ${esc(p.nome)}"` }) : ''}
      ${triar ? `<div class="linha triar" role="group" aria-label="Onde fica: ${esc(p.nome)}">${Object.entries(P.LUGARES).map(([l, x]) => botao(x.nome, 'prio-mover', { id: p.id, lugar: l })).join('')}</div>` : ''}</li>`;
  }

  /* ---------- Hoje ---------- */
  app.cartao({
    ordem: 17, lado: 'principal',
    desenhar(e, op) {
      const agora = P.em(e, 'fazer', op.hoje); const caixa = P.em(e, '', op.hoje).length;
      if (!P.abertas(e).length) return `<section class="painel"><h2>Prioridades</h2><p class="obs">${e.prioridades.length ? 'Nada em aberto. Se algo aparecer, anote e decida depois.' : 'Muita coisa na cabeça? Anote tudo e separe o que importa do que só tem pressa.'}</p><div class="linha">${elo('Anotar', 'prioridades', { icone: 'mais' })}</div></section>`;
      return `<section class="painel"><h2>Prioridades${agora.length ? ` <small>${Math.min(agora.length, P.NA_TELA_HOJE)} de ${agora.length} para agora</small>` : ''}</h2>${agora.length ? `<ul class="prios">${agora.slice(0, P.NA_TELA_HOJE).map((p) => item(e, p, op)).join('')}</ul>` : '<p class="obs">Nada com pressa hoje. Dá para cuidar do que importa.</p>'}<div class="linha">${elo('Ver a matriz', 'prioridades', { icone: 'matriz' })}${caixa ? `<small>${T.plural(caixa, 'item espera', 'itens esperam')} um lugar</small>` : ''}</div></section>`;
    }
  });

  /* ---------- Matriz ---------- */
  function quadrante(e, l, op) {
    const x = P.LUGARES[l]; const lista = P.em(e, l, op.hoje);
    return `<section class="painel quadrante" data-lugar="${l}"><div><h2>${x.nome}${lista.length ? ` <small>${lista.length}</small>` : ''}</h2><small>${x.quando}</small></div>${lista.length ? `<ul class="prios">${lista.map((p) => item(e, p, op)).join('')}</ul>` : `<p class="obs">${NADA[l]}</p>`}
      ${l === 'fazer' && lista.length > P.CHEIO ? '<p class="dica">Tem bastante coisa aqui. Escolha três para hoje e dê uma data ao resto.</p>' : ''}</section>`;
  }
  app.registrar('prioridades', {
    titulo: 'Prioridades', menu: { nome: 'Prioridades', icone: 'matriz', ordem: 35 },
    desenhar(e, op) {
      const caixa = P.em(e, '', op.hoje); const passos = P.passosDasMetas(e).slice(0, 5); const fechadas = P.fechadas(e);
      return `<div class="titulo"><h1 tabindex="-1">Prioridades</h1></div>
        <section class="painel"><form id="anotar"><label for="anotar-nome"><b>O que está na sua cabeça?</b></label><div class="anotar"><input id="anotar-nome" name="nome" maxlength="160" autocomplete="off" enterkeyhint="done"><button type="submit" class="b forte">${ico('mais')}<span>Anotar</span></button></div></form>
        ${caixa.length ? `<h2>Onde fica cada um? <small>${caixa.length}</small></h2><ul class="prios">${caixa.map((p) => item(e, p, op, { triar: true })).join('')}</ul>` : ''}
        ${passos.length ? `<details${P.abertas(e).length ? '' : ' open'}><summary>Trazer um próximo passo das metas</summary><div class="linha">${passos.map((x) => botao(x.nome, 'prio-trazer', { meta: x.meta.id }, { icone: 'mais', extra: `title="${esc(x.meta.nome)}"` })).join('')}</div></details>` : ''}</section>
        ${P.abertas(e).length > caixa.length ? `<div class="matriz">${Object.keys(P.LUGARES).map((l) => quadrante(e, l, op)).join('')}</div>` : caixa.length ? '' : `<section class="painel">${vazio(e.prioridades.length ? 'Tudo resolvido' : 'A cabeça cheia cabe aqui', e.prioridades.length ? 'Nada em aberto por enquanto. Aproveite.' : 'Anote uma coisa por vez, sem pensar em ordem. Depois, um toque diz se ela é para agora, para uma data, para encurtar ou para soltar.')}</section>`}
        ${fechadas.length ? `<details class="painel"><summary>Feitas e soltas (${fechadas.length})</summary><ul class="registros-t">${fechadas.slice(0, 30).map((p) => `<li><button type="button" ${acao('prio-reabrir', { id: p.id })}><span><b>${esc(p.nome)}</b><small>${p.situacao === 'feita' ? 'Feita' : 'Solta'} em ${D.curta(p.fechadaEm)}</small></span><span class="ver">Reabrir</span></button></li>`).join('')}</ul></details>` : ''}`;
    },
    ligar(el) {
      $('#anotar', el).addEventListener('submit', (ev) => {
        ev.preventDefault();
        const nome = $('#anotar-nome').value;
        if (nome.trim()) app.fazer('anotação', (e, op) => P.criar(e, { nome }, op.hoje)); // sem aviso: a lista logo abaixo já mostra
        $('#anotar-nome').focus();
      });
    }
  }, {
    'prio-mover': ({ id, lugar }) => app.fazer('lugar da prioridade', (e) => P.mover(e, id, lugar), `Foi para ${P.LUGARES[lugar].nome}.${lugar === 'agendar' ? ' Toque nela para pôr a data.' : ''}`),
    'prio-fechar': ({ id, como }) => app.fazer(como === 'feita' ? 'prioridade feita' : 'prioridade solta', (e, op) => P.fechar(e, id, como, op.hoje), como === 'feita' ? 'Feita.' : 'Solta. Uma coisa a menos para carregar.'),
    'prio-reabrir': ({ id }) => app.fazer('reabertura', (e) => P.reabrir(e, id), 'De volta à matriz.'),
    'prio-trazer': ({ meta }) => app.fazer('passo da meta', (e, op) => P.trazer(e, meta, op.hoje), 'Entrou em Dar uma data. Toque nela para escolher quando.'),
    'prio-excluir': ({ id }) => { ui.fecharJanela(); app.fazer('exclusão da prioridade', (e) => P.excluir(e, id), 'Excluída.'); },
    'prio-editar': ({ id }) => {
      const e = loja.estado; const p = P.achar(e, id);
      if (!p) return;
      const lista = Object.fromEntries(e.metas.filter((m) => !m.arquivadaEm || m.id === p.meta).map((m) => [m.id, m.nome]));
      janela({
        titulo: 'Editar prioridade',
        corpo: `${campo('O que é', 'nome', `<input maxlength="160" autocomplete="off" value="${esc(p.nome)}">`)}${escolha('lugar', 'Onde fica', [...Object.entries(P.LUGARES).map(([k, x]) => [k, `${x.nome}: ${x.quando.toLowerCase()}`]), ['', 'Decidir depois']], p.lugar, 'em-lista')}
          ${campo('Data', 'data', `<input type="date" value="${p.data}">`, { dica: 'Opcional. O que importa passa para Fazer agora dois dias antes. O app não manda notificação.' })}${Object.keys(lista).length ? campo('Faz parte de uma meta?', 'meta', `<select>${opcoes({ '': 'Nenhuma', ...lista }, p.meta)}</select>`) : ''}`,
        rodape: botao('Excluir', 'prio-excluir', { id }, { icone: 'lixo', classe: 'perigo-t' }),
        enviar: (f, form) => { const { erros } = P.conferir(f); mostrarErros(form, erros); return !Object.keys(erros).length && !!app.fazer('edição da prioridade', (x) => P.editar(x, id, f), 'Prioridade salva.'); }
      });
    }
  });
})();

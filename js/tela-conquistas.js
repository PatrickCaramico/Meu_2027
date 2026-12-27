/* Meu 2027: a parede de conquistas e a carta para dezembro. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, conquistas: Q, datas: D, areas: AREAS, texto: T } = M27;
  const { esc, $, ico, acao, botao, elo, selo, vazio, opcoes, campo, janela, mostrarErros } = ui;
  const DEZEMBRO = `${D.ANO}-12-01`;

  // Toda mudança com aviso confere se um marco novo foi alcançado.
  app.depois.push((e, op) => { const n = Q.conferir(e, op.hoje); return n.length ? [`Na parede: ${T.lista(n.slice(0, 2).map((x) => x.titulo.toLowerCase()))}.`] : []; });

  app.cartao({
    ordem: 70, lado: 'lateral',
    desenhar(e, op) {
      const chegou = op.hoje >= DEZEMBRO && e.carta.texto;
      const ultimas = Q.visiveis(e).slice(0, 3);
      return `${chegou ? `<section class="painel faixa"><p><b>Dezembro chegou, e há uma carta sua esperando.</b></p>${elo('Ler a carta', 'carta', { classe: 'forte', icone: 'carta' })}</section>` : ''}${ultimas.length ? `<section class="painel"><h2>Últimas conquistas</h2><ul class="registros">${ultimas.map((c) => `<li><span>${D.curta(c.data)}</span><b>${esc(c.titulo)}</b></li>`).join('')}</ul></section>` : ''}`;
    }
  });
  app.registrar('conquistas', {
    titulo: 'Conquistas', menu: { nome: 'Conquistas', icone: 'conquistas', ordem: 50 },
    desenhar(e) {
      const l = Q.visiveis(e);
      return `<div class="titulo"><h1 tabindex="-1">Parede de conquistas</h1>${l.length ? botao('Adicionar', 'conquista-nova', {}, { icone: 'mais' }) : ''}</div>
        <section class="painel faixa carta-porta"><p>${ico('carta')}<span><b>Carta para dezembro de 2027</b><small>${e.carta.texto ? `Escrita, com a última mudança em ${D.curta(e.carta.em)}` : 'Escreva hoje para quem você vai ser no fim do ano.'}</small></span></p>${elo(e.carta.texto ? 'Abrir' : 'Escrever', 'carta', { classe: e.carta.texto ? '' : 'forte' })}</section>
        ${l.length ? `<p class="obs">${Q.resumo(l.length)}. O que entra aqui não se perde.</p><ul class="parede">${l.map((c) => `<li data-cor="${c.area ? AREAS[c.area].cor : 'roxo'}">${c.area ? selo(c.area) : `<span class="selo">${ico('conquistas')}</span>`}<h2>${esc(c.titulo)}</h2>${c.detalhe ? `<p>${esc(c.detalhe)}</p>` : ''}<small>${D.curta(c.data)}</small><button type="button" class="b-i" ${acao('conquista-tirar', { id: c.id })} aria-label="Tirar da parede: ${esc(c.titulo)}${c.detalhe ? `, ${esc(c.detalhe)}` : ''}">${ico('fechar')}</button></li>`).join('')}</ul>`
          : vazio('A parede está esperando a primeira', 'Marcos das metas entram sozinhos: a primeira vez, metade do caminho, uma volta depois de um furo. Você também pode pendurar as suas.', botao('Adicionar uma conquista', 'conquista-nova', {}, { icone: 'mais', classe: 'forte' }), '<div class="quadros" aria-hidden="true"><i></i><i></i><i></i></div>')}`;
    }
  }, {
    'conquista-nova': () => janela({
      titulo: 'Nova conquista', rotulo: 'Pendurar', classe: 'curta',
      corpo: `${campo('O que você conquistou?', 'titulo', '<input maxlength="120" autocomplete="off">')}${campo('Área', 'area', `<select>${opcoes({ '': 'Nenhuma', ...Object.fromEntries(Object.entries(AREAS).map(([k, a]) => [k, a.nome])) }, '')}</select>`)}${campo('Quando', 'quando', `<input type="date" value="${loja.op().hoje}" max="${loja.op().hoje}">`)}`,
      enviar: (f, form) => { if (!f.titulo.trim()) { mostrarErros(form, { titulo: 'Escreva a conquista.' }); return false; } app.fazer('conquista', (e, op) => !!Q.criar(e, f, op.hoje), 'Na parede.'); return true; }
    }),
    'conquista-tirar': (d) => ui.confirmar('Tirar da parede?', 'A conquista some da parede. A meta e os registros dela continuam.', 'Tirar', () => app.fazer('conquista tirada', (e) => Q.tirar(e, d.id), 'Fora da parede.'))
  });

  app.registrar('carta', {
    titulo: 'Carta', sob: 'conquistas',
    desenhar(e, op) {
      const falta = D.dif(op.hoje, DEZEMBRO);
      return `<div class="fluxo largo"><h1 tabindex="-1" id="carta-t">Para quem eu vou ser em dezembro de 2027</h1><p class="obs">${falta > 0 ? `Dezembro chega em ${T.plural(falta, 'dia', 'dias')}. Até lá, mude o que quiser.` : 'Dezembro chegou. Leia com calma, e responda se quiser.'}</p>
        <textarea class="papel" id="carta" rows="16" maxlength="20000" aria-labelledby="carta-t" placeholder="O que você espera ter vivido? Do que quer se lembrar? O que diria em um dia difícil?">${esc(e.carta.texto)}</textarea>
        <p class="dica" id="carta-estado" role="status">Guarda sozinha enquanto você escreve, só neste aparelho.</p><div class="linha">${elo('Voltar', 'conquistas', { classe: 'sutil', icone: 'voltar' })}</div></div>`;
    },
    ligar(el) {
      $('#carta', el).addEventListener('input', (ev) => { loja.ajustar((e, op) => { e.carta = { texto: ev.target.value, em: op.hoje }; }, { calado: true }); $('#carta-estado', el).textContent = 'Guardada.'; });
    }
  });
})();

/* Meu 2027: a abertura. Uma pergunta por tela, com progresso; tudo pode ficar para depois. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui: { esc, botao, janela, comDesfazer }, app, loja, metas, abertura: { PERGUNTAS } } = M27;
  const CHAVES = Object.keys(PERGUNTAS);
  const guardar = () => { const t = M27.ui.$('#resposta'); if (t) loja.ajustar((e) => { e.abertura[t.name] = t.value.trim(); }, { calado: true }); };
  const passar = (passo) => { loja.ajustar((e) => { e.abertura.passo = passo; }, { calado: true }); app.desenhar({ focar: true }); };
  const terminar = () => { loja.ajustar((e) => { e.abertura.feita = true; }, { calado: true }); if (location.hash) app.ir('hoje'); else app.desenhar({ focar: true }); };

  app.registrar('abertura', {
    titulo: 'Boas-vindas',
    desenhar(e) {
      const { passo } = e.abertura;
      const progresso = `<div class="passos" role="progressbar" aria-label="Progresso da abertura" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${passo}" aria-valuetext="${passo < 3 ? `Pergunta ${passo + 1} de 3` : 'Perguntas concluídas'}">${CHAVES.map((k, n) => `<i class="${n < passo ? 'feito' : n === passo ? 'aqui' : ''}"></i>`).join('')}</div>`;
      if (passo >= 3) return `<div class="abertura">${progresso}<h1 tabindex="-1">Seu painel está pronto</h1>
        <p class="obs">${CHAVES.some((k) => e.abertura[k]) ? 'Suas respostas ficam na tela Hoje, para lembrar do porquê.' : 'As perguntas esperam por você na tela Hoje.'} Tudo fica só neste aparelho.</p>
        <div class="pilha">${botao('Começar do zero', 'abertura-fim', {}, { classe: 'forte grande' })}${botao('Ver com metas de exemplo', 'abertura-exemplos', {}, { classe: 'grande' })}${botao('Voltar', 'abertura-passo', { n: 2 }, { classe: 'sutil', icone: 'voltar' })}</div>
        <p class="dica">Os exemplos são genéricos e saem com um toque.</p></div>`;
      const chave = CHAVES[passo]; const p = PERGUNTAS[chave];
      return `<div class="abertura">${progresso}<p class="conta">Pergunta ${passo + 1} de 3</p><h1 tabindex="-1" id="pergunta">${esc(p.texto)}</h1>
        <textarea id="resposta" name="${chave}" rows="5" maxlength="1000" aria-labelledby="pergunta" placeholder="${esc(p.exemplo)}">${esc(e.abertura[chave])}</textarea>
        <div class="pilha">${botao('Continuar', 'abertura-seguir', {}, { classe: 'forte grande' })}${botao('Responder depois', 'abertura-pular', {}, { classe: 'grande' })}</div>
        <div class="linha entre">${passo ? botao('Voltar', 'abertura-passo', { n: passo - 1 }, { classe: 'sutil', icone: 'voltar' }) : '<span></span>'}${botao('Pular a abertura', 'abertura-passo', { n: 3 }, { classe: 'sutil' })}</div></div>`;
    },
    ligar(el) { const t = M27.ui.$('#resposta', el); if (t) t.addEventListener('input', guardar); }
  }, {
    'abertura-seguir': () => { guardar(); passar(loja.estado.abertura.passo + 1); },
    'abertura-pular': () => passar(loja.estado.abertura.passo + 1),
    'abertura-passo': (d) => { guardar(); passar(Number(d.n)); },
    'abertura-fim': terminar,
    'abertura-exemplos': () => { loja.ajustar((e, op) => metas.criarExemplos(e, op.hoje), { calado: true }); terminar(); },
    responder: (d) => janela({
      titulo: PERGUNTAS[d.k].texto,
      corpo: `<div class="campo"><label for="c-resposta" class="so-leitor">Sua resposta</label><textarea id="c-resposta" name="t" rows="6" maxlength="1000" placeholder="${esc(PERGUNTAS[d.k].exemplo)}">${esc(loja.estado.abertura[d.k])}</textarea></div>`,
      enviar: (f) => { loja.mudar('resposta', (e) => { e.abertura[d.k] = f.t.trim(); }); comDesfazer('Resposta guardada.'); }
    })
  });

  app.cartao({
    ordem: 80, lado: 'lateral',
    desenhar: (e) => `<section class="painel respostas"><h2>O que move o seu 2027</h2><dl>${CHAVES.map((k) => `<div><dt>${esc(PERGUNTAS[k].curta)}</dt><dd>${e.abertura[k] ? esc(e.abertura[k]) : '<span class="suave">Ainda sem resposta.</span>'}<br>${botao(e.abertura[k] ? 'Editar' : 'Responder', 'responder', { k }, { classe: 'sutil', extra: `aria-label="${e.abertura[k] ? 'Editar' : 'Responder'}: ${esc(PERGUNTAS[k].texto)}"` })}</dd></div>`).join('')}</dl></section>`
  });
})();

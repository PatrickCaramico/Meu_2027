/* Meu 2027: tema, backup, instalação e apagar tudo. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui, app, loja, backup: B, datas: D, texto: T } = M27;
  const { $, botao, escolha, janela, avisar, confirmar } = ui;

  function exportar() {
    const { hoje } = loja.op();
    loja.ajustar((e) => { e.config.backupEm = hoje; });
    ui.baixar(`meu-2027-backup-${hoje}.json`, B.exportar(loja.estado), 'application/json');
    avisar('Backup baixado. Guarde em um lugar fora deste aparelho.');
  }
  async function importar(arquivo) {
    if (!arquivo) return;
    if (arquivo.size > 20e6) { avisar('Este arquivo é grande demais para ser um backup do Meu 2027.'); return; }
    const { hoje } = loja.op();
    const r = B.ler(await arquivo.text(), hoje);
    if (r.erro) { avisar(r.erro, [], 9000); return; }
    const s = r.resumo;
    const antigo = B.maisAntigo(r.estado, loja.estado);
    const temAqui = loja.estado.metas.length || loja.estado.revisoes.length || loja.estado.carta.texto || loja.estado.prioridades.length || loja.estado.comeca.sessoes.length || loja.estado.comeca.avulsas.length || M27.tempo.temRegistro(loja.estado);
    janela({
      titulo: 'Restaurar backup', rotulo: 'Restaurar',
      corpo: `<p>${s.exportadoEm ? `Backup de ${D.curta(s.exportadoEm)}` : 'Backup sem data'}, com ${T.lista([T.plural(s.metas, 'meta', 'metas'), T.plural(s.revisoes, 'revisão', 'revisões'), T.plural(s.conquistas, 'conquista', 'conquistas'), ...(s.tempos ? [T.plural(s.tempos, 'registro de tempo', 'registros de tempo')] : []), ...(s.prioridades ? [T.plural(s.prioridades, 'prioridade', 'prioridades')] : []), ...(s.partidas ? [T.plural(s.partidas, 'partida do Começa Aí!', 'partidas do Começa Aí!')] : [])])}.</p>
        ${s.descartadas ? `<p class="alerta">${T.plural(s.descartadas, 'meta estava', 'metas estavam')} com dados inválidos e não ${s.descartadas === 1 ? 'entra' : 'entram'}.</p>` : ''}
        ${temAqui && antigo ? '<p class="alerta">Este backup é mais antigo do que o que está neste aparelho. Substituir tudo faz você perder o que mudou depois dele.</p>' : ''}
        ${escolha('modo', 'O que fazer com ele?', [['juntar', 'Acrescentar só o que falta aqui'], ['trocar', 'Substituir tudo o que está aqui']], temAqui ? 'juntar' : 'trocar', 'em-lista')}<p class="dica">Dá para desfazer logo depois, enquanto o app estiver aberto.</p>`,
      enviar: (f) => { loja.trocar('restauração do backup', B.aplicar(loja.estado, r.estado, f.modo, hoje)); ui.comDesfazer('Backup restaurado.'); }
    });
  }
  app.cartao({
    ordem: 90, lado: 'lateral',
    desenhar: (e, op) => (B.vencido(e, op.hoje) ? `<section class="painel faixa"><p><b>${e.config.backupEm ? `Seu último backup é de ${D.curta(e.config.backupEm)}.` : 'Você ainda não tem um backup.'}</b> Se os dados do navegador forem apagados, só ele traz tudo de volta.</p>${botao('Baixar backup', 'exportar', {}, { icone: 'baixar' })}</section>` : '')
  });
  app.registrar('ajustes', {
    titulo: 'Ajustes',
    desenhar(e) {
      const standalone = matchMedia('(display-mode: standalone)').matches;
      return `<div class="titulo"><h1 tabindex="-1">Ajustes</h1></div><div class="colunas"><div class="coluna">
        <section class="painel" id="temas">${escolha('tema', 'Tema', [['escuro', 'Escuro'], ['claro', 'Claro'], ['sistema', 'Do sistema']], e.config.tema)}</section>
        <section class="painel"><h2>Backup</h2><p class="alerta">Seus dados ficam só neste navegador. Limpar os dados dele, trocar de celular ou desinstalar o app apaga tudo.</p><p class="obs">${e.config.backupEm ? `Último backup baixado em ${D.curta(e.config.backupEm)}.` : 'Nenhum backup baixado ainda.'} O arquivo não é cifrado: quem abrir consegue ler suas metas, prioridades, registros de tempo, partidas, revisões e a carta.</p><div class="linha">${botao('Baixar backup', 'exportar', {}, { icone: 'baixar', classe: 'forte' })}<label class="b">${ui.ico('subir')}<span>Restaurar backup</span><input class="so-leitor" type="file" id="arquivo" accept=".json,application/json"></label></div></section></div>
        <div class="coluna"><section class="painel"><h2>Usar como aplicativo</h2>${standalone ? '<p class="obs">Já está instalado e funciona sem internet.</p>' : app.instalar ? `<p class="obs">Abre em tela cheia e funciona sem internet.</p><div class="linha">${botao('Instalar', 'instalar', {}, { icone: 'baixar' })}</div>` : '<p class="obs">No Android, abra o menu do Chrome e toque em Instalar app. No iPhone, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p>'}</section>
        <section class="painel"><h2>Sobre</h2><p class="obs">Meu 2027, versão ${M27.modelo.VERSAO_APP}. Sem conta, sem servidor e sem rastreio: nada sai deste aparelho.</p><div class="linha">${botao('O que mudou', 'versoes', {})}<a class="b sutil" href="https://github.com/PatrickCaramico/Meu_2027" target="_blank" rel="noopener">Código no GitHub</a></div></section>
        <section class="painel"><h2>Recomeçar</h2><div class="linha">${e.metas.some((m) => m.exemplo) ? botao('Remover exemplos', 'sem-exemplos', {}) : ''}${botao('Apagar tudo', 'apagar-tudo', {}, { icone: 'lixo', classe: 'perigo-t' })}</div></section></div></div>`;
    },
    ligar(el) {
      $('#temas', el).addEventListener('change', (ev) => loja.ajustar((e) => { e.config.tema = ev.target.value; }));
      $('#arquivo', el).addEventListener('change', (ev) => { const [a] = ev.target.files; ev.target.value = ''; importar(a); });
    }
  }, {
    exportar,
    instalar: async () => { const p = app.instalar; if (!p) return; p.prompt(); await p.userChoice; app.instalar = null; app.desenhar(); },
    'apagar-tudo': () => confirmar('Apagar tudo deste aparelho?', `${T.plural(loja.estado.metas.length, 'meta', 'metas')}, prioridades, registros de tempo, partidas e XP, revisões, conquistas, respostas e a carta somem de vez. Não dá para desfazer. Baixe um backup antes, se tiver dúvida.`, 'Apagar tudo', () => { loja.apagarTudo(); app.ir('hoje'); avisar('Tudo apagado.'); })
  });
})();

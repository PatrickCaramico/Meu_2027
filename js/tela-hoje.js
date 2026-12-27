/* Meu 2027: a tela de todo dia. Ela só organiza os blocos; cada módulo registra o seu com app.cartao. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { ui: { esc, botao, elo, vazio }, app, metas, datas: D, texto: T, telaMetas } = M27;

  /** O ano em doze arcos, um por mês. O que já passou acende, do ciano ao roxo. */
  function anel(hoje) {
    const p = D.progressoDoAno(hoje);
    const R = 84; const volta = 2 * Math.PI * R; const folga = 5;
    let andado = 0;
    const arcos = D.MESES.map((_, k) => {
      const dias = Number(D.fimDoMes(`${D.ANO}-${String(k + 1).padStart(2, '0')}`).slice(8));
      const tam = (dias / p.total) * volta - folga; const inicio = (andado / p.total) * volta + folga / 2;
      const cheio = Math.min(1, Math.max(0, (p.dia - andado) / dias));
      andado += dias;
      const arco = (classe, n) => `<circle class="${classe}" cx="100" cy="100" r="${R}" stroke-dasharray="${n.toFixed(2)} ${(volta - n).toFixed(2)}" stroke-dashoffset="${(-inicio).toFixed(2)}" style="--k:${Math.round((k / 11) * 100)}%"/>`;
      return arco('trilho', tam) + (cheio ? arco('luz', tam * cheio) : '');
    }).join('');
    const [numero, rotulo] = p.fase === 'antes' ? [p.faltam, p.faltam === 1 ? 'dia para 2027' : 'dias para 2027'] : p.fase === 'depois' ? ['365', 'dias vividos'] : p.restam ? [p.restam, p.restam === 1 ? 'dia restante' : 'dias restantes'] : ['0', 'último dia do ano'];
    return `<div class="anel" role="img" aria-label="${numero} ${rotulo}${p.fase === 'durante' ? `. Dia ${p.dia} de ${p.total}` : ''}"><svg viewBox="0 0 200 200" aria-hidden="true">${arcos}</svg><p aria-hidden="true"><b>${numero}</b><span>${rotulo}</span></p></div>`;
  }
  function frase(hoje) {
    const p = D.progressoDoAno(hoje);
    if (p.fase === 'antes') return 'O ano ainda não começou. É a hora certa para preparar o terreno.';
    if (p.fase === 'depois') return '2027 ficou para trás. Veja na parede o que você construiu.';
    return `Dia ${p.dia} de ${p.total}. ${Math.floor(p.fracao * 100)}% do ano já foi vivido.`;
  }

  app.cartao({ ordem: 10, lado: 'topo', desenhar: (e, op) => `<section class="ano">${anel(op.hoje)}<div><h1 tabindex="-1">${esc(D.longa(op.hoje).replace(/^./, (c) => c.toUpperCase()))}</h1><p class="obs">${frase(op.hoje)}</p></div></section>` });
  app.cartao({
    ordem: 30, lado: 'principal',
    desenhar(e, op) {
      const foco = metas.emFoco(e).filter((m) => m.tipo !== 'habito'); // hábito em foco já aparece logo abaixo, no topo da lista
      const total = metas.emFoco(e).length;
      if (!metas.ativas(e).length) return `<section class="painel">${vazio('Seu painel começa com uma meta', 'Escolha uma coisa que faria diferença em 2027 e o menor passo para começar.', botao('Criar a primeira meta', 'nova-meta', {}, { icone: 'mais', classe: 'forte' }) + botao('Ver exemplos', 'exemplos', {}))}</section>`;
      if (!total) return `<section class="painel"><h2>Metas em foco</h2><p class="obs">Escolha até ${metas.MAX_FOCO} metas para ver aqui todos os dias. Abra uma meta e toque em Pôr em foco.</p><div class="linha">${elo('Escolher', 'metas')}</div></section>`;
      return `<section class="painel"><h2>Metas em foco <small>${total} de ${metas.MAX_FOCO}</small></h2><ul class="cartoes simples">${[...foco, ...metas.emFoco(e).filter((m) => m.tipo === 'habito')].map((m) => (m.tipo === 'habito' ? `<li class="meta-curta">${M27.ui.selo(m.area)}<div><h3 class="m-nome"><a href="#meta/${m.id}">${esc(m.nome)}</a></h3><small>${esc(metas.progresso(m, op.hoje).texto)}</small></div></li>` : telaMetas.cartao(m, op))).join('')}</ul></section>`;
    }
  });
  app.cartao({
    ordem: 20, lado: 'principal',
    desenhar(e, op) {
      const lista = metas.habitos(e).sort((a, b) => b.foco - a.foco);
      if (!lista.length) return metas.ativas(e).length ? `<section class="painel"><h2>Hábitos da semana</h2><p class="obs">Um hábito é uma meta que se repete, como ler 3 vezes por semana.</p><div class="linha">${botao('Criar um hábito', 'nova-meta', {}, { icone: 'mais' })}</div></section>` : '';
      const feitos = lista.filter((m) => M27.habitos.situacao(m, op.hoje).estado === 'cumprida').length;
      return `<section class="painel"><h2>Hábitos da semana <small>${feitos} de ${T.plural(lista.length, 'cumprido', 'cumpridos')}</small></h2><ul class="habitos">${lista.map((m) => telaMetas.cartaoHabito(m, op)).join('')}</ul></section>`;
    }
  });
  app.cartao({
    ordem: 40, lado: 'principal',
    desenhar(e, op) {
      const lista = metas.ativas(e).filter((m) => m.tipo === 'limite' && !m.foco);
      return lista.length ? `<section class="painel"><h2>Limites</h2><ul class="cartoes simples">${lista.map((m) => telaMetas.cartao(m, op)).join('')}</ul></section>` : '';
    }
  });

  app.registrar('hoje', {
    titulo: 'Hoje', menu: { nome: 'Hoje', icone: 'hoje', ordem: 10 },
    desenhar(e, op) {
      const lado = (l) => app.cartoes.filter((c) => c.lado === l).map((c) => c.desenhar(e, op)).join('');
      return `${lado('topo')}<div class="colunas"><div class="coluna">${lado('principal')}</div><div class="coluna">${lado('lateral')}</div></div>`;
    }
  });
})();

import test from 'node:test';
import assert from 'node:assert/strict';
import { M27, SEGUNDA, dia, novo, habito, resultado, marcar } from './base.mjs';
const { recuperacao: V, conselhos: C, habitos: H, metas, datas: D, modelo } = M27;

test('o próximo compromisso fica sempre entre 24 e 48 horas', () => {
  for (let agora = 0; agora < 1440; agora++) {
    const h = V.horarios(SEGUNDA, agora);
    assert.ok(h.length >= 2, `às ${agora} só há ${h.length} opção`);
    for (const x of h) { const espera = D.dif(SEGUNDA, x.data) * 1440 + x.hora - agora; assert.ok(espera >= 1440 && espera <= 2880, `${agora}: ${x.rotulo}`); }
    assert.equal(new Set(h.map((x) => x.valor)).size, h.length);
  }
});
test('versão mínima: a da pessoa primeiro, depois uma sugestão, e sempre dá para diminuir', () => {
  const e = novo();
  assert.equal(V.minimoDe(habito(e, { minimo: 'Só alongar' })), 'Só alongar');
  assert.equal(V.minimoDe(habito(e, { nome: 'Treinar' })), 'Treino de 20 minutos');
  assert.equal(V.minimoDe(habito(e, { nome: 'Tocar violão' })), 'Tocar violão, por 5 minutos');
  assert.equal(V.menorAinda('Treino de 20 minutos'), 'Treino de 10 minutos');
  assert.equal(V.menorAinda('Respirar por 2 minutos'), 'Só começar: respirar por 2 minutos');
  assert.equal(V.menorAinda('Só começar: ler'), 'Só começar: ler');
});
test('a semana se ajusta para baixo e nunca cobra em dobro', () => {
  for (let vezes = 1; vezes <= 7; vezes++) for (let hoje = 7; hoje < 14; hoje++) for (let feitas = 0; feitas <= hoje - 7; feitas++) for (const volta of [1, 2]) {
    const e = novo(); const m = habito(e, { vezes });
    marcar(e, m, ...Array.from({ length: feitas }, (_, k) => 7 + k));
    const n = V.alvoSugerido(m, dia(hoje), dia(hoje + volta));
    assert.ok(n >= 1 && n <= vezes, `${n} de ${vezes}`);
    V.ajustarSemana(e, m.id, n, dia(hoje));
    assert.equal(H.alvoDa(m, dia(14)), vezes, 'a semana seguinte volta ao combinado, sem o que faltou');
  }
  const e = novo(); const m = habito(e);
  V.ajustarSemana(e, m.id, 9, SEGUNDA);
  assert.equal(H.alvoDa(m, SEGUNDA), 3, 'nem à mão a semana passa do combinado');
});
test('semana ajustada e cumprida mantém a sequência', () => {
  const e = novo(); const m = habito(e);
  marcar(e, m, 0, 1, 2, 7);
  V.ajustarSemana(e, m.id, 2, dia(11));
  marcar(e, m, 12);
  assert.equal(H.sequencia(m, dia(13)).atual, 2);
});
test('quem precisa de rota: só hábito furado, sem rota aberta e sem dispensa nesta semana', () => {
  const e = novo(); const m = habito(e, {}, dia(-7));
  assert.deepEqual(V.precisam(e, dia(3)), []);
  assert.deepEqual(V.precisam(e, dia(5)).map((x) => x.id), [m.id]);
  V.dispensar(e, m.id, dia(5));
  assert.deepEqual(V.precisam(e, dia(6)), []);
  assert.deepEqual(V.precisam(e, dia(7)).map((x) => x.id), [m.id], 'semana em branco: convite para voltar');
  V.abrir(e, { meta: m.id, data: dia(8), hora: 1140 }, dia(7));
  assert.deepEqual(V.precisam(e, dia(7)), []);
});
test('uma rota por meta, cumprida ao marcar o hábito', () => {
  const e = novo(); const m = habito(e);
  V.abrir(e, { meta: m.id, data: dia(2), hora: 1140 }, dia(1));
  V.abrir(e, { meta: m.id, data: dia(3), hora: 480, fazer: 'Caminhar 10 minutos' }, dia(1));
  assert.equal(V.abertas(e).length, 1);
  metas.marcar(e, m.id, dia(0), 'feito', dia(1));
  assert.equal(V.abertas(e).length, 1, 'marcar um dia anterior ao furo não cumpre a rota');
  metas.marcar(e, m.id, dia(3), 'minimo', dia(3));
  assert.equal(V.abertas(e).length, 0);
  assert.deepEqual(e.rotas.map((r) => r.situacao), ['trocada', 'cumprida']);
});
test('cumprir a rota marca o hábito; perder o horário só remarca, com passo menor', () => {
  const e = novo(); const m = habito(e);
  const r = V.abrir(e, { meta: m.id, data: dia(2), hora: 1140 }, dia(1));
  assert.deepEqual([V.quando(r, dia(1)), V.quando(r, dia(2)), V.quando(r, dia(3))], ['marcada', 'hoje', 'passou']);
  V.remarcar(e, r.id, { data: dia(4), hora: 480 });
  assert.deepEqual([r.fazer, r.remarcada, r.situacao], ['Treino de 10 minutos', 1, 'aberta']);
  V.cumprir(e, r.id, 'minimo', dia(4));
  assert.equal(m.marcas[dia(4)], 'minimo'); assert.equal(r.situacao, 'cumprida');
});
test('excluir ou arquivar a meta leva a rota junto', () => {
  const e = novo(); const a = habito(e); const b = habito(e, { nome: 'Ler' });
  for (const m of [a, b]) V.abrir(e, { meta: m.id, data: dia(2), hora: 1140 }, dia(1));
  metas.excluir(e, a.id); metas.arquivar(e, b.id, dia(1));
  assert.equal(V.abertas(e).length, 0);
  assert.deepEqual(modelo.limparEstado(JSON.parse(JSON.stringify(e)), dia(1)).rotas.length, 1);
});

/** Todas as combinações de respostas de um conselho. */
function* caminhos(perguntas) { if (!perguntas.length) { yield {}; return; } const [p, ...resto] = perguntas; for (const [v] of p.opcoes) for (const r of caminhos(resto)) yield { [p.id]: v, ...r }; }
const METAS = {
  habito: (e) => habito(e, { porque: 'Energia' }, dia(-7)), diario: (e) => habito(e, { vezes: 7 }, dia(-7)), 'uma vez': (e) => habito(e, { vezes: 1 }, dia(-7)),
  resultado: (e) => { const m = resultado(e, {}, dia(-14)); metas.registrarValor(e, m.id, 40, dia(0)); return m; }, vencida: (e) => resultado(e, { prazo: dia(-1) }, dia(-20)),
  projeto: (e) => metas.criar(e, 'projeto', { nome: 'Curso', area: 'carreira', etapas: ['A', 'B'] }, SEGUNDA), limite: (e) => metas.criar(e, 'limite', { nome: 'Tela', area: 'mente', maximo: 5, periodo: 'semana' }, SEGUNDA)
};
test('os cinco conselhos: 2 ou 3 perguntas e um plano pequeno em qualquer resposta', () => {
  assert.deepEqual(Object.keys(C.LISTA), ['furei', 'tempo', 'motivacao', 'atrasada', 'desistir']);
  const op = { hoje: dia(5), agora: 600 };
  let n = 0;
  for (const [tipo, c] of Object.entries(C.LISTA)) for (const [nome, criar] of Object.entries(METAS)) {
    const base = novo(); const id = criar(base).id;
    const perguntas = c.perguntas(metas.achar(base, id), op);
    assert.ok(perguntas.length >= 2 && perguntas.length <= 3, tipo);
    for (const r of caminhos(perguntas)) {
      const onde = `${tipo}, ${nome}, ${JSON.stringify(r)}`;
      const p = c.plano(metas.achar(base, id), r, op);
      assert.ok(p.passos.length >= 2 && p.passos.length <= 3 && p.ajustes.length, onde);
      assert.doesNotMatch(JSON.stringify([p.frase, p.passos, p.ajustes]), /undefined|NaN|null|dobr|compens/i, onde);
      if (p.rota) { const espera = D.dif(op.hoje, p.rota.data) * 1440 + p.rota.hora - op.agora; assert.ok(espera >= 1440 && espera <= 2880, onde); }
      for (const a of p.ajustes) {
        const e = structuredClone(base); const antes = metas.achar(base, id);
        assert.ok(C.aplicar(e, id, a, op.hoje), onde);
        const depois = metas.achar(e, id);
        if (antes.tipo === 'habito') assert.ok(H.alvoDa(depois, D.segunda(op.hoje)) <= antes.vezes, `${onde}: nunca aumenta`);
        assert.deepEqual(modelo.limparEstado(JSON.parse(JSON.stringify(e)), op.hoje), e, `${onde}: estado continua válido`);
        n++;
      }
    }
  }
  assert.ok(n > 500);
});
test('quero desistir: encerra só quando é decisão antiga, e testa antes quando é um dia ruim', () => {
  const e = novo(); const m = habito(e); const op = { hoje: dia(5), agora: 600 };
  const plano = (r) => C.LISTA.desistir.plano(m, r, op);
  assert.equal(plano({ desde: 'semanas', alivio: 'alivio', peso: 'tamanho' }).ajustes[0].tipo, 'arquivar');
  assert.equal(plano({ desde: 'dias', alivio: 'falta', peso: 'momento' }).ajustes[0].tipo, 'pausar');
  const ruim = plano({ desde: 'hoje', alivio: 'dois', peso: 'momento' });
  assert.equal(plano({ desde: 'hoje', alivio: 'alivio', peso: 'minha' }).ajustes[0].tipo, 'manter');
  assert.equal(ruim.ajustes[0].tipo, 'manter'); assert.ok(ruim.rota);
});

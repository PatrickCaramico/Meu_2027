import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { M27, SEGUNDA, dia, novo, habito } from './base.mjs';
const { tempo: P, backup: B, modelo, metas } = M27;
const { MIN, HORA } = P;
/** Instante de um dia (contado a partir de SEGUNDA) e hora, no fuso de quem roda o teste. */
const as = (n, h, m = 0) => P.meiaNoite(dia(n)) + h * HORA + m * MIN;
const faixas = (e) => e.tempo.registros.map((r) => [r.cat, (r.de - as(0, 0)) / HORA, (r.ate - as(0, 0)) / HORA]);
const semSobreposicao = (e) => e.tempo.registros.forEach((r, k, l) => { assert.ok(r.ate > r.de); if (k) assert.ok(r.de >= l[k - 1].ate); });
const reg = (e, cat, n, h, horas, como = '') => P.registrar(e, { cat, de: as(n, h), ate: as(n, h) + horas * HORA, como }, as(99, 0));

test('trocar de categoria fecha a anterior no mesmo instante: sem buraco e sem sobreposição', () => {
  const e = novo();
  ['foco', 'rolagem', 'estudo', 'casa'].forEach((c, k) => assert.ok(P.comecar(e, c, as(0, 9) + k * 1234567)));
  assert.equal(e.tempo.registros.length, 3);
  e.tempo.registros.forEach((r, k, l) => { if (k) assert.equal(r.de, l[k - 1].ate); });
  assert.equal(e.tempo.aberto.de, e.tempo.registros[2].ate);
  assert.equal(P.comecar(e, 'casa', as(0, 12)), false, 'a mesma categoria continua de onde estava');
  P.parar(e, as(0, 12));
  assert.equal(e.tempo.aberto, null);
  assert.equal(P.resumo(e, SEGUNDA, SEGUNDA, as(0, 13)).total, 3 * HORA);
});
test('troca no mesmo milissegundo e relógio que volta não criam registro torto', () => {
  const e = novo();
  P.comecar(e, 'foco', as(0, 9)); P.comecar(e, 'casa', as(0, 9));
  assert.deepEqual([e.tempo.registros.length, e.tempo.aberto.cat], [0, 'casa']);
  P.comecar(e, 'foco', as(0, 10)); P.comecar(e, 'casa', as(0, 8));
  semSobreposicao(e); assert.equal(e.tempo.aberto.de, as(0, 10));
  assert.equal(P.decorrido(e, as(0, 8)), 0);
  P.parar(e, as(0, 8)); semSobreposicao(e);
});
test('o registro aberto sobrevive a salvar e abrir de novo, com o tempo certo', () => {
  const e = novo(); P.comecar(e, 'estudo', as(0, 14));
  const volta = modelo.limparEstado(JSON.parse(JSON.stringify(e)), dia(1));
  assert.deepEqual(volta.tempo, e.tempo);
  assert.equal(P.decorrido(volta, as(0, 16, 30)), 2.5 * HORA);
});
test('ajustar o início e parar em um horário que já passou', () => {
  const e = novo(); reg(e, 'casa', 0, 8, 1); P.comecar(e, 'foco', as(0, 10));
  assert.ok(P.ajustarInicio(e, as(0, 8, 30), as(0, 11)));
  assert.deepEqual(faixas(e), [['casa', 8, 8.5]]); assert.equal(e.tempo.aberto.de, as(0, 8, 30));
  assert.equal(P.ajustarInicio(e, as(0, 12), as(0, 11)), false, 'não começa no futuro');
  assert.equal(P.parar(e, as(0, 23), as(0, 8)), false, 'não termina antes de começar');
  assert.ok(P.parar(e, as(0, 23), as(0, 9))); assert.deepEqual(faixas(e)[1], ['foco', 8.5, 9]);
});
test('registro que cruza a meia-noite conta dividido entre os dias e entre as semanas', () => {
  const e = novo(); reg(e, 'rolagem', 6, 23, 3); // domingo 23h até segunda 2h
  const partes = P.porDia(e.tempo.registros[0]);
  assert.deepEqual(partes.map((p) => [p.dia, (p.ate - p.de) / HORA]), [[dia(6), 1], [dia(7), 2]]);
  const agora = as(9, 0);
  assert.equal(P.resumo(e, dia(6), dia(6), agora).total, HORA);
  assert.equal(P.resumo(e, dia(7), dia(7), agora).total, 2 * HORA);
  assert.equal(P.semana(e, SEGUNDA, agora).vazamento, HORA); assert.equal(P.semana(e, dia(7), agora).vazamento, 2 * HORA);
  const longo = novo(); reg(longo, 'espera', 0, 22, 24);
  assert.equal(P.resumo(longo, dia(0), dia(2), agora).total, 24 * HORA);
});
test('o que está rodando à meia-noite também se divide', () => {
  const e = novo(); P.comecar(e, 'foco', as(0, 22));
  assert.equal(P.resumo(e, dia(0), dia(0), as(1, 3)).total, 2 * HORA); assert.equal(P.resumo(e, dia(1), dia(1), as(1, 3)).total, 3 * HORA);
});
test('fui sugado: abre espaço no que estava rodando, e o que rodava continua', () => {
  const e = novo(); P.comecar(e, 'foco', as(0, 14));
  const r = P.sugado(e, { cat: 'video', minutos: 30, ate: as(0, 16) }, as(0, 16));
  assert.deepEqual(r.mexidas, ['foco']);
  assert.deepEqual(faixas(e), [['foco', 14, 15.5], ['video', 15.5, 16]]);
  assert.deepEqual(e.tempo.aberto, { cat: 'foco', de: as(0, 16) });
  const s = P.resumo(e, SEGUNDA, SEGUNDA, as(0, 17));
  assert.deepEqual([s.vazamento, s.intencional, s.total], [HORA / 2, 2.5 * HORA, 3 * HORA], 'vídeo é neutro, mas aqui vazou');
  P.sugado(e, { cat: 'rolagem', minutos: 15, ate: as(0, 15) }, as(0, 17));
  assert.deepEqual(faixas(e).map((x) => x[0]), ['foco', 'rolagem', 'foco', 'video']); semSobreposicao(e);
  assert.equal(P.sugado(e, { cat: 'rolagem', minutos: 15, ate: as(0, 18) }, as(0, 17)), false, 'nada no futuro');
});
test('descanso nunca vira vazamento, nem pelo registro, nem pela categoria, nem por um backup', () => {
  const e = novo();
  P.sugado(e, { cat: 'descanso', minutos: 60, ate: as(0, 15) }, as(0, 15));
  P.salvarCategoria(e, 'descanso', { nome: 'Descanso', cor: 'ciano', intencao: 'vazamento' });
  e.tempo.registros[0].como = 'vazamento'; P.categoria(e, 'descanso').intencao = 'vazamento';
  const l = modelo.limparEstado(e, SEGUNDA);
  assert.equal(P.resumo(l, SEGUNDA, SEGUNDA, as(1, 0)).vazamento, 0);
  assert.equal(P.proposta(l, SEGUNDA, as(6, 0)), null);
});
test('mudar a intenção: da categoria vale para tudo, do registro vale só para ele', () => {
  const e = novo(); reg(e, 'rolagem', 0, 10, 1); reg(e, 'rolagem', 6, 10, 2, 'intencional');
  const s = () => { const r = P.semana(e, SEGUNDA, as(7, 0)); return [r.intencional / HORA, r.neutra / HORA, r.vazamento / HORA]; };
  assert.deepEqual(s(), [2, 0, 1]);
  P.salvarCategoria(e, 'rolagem', { nome: 'Rolagem', cor: 'coral', intencao: 'neutra' });
  assert.deepEqual(s(), [2, 1, 0]);
});
test('editar, dividir e excluir registros passados', () => {
  const e = novo(); reg(e, 'foco', 0, 9, 3); reg(e, 'casa', 0, 13, 1);
  const [a] = e.tempo.registros;
  assert.ok(P.dividir(e, a.id, as(0, 10), 'rolagem'));
  assert.deepEqual(faixas(e), [['foco', 9, 10], ['rolagem', 10, 12], ['casa', 13, 14]]);
  assert.equal(P.dividir(e, a.id, as(0, 10), 'casa'), false, 'o corte precisa ficar dentro');
  assert.deepEqual(P.editar(e, a.id, { cat: 'estudo', de: as(0, 9), ate: as(0, 11) }, as(1, 0)).mexidas, ['rolagem']);
  assert.deepEqual(faixas(e), [['estudo', 9, 11], ['rolagem', 11, 12], ['casa', 13, 14]]);
  assert.equal(e.tempo.registros[0].id, a.id);
  assert.equal(P.editar(e, a.id, { cat: 'estudo', de: as(0, 9), ate: as(0, 9) }, as(1, 0)), false);
  assert.equal(e.tempo.registros.length, 3, 'um erro não perde nada');
  P.excluir(e, a.id); assert.equal(e.tempo.registros.length, 2);
  assert.match(P.erroNoHorario(as(0, 1), as(1, 2), as(2, 0)), /24 horas/);
});
test('totais do dia e da semana batem entre si', () => {
  const e = novo();
  reg(e, 'foco', 0, 9, 2); reg(e, 'rolagem', 0, 21, 1.5); reg(e, 'jogo', 1, 20, 1); reg(e, 'rolagem', 2, 23, 2); reg(e, 'foco', 7, 9, 5);
  const agora = as(8, 0); const s = P.semana(e, SEGUNDA, agora);
  assert.deepEqual([s.total, s.intencional, s.neutra, s.vazamento].map((x) => x / HORA), [6.5, 2, 1, 3.5]);
  assert.equal(s.dias.reduce((x, d) => x + d.total, 0), s.total); assert.equal(s.categorias.reduce((x, c) => x + c.ms, 0), s.total); assert.equal(s.horas.reduce((x, y) => x + y, 0), s.vazamento);
  for (const d of s.dias) assert.equal(P.resumo(e, d.dia, d.dia, agora).total, d.total);
  assert.equal(s.diasComRegistro, 4); assert.deepEqual(s.categorias.map((c) => c.cat), ['rolagem', 'foco', 'jogo']);
});
test('horários em que mais vaza, inclusive na virada do dia', () => {
  const e = novo(); assert.equal(P.pico(P.semana(e, SEGUNDA, as(1, 0)).horas), null);
  reg(e, 'rolagem', 0, 21, 0.5);
  const so = P.pico(P.semana(e, SEGUNDA, as(3, 0)).horas); assert.deepEqual([so.de, so.ate], [21, 22]);
  reg(e, 'rolagem', 1, 23, 2);
  const v = P.pico(P.semana(e, SEGUNDA, as(3, 0)).horas); assert.deepEqual([v.de, v.ate, v.ms], [23, 1, 2 * HORA]);
});
test('custo de oportunidade: só metas cadastradas, ativas e com duração dita pela pessoa', () => {
  const e = novo();
  assert.deepEqual(P.equivalentes(e, 9 * HORA), { itens: [], faltam: [] }, 'sem meta, sem conta');
  metas.criarExemplos(e, SEGUNDA);
  assert.deepEqual(P.equivalentes(e, 9 * HORA), { itens: [], faltam: [] }, 'exemplo não é meta da pessoa');
  const m = habito(e); const fora = habito(e, { nome: 'Correr' }); metas.arquivar(e, fora.id, SEGUNDA);
  metas.criar(e, 'resultado', { nome: 'Reserva', area: 'dinheiro', alvo: 9, atual: 0 }, SEGUNDA);
  let x = P.equivalentes(e, 3 * HORA);
  assert.deepEqual([x.itens.length, x.faltam.map((y) => y.nome)], [0, ['Treinar']], 'pergunta a duração em vez de inventar');
  assert.equal(P.definirDuracao(e, fora.id, 30), false); assert.equal(P.definirDuracao(e, m.id, 0), false);
  assert.ok(P.definirDuracao(e, m.id, 90));
  x = P.equivalentes(e, 3 * HORA);
  assert.deepEqual(x.itens.map((y) => [y.meta.id, y.vezes]), [[m.id, 2]]);
  assert.equal(P.fraseDoEquivalente(x.itens[0]), '2 vezes de Treinar (1h30 cada), da sua meta de 3 por semana');
  assert.match(P.fraseDoEquivalente(P.equivalentes(e, 5 * HORA).itens[0]), /a semana inteira da sua meta/);
  assert.match(P.fraseDoEquivalente(P.equivalentes(e, 10 * HORA).itens[0]), /2 semanas da sua meta/);
  assert.deepEqual(P.equivalentes(e, HORA).itens, [], 'menos de uma vez não vira frase');
  metas.excluir(e, m.id);
  assert.deepEqual(modelo.limparEstado(e, SEGUNDA).tempo.duracoes, {}, 'a duração sai com a meta');
});
test('experimento: 15 minutos a menos no maior vazamento, com resultado honesto', () => {
  const e = novo();
  assert.equal(P.combinar(e, SEGUNDA, as(6, 0)), false, 'sem vazamento, sem proposta');
  for (const n of [0, 1, 2, 3]) reg(e, 'rolagem', n, 21, 1);
  reg(e, 'foco', 4, 9, 6);
  assert.ok(P.combinar(e, SEGUNDA, as(6, 20)));
  const x = P.experimentoDe(e, dia(7));
  assert.deepEqual([x.cat, x.antes, x.alvo, x.dias], ['rolagem', 240, 225, 5]);
  assert.equal(P.resultado(e, x, as(6, 21)).estado, 'antes');
  reg(e, 'rolagem', 7, 21, 1);
  assert.deepEqual(P.resultado(e, x, as(9, 0)), { minutos: 60, dias: 1, estado: 'andamento' });
  assert.equal(P.resultado(e, x, as(14, 0)).estado, 'poucos', 'um dia de registro não prova nada');
  for (const n of [8, 9]) reg(e, 'foco', n, 9, 1);
  assert.equal(P.resultado(e, x, as(14, 0)).estado, 'funcionou');
  reg(e, 'rolagem', 10, 9, 2.9); assert.equal(P.resultado(e, x, as(14, 0)).estado, 'diminuiu');
  reg(e, 'rolagem', 11, 9, 2); assert.equal(P.resultado(e, x, as(14, 0)).estado, 'igual');
  assert.equal(P.proposta(e, SEGUNDA, as(14, 0)), null, 'não propõe para uma semana que já passou');
  assert.ok(P.desistir(e, dia(7))); assert.equal(P.experimentoDe(e, dia(7)), null);
});
test('categorias: criar, renomear, arquivar, com nome único e sempre uma ativa', () => {
  const e = novo();
  assert.match(P.salvarCategoria(e, '', { nome: ' ' }).erro, /nome/); assert.match(P.salvarCategoria(e, '', { nome: 'ESTUDO' }).erro, /Já existe/);
  const c = P.salvarCategoria(e, '', { nome: 'Música', cor: 'inventada', intencao: 'x' });
  assert.deepEqual([c.cor, c.intencao], ['ciano', 'neutra']);
  P.comecar(e, c.id, as(0, 9)); assert.equal(P.arquivarCategoria(e, c.id, true), false, 'não some enquanto roda');
  P.parar(e, as(0, 10)); assert.ok(P.arquivarCategoria(e, c.id, true));
  assert.equal(P.categoria(e, e.tempo.registros[0].cat).nome, 'Música', 'o histórico continua');
  P.ativas(e).slice(1).forEach((x) => P.arquivarCategoria(e, x.id, true));
  assert.equal(P.arquivarCategoria(e, P.ativas(e)[0].id, true), false);
});
test('atalhos: seis, na mesma ordem, com a que está rodando sempre presente', () => {
  const e = novo();
  assert.deepEqual(P.rapidas(e, as(0, 9)).map((c) => c.id), ['foco', 'estudo', 'casa', 'descanso', 'video', 'rolagem']);
  reg(e, 'jogo', 0, 9, 3); P.comecar(e, 'tarefa', as(0, 13));
  const l = P.rapidas(e, as(0, 14)).map((c) => c.id);
  assert.equal(l.length, 6); assert.ok(l.includes('jogo') && l.includes('tarefa'));
  assert.deepEqual(l, P.PADRAO.map((c) => c.id).filter((x) => l.includes(x)));
});

/* ---------- Backup ---------- */
const v100 = readFileSync(new URL('./backups/v1.0.0.json', import.meta.url), 'utf8'); // feito com o código da tag v1.0.0
test('backup da v1.0.0 entra sem perder nada e ganha o módulo vazio', () => {
  const antes = JSON.parse(v100); assert.equal(antes.formato, 1);
  const { estado, resumo } = B.ler(v100, '2027-03-11');
  for (const [k, v] of Object.entries(antes.estado)) if (k !== 'formato') assert.deepEqual(estado[k], v, k);
  assert.equal(resumo.descartadas, 0); assert.deepEqual(estado.tempo, novo().tempo);
  const aqui = novo(); reg(aqui, 'foco', 0, 9, 1);
  assert.equal(B.aplicar(aqui, estado, 'juntar', '2027-03-11').tempo.registros.length, 1, 'acrescentar um backup antigo não apaga os registros');
});
test('backup de formato 2, com uma fatia que esta versão não conhece: ela atravessa inteira', () => {
  const b = JSON.parse(v100); b.formato = 2; b.versao = '1.1.0';
  b.estado.prioridades = [{ id: 'p1', nome: 'Uma tarefa', urgente: true }];
  const { estado } = B.ler(JSON.stringify(b), '2027-03-11');
  assert.deepEqual(estado.prioridades, b.estado.prioridades);
  assert.deepEqual(B.ler(B.exportar(estado), '2027-03-11').estado.prioridades, b.estado.prioridades);
  assert.deepEqual(B.aplicar(novo(), estado, 'juntar', '2027-03-11').prioridades, b.estado.prioridades);
});
test('backup com registros: volta igual, e o formato subiu para as versões antigas recusarem', () => {
  const e = novo(); const m = habito(e); reg(e, 'rolagem', 0, 21, 2); reg(e, 'video', 1, 21, 1, 'vazamento'); P.definirDuracao(e, m.id, 45); P.combinar(e, SEGUNDA, as(6, 0)); P.comecar(e, 'foco', as(6, 9));
  const texto = B.exportar(e); const r = B.ler(texto, dia(7));
  assert.deepEqual(r.estado, e); assert.equal(r.resumo.tempos, 2);
  assert.equal(JSON.parse(texto).formato, 3);
});
test('acrescentar um backup: o aparelho manda, e do backup entra só o que cabe', () => {
  const aqui = novo(); reg(aqui, 'foco', 0, 10, 2);
  const la = novo(); reg(la, 'casa', 0, 9, 4); reg(la, 'estudo', 1, 9, 1); P.comecar(la, 'espera', as(1, 12));
  const junto = B.aplicar(aqui, la, 'juntar', dia(2));
  assert.deepEqual(faixas(junto), [['casa', 9, 10], ['foco', 10, 12], ['casa', 12, 13], ['estudo', 33, 34]]);
  assert.equal(junto.tempo.aberto.cat, 'espera'); semSobreposicao(junto);
});
test('dado torto no módulo é consertado sem derrubar o resto', () => {
  const e = novo(); habito(e);
  e.tempo = { categorias: [{ id: 'foco', nome: 'Foco', cor: '"><b>', intencao: 'x' }, { nome: '' }], aberto: { cat: 'foco', de: 'ontem' }, duracoes: { x: 5 }, experimentos: [{ semana: dia(1) }],
    registros: [null, { id: 'a', cat: 'foco', de: as(0, 9), ate: as(0, 11) }, { id: 'b', cat: 'sumiu', de: as(0, 10), ate: as(0, 12) }, { id: 'c', cat: 'foco', de: as(0, 12), ate: as(0, 11) }, { id: 'd', cat: 'foco', de: NaN, ate: 1 }] };
  const l = modelo.limparEstado(e, SEGUNDA);
  assert.equal(l.metas.length, 1); assert.deepEqual(faixas(l), [['foco', 9, 11], ['sumiu', 11, 12]]);
  assert.deepEqual([l.tempo.aberto, l.tempo.duracoes, l.tempo.experimentos], [null, {}, []]);
  assert.equal(P.categoria(l, 'sumiu').nome, 'Sem nome'); assert.equal(P.categoria(l, 'foco').cor, 'ciano');
  assert.equal(P.ativas(modelo.limparEstado({ tempo: { categorias: [] } }, SEGUNDA)).length, 11);
});
test('durações por extenso', () => {
  assert.deepEqual([0, 30000, 25 * MIN, HORA, HORA + 5 * MIN, 26 * HORA].map(P.duracao), ['0min', 'menos de 1min', '25min', '1h', '1h05', '26h']);
});

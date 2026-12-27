import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { M27, SEGUNDA, dia, novo, habito, resultado, marcar } from './base.mjs';
const { comeca: C, prioridades: Q, metas, backup: B, modelo, conquistas } = M27;
const T0 = new Date(2027, 0, 4, 19, 0).getTime(); const min = (n) => T0 + n * C.MIN;
const nomes = (l) => l.map((t) => t.nome);
const projeto = (e, extra = {}) => metas.criar(e, 'projeto', { nome: 'Curso', area: 'carreira', etapas: ['Aula 1', 'Aula 2'], ...extra }, SEGUNDA);
const achar = (e, nome, hoje = SEGUNDA) => C.tarefas(e, hoje).find((t) => t.nome === nome);
const comecar = (e, nome, extra = {}, hoje = SEGUNDA) => C.iniciar(e, achar(e, nome, hoje), { micro: 'Abrir', minutos: 10, ...extra }, T0, hoje);

test('a roleta puxa da matriz, das metas e dos hábitos de hoje, sem cadastro novo', () => {
  const e = novo(); const m = habito(e, { passo: 'Separar a roupa' }); resultado(e, { passo: 'Agendar a transferência' }); projeto(e); habito(e, { nome: 'Feito' });
  metas.marcar(e, e.metas[3].id, SEGUNDA, 'feito', SEGUNDA);
  Q.criar(e, { nome: 'Pagar a conta', lugar: 'fazer' }, SEGUNDA); Q.criar(e, { nome: 'Longe', lugar: 'agendar', data: dia(20) }, SEGUNDA); Q.criar(e, { nome: 'Nada', lugar: 'soltar' }, SEGUNDA);
  assert.deepEqual(nomes(C.tarefas(e, SEGUNDA)), ['Pagar a conta', 'Treinar', 'Agendar a transferência', 'Aula 1']);
  assert.deepEqual(C.tarefas(e, SEGUNDA).map((t) => t.tipo), ['prioridade', 'habito', 'passo', 'etapa']);
  metas.arquivar(e, m.id, SEGUNDA); assert.ok(!achar(e, 'Treinar'));
});
test('hábito com a semana cumprida não volta para a roleta', () => {
  const e = novo(); const m = habito(e, { vezes: 2 }); marcar(e, m, 0, 1);
  assert.deepEqual(C.tarefas(e, dia(3)), []); assert.equal(C.tarefas(e, dia(7)).length, 1);
});
test('passo que já está na matriz aparece uma vez só, e solto ou feito não volta', () => {
  const e = novo(); const m = resultado(e, { passo: 'Ligar' }); const p = Q.trazer(e, m.id, SEGUNDA);
  assert.deepEqual(C.tarefas(e, SEGUNDA).map((t) => t.tipo), ['prioridade']);
  Q.mover(e, p.id, 'fazer'); assert.equal(C.tarefas(e, SEGUNDA).length, 1);
  Q.mover(e, p.id, 'soltar'); assert.equal(C.tarefas(e, SEGUNDA).length, 0);
  Q.mover(e, p.id, 'fazer'); Q.fechar(e, p.id, 'feita', SEGUNDA); assert.equal(C.tarefas(e, SEGUNDA).length, 0);
});
test('filtros: só cabe o que respeita tempo, energia e área, e o resto diz por quê', () => {
  const e = novo(); habito(e); resultado(e, { passo: 'Agendar' }); Q.criar(e, { nome: 'Conta', lugar: 'fazer' }, SEGUNDA); C.anotar(e, 'Beber água', SEGUNDA);
  const cabe = (tempo, energia, area = '') => nomes(C.separar(e, SEGUNDA, { tempo, energia, area }).cabem);
  assert.deepEqual(cabe(30, 'alta'), ['Conta', 'Treinar', 'Agendar', 'Beber água']);
  assert.deepEqual(cabe(15, 'alta'), ['Conta', 'Agendar', 'Beber água']);
  assert.deepEqual(cabe(15, 'baixa'), ['Agendar', 'Beber água']);
  assert.deepEqual(cabe(5, 'alta'), ['Beber água']);
  assert.deepEqual(cabe(30, 'alta', 'corpo'), ['Treinar', 'Beber água']);
  for (const tempo of C.TEMPOS) for (const energia of Object.keys(C.ENERGIAS)) for (const t of C.separar(e, SEGUNDA, { tempo, energia, area: '' }).cabem) assert.ok(t.minutos <= tempo);
  assert.deepEqual(C.separar(e, SEGUNDA, { tempo: 5, energia: 'baixa', area: '' }).fora.map((t) => t.motivo), ['pede até 15min', 'pede até 30min', 'pede até 15min']);
  assert.equal(C.definirPerfil(e, achar(e, 'Conta').chave, { minutos: 60, energia: 'alta' }), true); assert.ok(!cabe(30, 'alta').includes('Conta'));
  assert.equal(C.definirPerfil(e, 'x', { minutos: 7, energia: 'alta' }), false);
});
test('nada cabe: oferece a versão mínima, no tempo que a pessoa tem', () => {
  const e = novo(); habito(e, { minimo: 'Treino de 20 minutos' }); resultado(e, { passo: 'Ligar para o banco' });
  const f = { tempo: 5, energia: 'baixa', area: '' }; assert.equal(C.separar(e, SEGUNDA, f).cabem.length, 0);
  assert.deepEqual(C.minimas(e, SEGUNDA, f).map((x) => x.texto), ['Treinar, por 5 minutos', 'Mandar a mensagem pedindo o que falta']);
  assert.equal(C.versaoMinima(e, achar(e, 'Treinar'), 30), 'Treino de 20 minutos');
});
test('roleta: para na fatia sorteada, com qualquer quantidade, e todas têm a mesma chance', () => {
  for (const n of [1, 2, 3, 7, 24]) for (let k = 0; k < n; k++) for (const r of [0, 0.5, 0.999]) assert.equal(C.noPonteiro(n, C.rotacaoAte(n, k, 1.7, 7, () => r)), k);
  assert.deepEqual([0, 0.34, 0.67, 0.999999, 1].map((r) => C.sortear(3, () => r)), [0, 1, 2, 2, 2]);
  assert.equal(C.curva(0), 0); assert.equal(C.curva(1), 1);
  let antes = 0; for (let t = 0; t <= 1; t += 0.01) { assert.ok(C.curva(t) >= antes); antes = C.curva(t); }
});
test('micro-passo: começa pelo passo escrito, e sem ele sugere o modelo que combina', () => {
  const e = novo(); habito(e, { passo: 'Separar a roupa.' }); resultado(e, { passo: 'Agendar a transferência.' }); const s = (nome) => C.sugerirMicro(e, { tipo: 'prioridade', nome, meta: '' });
  assert.equal(C.sugerirMicro(e, achar(e, 'Treinar')), 'Separar a roupa'); assert.equal(C.sugerirMicro(e, achar(e, 'Agendar a transferência.')), 'Só os 2 primeiros minutos: Agendar a transferência');
  assert.deepEqual(['Ligar para o banco', 'Escrever o relatório', 'Organizar a gaveta', 'Imposto'].map(s), ['Mandar a mensagem pedindo o que falta', 'Escrever a primeira linha', 'Separar o material', 'Abrir e deixar pronto']);
  assert.equal(new Set(C.modelos('Imposto')).size, 4);
});

test('concluir prioridade, passo, etapa e hábito reflete na origem, uma vez só', () => {
  const e = novo(); const m = resultado(e, { passo: 'Agendar' }); const c = projeto(e); const h = habito(e, { vezes: 7 }); const p = Q.criar(e, { nome: 'Conta', lugar: 'fazer' }, SEGUNDA);
  const antes = { metas: e.metas.length, prioridades: e.prioridades.length };
  comecar(e, 'Conta'); C.encerrar(e, { desfecho: 'concluiu' }, min(3), SEGUNDA); assert.deepEqual([p.situacao, p.fechadaEm], ['feita', SEGUNDA]);
  comecar(e, 'Agendar'); C.encerrar(e, { desfecho: 'concluiu', proximo: 'Conferir o saldo' }, min(3), SEGUNDA); assert.equal(m.passo, 'Conferir o saldo');
  comecar(e, 'Conferir o saldo'); C.encerrar(e, { desfecho: 'concluiu', proximo: 'Conferir o saldo' }, min(3), SEGUNDA); assert.equal(m.passo, '', 'o passo feito não volta');
  comecar(e, 'Aula 1'); C.encerrar(e, { desfecho: 'concluiu' }, min(3), SEGUNDA); assert.deepEqual(c.etapas.map((x) => x.feitaEm), [SEGUNDA, '']);
  comecar(e, 'Treinar'); metas.marcar(e, h.id, SEGUNDA, 'feito', SEGUNDA); // marcou em Hoje com o timer rodando
  C.encerrar(e, { desfecho: 'minimo' }, min(3), SEGUNDA); assert.deepEqual(h.marcas, { [SEGUNDA]: 'feito' });
  assert.deepEqual({ metas: e.metas.length, prioridades: e.prioridades.length }, antes); assert.equal(e.comeca.sessoes.length, 5);
});
test('avançar não conclui, e a etapa escolhida é marcada', () => {
  const e = novo(); const c = projeto(e, { passo: 'Abrir a aula' }); const p = Q.criar(e, { nome: 'Conta', lugar: 'fazer' }, SEGUNDA);
  comecar(e, 'Conta'); C.encerrar(e, { desfecho: 'avancou' }, min(3), SEGUNDA); assert.equal(p.situacao, 'aberta');
  comecar(e, 'Abrir a aula'); C.encerrar(e, { desfecho: 'avancou', etapa: c.etapas[0].id }, min(3), SEGUNDA); assert.equal(c.etapas[0].feitaEm, SEGUNDA); assert.equal(c.passo, 'Abrir a aula');
});
test('origem apagada no meio do caminho não derruba nem recria', () => {
  const e = novo(); const m = resultado(e, { passo: 'Agendar' }); comecar(e, 'Agendar'); metas.excluir(e, m.id);
  const x = modelo.limparEstado(e, SEGUNDA); assert.ok(C.encerrar(x, { desfecho: 'concluiu' }, min(3), SEGUNDA)); assert.equal(x.metas.length, 0);
});
test('avulsa vira prioridade com um toque, mesmo com o timer rodando, e sai da lista ao concluir', () => {
  const e = novo(); const a = C.anotar(e, ' Trocar a lâmpada ', SEGUNDA); C.anotar(e, 'Outra', SEGUNDA); assert.equal(C.anotar(e, ' ', SEGUNDA), false);
  comecar(e, 'Trocar a lâmpada'); const p = C.guardar(e, a.id, SEGUNDA);
  assert.deepEqual([p.lugar, e.comeca.avulsas.length, e.comeca.rodada.tipo, e.comeca.rodada.ref], ['fazer', 1, 'prioridade', p.id]);
  C.encerrar(e, { desfecho: 'concluiu' }, min(1), SEGUNDA); assert.equal(p.situacao, 'feita');
  comecar(e, 'Outra'); C.encerrar(e, { desfecho: 'concluiu' }, min(1), SEGUNDA); assert.equal(e.comeca.avulsas.length, 0); assert.equal(e.prioridades.length, 1);
});

test('timer: sobrevive a recarregar, com pausa, bloco a mais e fim antes', () => {
  let e = novo(); C.anotar(e, 'X', SEGUNDA); comecar(e, 'X');
  const recarregar = () => { e = modelo.limparEstado(JSON.parse(JSON.stringify(e)), SEGUNDA); return e.comeca.rodada; };
  assert.equal(C.usado(recarregar(), min(4)), 4 * C.MIN);
  C.pausar(e, min(4)); assert.equal(C.usado(recarregar(), min(60)), 4 * C.MIN); assert.equal(C.pausar(e, min(61)), false);
  C.continuar(e, min(60)); assert.equal(C.terminaEm(recarregar()), min(66)); C.estender(e, min(62)); assert.equal(C.terminaEm(e.comeca.rodada), min(71));
  assert.equal(C.acabou(recarregar(), min(70)), false); assert.equal(C.acabou(recarregar(), min(71)), true); assert.equal(C.usado(e.comeca.rodada, min(500)), 15 * C.MIN);
  C.estender(e, min(100)); assert.equal(C.usado(recarregar(), min(103)), 18 * C.MIN, 'o intervalo depois do fim não conta');
  const s = C.encerrar(e, { desfecho: 'avancou' }, min(103), SEGUNDA); assert.deepEqual([s.ms, s.timer], [18 * C.MIN, true]); assert.equal(e.comeca.rodada, null);
});
test('relógio do aparelho que volta no tempo não deixa o timer negativo', () => { const e = novo(); C.anotar(e, 'X', SEGUNDA); comecar(e, 'X'); assert.equal(C.usado(e.comeca.rodada, min(-30)), 0); assert.equal(C.encerrar(e, { desfecho: 'parou' }, min(-30), SEGUNDA).ms, 0); });
test('hábito que cruza a meia-noite é marcado no dia em que começou', () => { const e = novo(); const h = habito(e); comecar(e, 'Treinar'); C.encerrar(e, { desfecho: 'concluiu' }, min(400), dia(1)); assert.deepEqual(h.marcas, { [SEGUNDA]: 'feito' }); });
test('o tempo só vai para o outro módulo quando a pessoa escolhe a categoria, sem contar as pausas', () => {
  const e = novo(); C.anotar(e, 'X', SEGUNDA); C.anotar(e, 'Y', SEGUNDA);
  comecar(e, 'X'); C.encerrar(e, { desfecho: 'avancou' }, min(5), SEGUNDA); assert.equal(e.tempo.registros.length, 0);
  comecar(e, 'Y'); C.pausar(e, min(4)); C.continuar(e, min(20)); C.encerrar(e, { desfecho: 'avancou', categoria: 'foco' }, min(26), SEGUNDA);
  assert.deepEqual(e.tempo.registros.map((r) => [r.cat, r.de, r.ate]), [['foco', T0, min(4)], ['foco', min(20), min(26)]]);
});

test('"tá difícil": a versão mínima e a troca ficam como avanço', () => {
  const e = novo(); const h = habito(e, { minimo: 'Alongar por 5 minutos' }); C.anotar(e, 'Beber água', SEGUNDA);
  comecar(e, 'Treinar'); assert.equal(C.menores(e, e.comeca.rodada, SEGUNDA)[0].nome, 'Beber água');
  C.encolher(e); assert.equal(e.comeca.rodada.micro, 'Alongar por 5 minutos');
  const s = C.encerrar(e, { desfecho: 'minimo', microFeito: true }, min(5), SEGUNDA);
  assert.deepEqual([h.marcas[SEGUNDA], s.dificil, C.destravou(s), s.xp], ['minimo', true, true, C.XP.micro]);
  const p = Q.criar(e, { nome: 'Grande', lugar: 'fazer' }, SEGUNDA); comecar(e, 'Grande'); const t = C.encerrar(e, { desfecho: 'avancou' }, min(1), SEGUNDA);
  assert.ok(C.destravou(t)); assert.equal(p.situacao, 'aberta'); assert.equal(C.resumo(e, SEGUNDA, SEGUNDA).destravadas, 2);
});
test('XP: a conta é visível, e parada há 7 dias ainda não é mais de 7', () => {
  const feito = (quando) => { const e = novo(); Q.criar(e, { nome: 'P', lugar: 'fazer' }, SEGUNDA); comecar(e, 'P', {}, quando); return C.encerrar(e, { desfecho: 'avancou', microFeito: true }, min(10), quando); };
  assert.deepEqual(C.conta(feito(dia(7))), [['micro-passo', 10], ['timer completo', 15]]); assert.equal(feito(dia(8)).xp, 45);
  const e = novo(); Q.criar(e, { nome: 'P', lugar: 'fazer' }, SEGUNDA); comecar(e, 'P', {}, dia(30)); assert.equal(C.encerrar(e, { desfecho: 'parou' }, min(1), dia(30)).xp, 0);
  assert.equal(achar(e, 'P', dia(31)).parada, 1, 'mexer nela reinicia a contagem');
});
test('XP nunca diminui: dia parado, desfecho fraco, meta excluída, backup antigo e lista cheia', () => {
  let e = novo(); const m = resultado(e, { passo: 'Agendar' }); comecar(e, 'Agendar'); C.encerrar(e, { desfecho: 'avancou', microFeito: true }, min(10), SEGUNDA);
  const x = C.xp(e); assert.equal(x, 25);
  assert.equal(C.xp(modelo.limparEstado(e, dia(200))), x); assert.equal(C.nivel(C.xp(e)).xp, x);
  comecar(e, 'Agendar'); C.encerrar(e, { desfecho: 'parou' }, min(1), dia(90)); assert.equal(C.xp(e), x);
  metas.excluir(e, m.id); assert.equal(C.xp(modelo.limparEstado(e, SEGUNDA)), x);
  const antigo = B.ler(readFileSync(new URL('./backups/v1.3.0.json', import.meta.url), 'utf8'), SEGUNDA).estado; e = B.aplicar(e, antigo, 'juntar', SEGUNDA); assert.equal(C.xp(e), x); assert.equal(C.xp(B.aplicar(e, structuredClone(e), 'juntar', SEGUNDA)), x);
  const [s] = e.comeca.sessoes; e.comeca.sessoes = Array.from({ length: 20010 }, (_, k) => ({ ...s, id: `s${k}`, xp: 1 })); const c = modelo.limparEstado(e, SEGUNDA);
  assert.equal(c.comeca.sessoes.length, 20000); assert.equal(C.xp(c), 20010); assert.equal(C.xp(modelo.limparEstado(c, SEGUNDA)), 20010);
});
test('níveis sobem com o XP, e o último não tem teto', () => {
  assert.deepEqual([0, 49, 50, 2000, 9999].map((x) => C.nivel(x).n), [1, 1, 2, 10, 10]); assert.deepEqual([C.nivel(25).falta, C.nivel(25).fracao, C.nivel(9999).fracao], [25, 0.5, 1]);
  assert.equal(new Set(C.NIVEIS.map(([, n]) => n)).size, 10);
});
test('resumo do dia e da semana, com a maior vitória', () => {
  const e = novo(); Q.criar(e, { nome: 'Velha', lugar: 'fazer' }, SEGUNDA); C.anotar(e, 'Nova', dia(9));
  comecar(e, 'Velha', {}, dia(9)); C.encerrar(e, { desfecho: 'concluiu' }, min(5), dia(9)); comecar(e, 'Nova', {}, dia(10)); C.encerrar(e, { desfecho: 'concluiu' }, min(10), dia(10));
  const r = C.resumo(e, dia(7), dia(13)); assert.deepEqual([r.destravadas, r.ms, r.vitoria.nome], [2, 15 * C.MIN, 'Velha']); assert.equal(C.fraseDaVitoria(r.vitoria), 'Velha: estava parada há 9 dias e concluída');
  assert.deepEqual([C.resumo(e, dia(10), dia(10)).destravadas, C.resumo(e, dia(11), dia(11)).vitoria], [1, null]);
});
test('conquistas entram na parede que já existe e não saem dela', () => {
  const e = novo(); Q.criar(e, { nome: 'Velha', lugar: 'fazer' }, SEGUNDA); comecar(e, 'Velha', {}, dia(9)); C.encerrar(e, { desfecho: 'avancou' }, min(5), dia(9));
  assert.deepEqual(conquistas.conferir(e, dia(9)).map((c) => c.titulo), ['Deu a partida', 'Tirou a poeira']); conquistas.conferir(e, dia(60)); assert.equal(conquistas.visiveis(e).length, 2);
});

for (const v of ['1.0.0', '1.2.0', '1.3.0']) test(`backup da v${v}, feito com o código dela, entra sem perder nada`, () => {
  const bruto = readFileSync(new URL(`./backups/v${v}.json`, import.meta.url), 'utf8'); const antes = JSON.parse(bruto); assert.equal(antes.versao, v);
  const { estado } = B.ler(bruto, '2027-03-11');
  for (const [k, x] of Object.entries(antes.estado)) if (k !== 'formato') assert.deepEqual(estado[k], x, k);
  assert.equal(C.xp(estado), 0); assert.ok(C.tarefas(estado, '2027-03-11').length > 0);
});
test('backup novo volta igual, com o timer rodando, e dado torto não derruba o resto', () => {
  const e = novo(); habito(e); C.anotar(e, 'X', SEGUNDA); C.anotar(e, 'Y', SEGUNDA); C.definirPerfil(e, achar(e, 'Treinar').chave, { minutos: 5, energia: 'baixa' });
  comecar(e, 'X'); C.encerrar(e, { desfecho: 'avancou' }, min(5), SEGUNDA); comecar(e, 'Y'); C.pausar(e, min(2));
  const b = JSON.parse(B.exportar(e)); assert.equal(b.formato, 5); const r = B.ler(JSON.stringify(b), SEGUNDA); assert.deepEqual(r.estado, e); assert.equal(r.resumo.partidas, 1);
  b.estado.comeca = { opcoes: 3, filtros: { tempo: 7 }, avulsas: [null, { nome: '' }], perfis: { 'x:y': { minutos: 5, energia: 'baixa' } }, rodada: { nome: 'x', inicio: 'ontem' }, sessoes: [{ nome: 'ok', xp: 'muito', tipo: '<b>' }, 4], xpAntes: -5 };
  const c = B.ler(JSON.stringify(b), SEGUNDA).estado.comeca; assert.deepEqual([c.filtros.tempo, c.avulsas.length, c.perfis, c.rodada, c.sessoes.length, c.sessoes[0].xp, c.xpAntes], [15, 0, {}, null, 1, 0, 0]);
});
test('versão antiga recusa backup deste formato', () => { const b = JSON.parse(B.exportar(novo())); b.formato += 1; assert.match(B.ler(JSON.stringify(b), SEGUNDA).erro, /versão mais nova/); });

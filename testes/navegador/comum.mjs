import { test as base, expect } from '@playwright/test';
export { expect };
export const QUARTA = '2027-03-10T19:10:00-03:00';

/** Página com o relógio parado numa quarta à noite, que acusa erro no console e qualquer pedido para fora do endereço do app. */
export const test = base.extend({
  page: async ({ page }, usar) => {
    const problemas = [];
    page.on('pageerror', (e) => problemas.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') problemas.push(m.text()); });
    page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(r.url())) problemas.push(`pedido para fora: ${r.url()}`); });
    await page.clock.setFixedTime(new Date(QUARTA));
    await usar(page);
    expect(problemas).toEqual([]);
  }
});

/** Conta uma história inventada de dez semanas e deixa salva. Serve para os testes e para as capturas do README. */
export function viverNaPagina() {
  const { M27 } = globalThis;
  const { metas, datas: D, loja, conquistas, recuperacao: V, revisoes: R } = M27;
  const hoje = D.hoje(); const inicio = '2027-01-04'; const fim = '2027-12-31';
  const e = M27.modelo.estadoInicial(inicio);
  Object.assign(e.abertura, { feita: true, passo: 3, conquistar: 'Uma reserva que me deixe tranquilo e um curso terminado.', reduzir: 'Tela até tarde.', ser: 'Alguém com mais energia e menos pressa.' });
  const treino = metas.criar(e, 'habito', { nome: 'Fazer exercício', area: 'corpo', porque: 'Ter mais disposição no dia a dia.', passo: 'Separar a roupa na noite anterior.', prazo: fim, vezes: 3, minimo: 'Exercício de 20 minutos' }, inicio, { foco: true });
  const leitura = metas.criar(e, 'habito', { nome: 'Ler antes de dormir', area: 'mente', porque: 'Desligar a cabeça.', prazo: fim, vezes: 5 }, inicio);
  const reserva = metas.criar(e, 'resultado', { nome: 'Montar uma reserva', area: 'dinheiro', porque: 'Dormir tranquilo quando aparecer um imprevisto.', passo: 'Agendar a transferência do dia 5.', prazo: fim, alvo: 6000, atual: 0, unidade: 'R$' }, inicio, { foco: true });
  const curso = metas.criar(e, 'projeto', { nome: 'Terminar um curso', area: 'carreira', porque: 'Abrir uma porta nova.', passo: 'Assistir à aula 9.', prazo: '2027-06-30', etapas: ['Escolher o curso', 'Primeira metade das aulas', 'Segunda metade das aulas', 'Projeto final'] }, inicio, { foco: true });
  metas.criar(e, 'projeto', { nome: 'Publicar oito vídeos', area: 'canal', prazo: '2027-08-31', etapas: ['Vídeo 1', 'Vídeo 2', 'Vídeo 3', 'Vídeo 4', 'Vídeo 5', 'Vídeo 6', 'Vídeo 7', 'Vídeo 8'] }, inicio);
  metas.criar(e, 'resultado', { nome: 'Almoços em família', area: 'casa', prazo: fim, alvo: 24, atual: 0, unidade: 'almoços' }, inicio);
  const tela = metas.criar(e, 'limite', { nome: 'Menos tela à noite', area: 'lazer', maximo: 5, periodo: 'semana', unidade: 'horas' }, inicio);
  for (let k = 0; D.somar(inicio, k) < hoje; k++) {
    const dia = D.somar(inicio, k); const semana = Math.floor(k / 7);
    if ([0, 2, 4].includes(k % 7) && semana < 9 && semana !== 5) metas.marcar(e, treino.id, dia, semana % 3 === 2 && k % 7 === 4 ? 'minimo' : 'feito', hoje);
    if (k % 7 < 5 && semana < 9) metas.marcar(e, leitura.id, dia, 'feito', hoje);
    if (k % 14 === 1) metas.registrarValor(e, reserva.id, 230 * (k + 13) / 14, dia);
    if (k === 10 || k === 41) metas.alternarEtapa(e, curso.id, curso.etapas[k === 10 ? 0 : 1].id, dia);
    conquistas.conferir(e, dia);
  }
  metas.marcar(e, treino.id, '2027-03-08', 'feito', hoje);
  metas.registrarUso(e, tela.id, 2, '2027-03-09');
  V.abrir(e, { meta: leitura.id, data: '2027-03-11', hora: 1170, fazer: 'Ler 2 páginas', passos: ['Imprevisto acontece. O horário novo já desvia dele.', 'Faça a parte pequena: Ler 2 páginas.', 'O que ficou para trás não se soma ao próximo dia.'], motivo: 'imprevisto' }, hoje);
  V.ajustarSemana(e, leitura.id, 4, hoje);
  Object.assign(R.abrir(e, 'semana', '2027-02-22'), { avancei: 'Terminei a primeira metade do curso.', foco: 'Dormir mais cedo.', feitaEm: '2027-02-28' });
  const mes = R.abrir(e, 'mes', '2027-02'); mes.feitaEm = '2027-03-01'; mes.areas.corpo = { nota: 4, texto: 'Voltei depois da semana parada.' }; mes.areas.dinheiro = { nota: 3, texto: '' };
  e.carta = { texto: 'Oi. Se você está lendo isto em dezembro, chegamos.\n\nEspero que a reserva exista e que o curso tenha acabado. Mais do que isso, espero que você tenha voltado todas as vezes em que parou.', em: '2027-01-06' };
  const Q = M27.prioridades;
  for (const [nome, lugar, data, meta] of [['Marcar o check-up', 'fazer', '2027-03-11', treino.id], ['Renovar o documento', 'agendar', '2027-03-12'], ['Assistir à aula 9', 'agendar', '2027-03-20', curso.id], ['Organizar as fotos da viagem', 'agendar'], ['Responder a pesquisa do condomínio', 'encurtar', '2027-03-11'], ['Comparar mais modelos de cadeira', 'soltar'], ['Ideia: jantar com os amigos', '']]) Q.criar(e, { nome, lugar, data, meta }, '2027-03-08');
  Q.fechar(e, Q.criar(e, { nome: 'Pagar a conta de luz', lugar: 'fazer' }, '2027-03-08').id, 'feita', '2027-03-09');
  // Três partidas do Começa Aí!: uma ontem e duas hoje.
  const C = M27.comeca; const jogar = (nome, dia, hora, minutos, fim) => { const t0 = M27.tempo.meiaNoite(dia) + hora * 36e5; C.iniciar(e, C.tarefas(e, dia).find((t) => t.nome === nome), { micro: 'Abrir e deixar pronto', minutos: 10 }, t0, dia); C.encerrar(e, { microFeito: true, ...fim }, t0 + minutos * 6e4, dia); };
  Q.criar(e, { nome: 'Trocar a senha do banco', lugar: 'fazer' }, '2027-02-20'); C.anotar(e, 'Regar as plantas', '2027-03-09');
  jogar('Trocar a senha do banco', '2027-03-09', 20, 12, { desfecho: 'concluiu' }); jogar('Regar as plantas', hoje, 8, 6, { desfecho: 'concluiu' }); jogar('Agendar a transferência do dia 5.', hoje, 12, 10, { desfecho: 'avancou' });
  conquistas.conferir(e, hoje);
  e.comeca.opcoes.som = false; // abrir o áudio é lento em máquina de teste; o giro com animação liga
  // Dez dias de registros de tempo, com um experimento combinado na semana de 1 de março.
  const P = M27.tempo; const agora = Date.now();
  for (let k = 0; k < 10; k++) {
    const zero = P.meiaNoite(D.somar('2027-03-01', k)); const util = k % 7 < 5;
    const blocos = util ? [['foco', 9, 3], ['espera', 12, 0.5], ['foco', 13.5, 2.5 + (k % 3) / 2], ['tarefa', 17, 0.75], ['casa', 18, 1], ['rolagem', k % 2 ? 21 : 21.5, k < 7 ? 1.25 : 0.5]] : [['casa', 10, 2.5], ['canal', 14, 2], ['descanso', 16.5, 2], ['rolagem', 22, 2.5], ['jogo', 20, 1.5]];
    for (const [cat, h, horas] of blocos) P.registrar(e, { cat, de: zero + h * P.HORA, ate: zero + (h + horas) * P.HORA }, agora);
  }
  P.definirDuracao(e, treino.id, 60); P.definirDuracao(e, curso.id, 45);
  P.combinar(e, '2027-03-01', P.meiaNoite('2027-03-08') - 1);
  P.comecar(e, 'casa', agora - 47 * P.MIN);
  loja.estado = M27.modelo.limparEstado(e, hoje);
  loja.ajustar(() => {});
  return { treino: treino.id, leitura: leitura.id, reserva: reserva.id, curso: curso.id, tela: tela.id };
}
export async function comHistoria(page) {
  await page.goto('./');
  const ids = await page.evaluate(viverNaPagina);
  await page.reload();
  await expect(page.locator('.anel')).toBeVisible();
  return ids;
}
export const ir = async (page, destino) => { await page.evaluate((t) => { location.hash = t; }, destino); await expect(page.locator('#tela')).toHaveAttribute('data-tela', destino.split('/')[0]); };
export const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('meu-2027')));

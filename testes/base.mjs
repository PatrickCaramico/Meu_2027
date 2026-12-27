/* Carrega os módulos de lógica na ordem do index.html e traz ajudantes para montar um estado de teste. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const COM_TELA = /^(tela-|loja$|ui$|app$|versoes$|inicio$|tema$)/;
export const ordemNaPagina = [...readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/src="js\/([\w-]+)\.js"/g)].map((m) => m[1]);
for (const f of ordemNaPagina) if (!COM_TELA.test(f)) require(`../js/${f}.js`);

export const { M27 } = globalThis;
export const SEGUNDA = '2027-01-04'; // uma segunda-feira qualquer
export const dia = (n) => M27.datas.somar(SEGUNDA, n);
export const novo = (hoje = SEGUNDA) => M27.modelo.estadoInicial(hoje);
export const habito = (e, extra = {}, hoje = SEGUNDA) => M27.metas.criar(e, 'habito', { nome: 'Treinar', area: 'corpo', vezes: 3, ...extra }, hoje);
export const resultado = (e, extra = {}, hoje = SEGUNDA) => M27.metas.criar(e, 'resultado', { nome: 'Reserva', area: 'dinheiro', alvo: 5200, atual: 0, unidade: 'R$', prazo: '2027-12-31', ...extra }, hoje);
/** Marca os dias (contados a partir de SEGUNDA). */
export const marcar = (e, m, ...dias) => dias.forEach((n) => M27.metas.marcar(e, m.id, dia(n), 'feito', '2099-01-01'));

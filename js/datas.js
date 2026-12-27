/* Meu 2027: datas como texto AAAA-MM-DD, sempre no fuso do aparelho. A semana começa na segunda. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const ANO = 2027;
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const p2 = (n) => String(n).padStart(2, '0');
  const partes = (s) => s.split('-').map(Number);
  const iso = (d) => `${String(d.getFullYear()).padStart(4, '0')}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const utc = (s) => { const [a, m, d] = partes(s); return Date.UTC(a, m - 1, d); };
  const deUtc = (n) => new Date(n).toISOString().slice(0, 10);

  const hoje = () => iso(new Date());
  /** Minutos desde a meia-noite. */
  const agora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const valida = (s) => typeof s === 'string' && /^(19|20)\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(utc(s)) && deUtc(utc(s)) === s;
  const somar = (s, n) => deUtc(utc(s) + n * 864e5);
  /** Dias de `a` até `b`. */
  const dif = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const diaSemana = (s) => new Date(utc(s)).getUTCDay();
  const segunda = (s) => somar(s, -((diaSemana(s) + 6) % 7));
  const mes = (s) => s.slice(0, 7);
  const fimDoMes = (m) => { const [a, n] = m.split('-').map(Number); return deUtc(Date.UTC(a, n, 0)); };

  const curta = (s) => { const [a, m, d] = partes(s); return `${d} ${MESES[m - 1].slice(0, 3)}${a === ANO ? '' : ` ${a}`}`; };
  const longa = (s) => { const [, m, d] = partes(s); return `${DIAS[diaSemana(s)]}, ${d} de ${MESES[m - 1]}`; };
  const nomeMes = (m) => { const [a, n] = m.split('-').map(Number); return `${MESES[n - 1]} de ${a}`; };
  const hora = (min) => `${Math.floor(min / 60)}h${min % 60 ? p2(min % 60) : ''}`;
  function relativa(s, base) {
    const n = dif(base, s);
    if (n === 0) return 'hoje';
    if (n === 1) return 'amanhã';
    if (n === -1) return 'ontem';
    return n > 1 && n < 7 ? DIAS[diaSemana(s)] : curta(s);
  }

  /** Onde estamos no ano do painel. `restam` não conta o dia de hoje. */
  function progressoDoAno(h) {
    const inicio = `${ANO}-01-01`; const fim = `${ANO}-12-31`;
    const total = dif(inicio, fim) + 1;
    if (h < inicio) return { fase: 'antes', faltam: dif(h, inicio), dia: 0, total, restam: total, fracao: 0 };
    if (h > fim) return { fase: 'depois', faltam: 0, dia: total, total, restam: 0, fracao: 1 };
    const dia = dif(inicio, h) + 1;
    return { fase: 'durante', faltam: 0, dia, total, restam: total - dia, fracao: dia / total };
  }
  M27.datas = { ANO, DIAS, MESES, hoje, agora, valida, somar, dif, diaSemana, segunda, mes, fimDoMes, curta, longa, nomeMes, hora, relativa, progressoDoAno };
})();

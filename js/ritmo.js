/* Meu 2027: ritmo necessário e projeção das metas de resultado. Funciona para subir (guardar dinheiro) e para descer (pagar uma dívida). */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const D = M27.datas; const T = M27.texto;
  const MES = 365.25 / 12;
  const JANELA = 56; // o "ritmo atual" olha no máximo as últimas 8 semanas
  const QUASE = 1e-9;

  /** Valor da meta no fim do dia `data`. */
  function valorEm(m, data) {
    let v = m.inicial;
    for (const h of m.historico) { if (h.data > data) break; v = h.valor; }
    return v;
  }
  const sentido = (m) => (m.alvo < m.inicial ? -1 : 1);

  function calcular(m, hoje) {
    const s = sentido(m);
    const falta = Math.max(0, (m.alvo - m.atual) * s);
    const r = { falta, estado: 'sem-prazo', dias: null, porSemana: null, porMes: null, atualPorSemana: null, projecao: null, chegada: null };
    if (falta < QUASE) return { ...r, falta: 0, estado: 'concluida' };

    const desde = m.criadaEm > D.somar(hoje, -JANELA) ? m.criadaEm : D.somar(hoje, -JANELA);
    const vividos = D.dif(desde, hoje);
    const porDia = vividos >= 7 ? ((m.atual - valorEm(m, desde)) * s) / vividos : null; // antes de uma semana, seria chute
    if (porDia !== null) {
      r.atualPorSemana = porDia * 7;
      const ate = porDia > QUASE ? Math.ceil(falta / porDia - QUASE) : Infinity;
      if (ate <= 3650) r.chegada = D.somar(hoje, ate);
    }
    if (!m.prazo) return r;

    r.dias = D.dif(hoje, m.prazo);
    if (r.dias < 0) return { ...r, estado: 'vencida' };
    r.porSemana = falta / Math.max(1, r.dias / 7); // na última semana, falta o que falta
    if (r.dias >= 31) r.porMes = falta / (r.dias / MES);
    if (porDia === null) return { ...r, estado: 'cedo' };
    r.projecao = m.atual + s * porDia * r.dias;
    r.estado = porDia <= QUASE ? 'parada' : porDia * r.dias >= falta - QUASE ? 'no-ritmo' : 'abaixo';
    return r;
  }

  /** As contas em frases: { necessario, projecao }. */
  function frases(m, hoje) {
    const r = calcular(m, hoje);
    const v = (n) => T.valor(n, m.unidade);
    if (r.estado === 'concluida') return { necessario: 'Você chegou lá.', projecao: '' };
    if (r.estado === 'sem-prazo') return { necessario: `Faltam ${v(r.falta)}. Com um prazo, dá para calcular o ritmo.`, projecao: '' };
    if (r.estado === 'vencida') return { necessario: `Faltam ${v(r.falta)}, e o prazo era ${D.curta(m.prazo)}. Um prazo novo refaz a conta.`, projecao: '' };
    const partes = r.porMes ? `${v(r.porMes)} por mês, ou ${v(r.porSemana)} por semana,` : r.dias > 7 ? `${v(r.porSemana)} por semana` : '';
    const necessario = `Faltam ${v(r.falta)}${partes ? `: ${partes}` : ''} até ${D.curta(m.prazo)}.`;
    if (r.estado === 'cedo') return { necessario, projecao: 'A projeção aparece depois de uma semana de registros.' };
    if (r.estado === 'parada') return { necessario, projecao: 'Sem avanço nas últimas semanas, ainda não há ritmo para projetar.' };
    const ritmo = `No ritmo atual, de ${v(r.atualPorSemana)} por semana,`;
    if (r.estado === 'no-ritmo') return { necessario, projecao: `${ritmo} você chega em ${D.curta(r.chegada)}.` };
    return { necessario, projecao: `${ritmo} você teria ${v(r.projecao)} no prazo${r.chegada ? ` e chegaria em ${D.curta(r.chegada)}` : ''}.` };
  }
  M27.ritmo = { calcular, frases, valorEm, sentido };
})();

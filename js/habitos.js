/* Meu 2027: semanas e sequência dos hábitos.
   A sequência conta semanas cumpridas e não zera por um tropeço: uma semana parcial ou uma semana vazia só pausam a contagem.
   Ela recomeça depois de duas semanas vazias seguidas, e a melhor sequência e o total nunca se perdem. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const D = M27.datas;
  const LIMITE = 520; // semanas olhadas para trás

  const alvoDa = (m, seg) => m.ajustes[seg] || m.vezes;
  const dias = (seg) => [0, 1, 2, 3, 4, 5, 6].map((k) => D.somar(seg, k));
  const feitasNa = (m, seg) => dias(seg).filter((d) => m.marcas[d]).length;
  const emPausa = (m, data) => m.pausas.some((p) => p.de <= data && data <= p.ate);
  const semanaPausada = (m, seg) => m.pausas.some((p) => p.de <= D.somar(seg, 6) && seg <= p.ate);

  /** Uma semana inteira: 'cumprida', 'parcial', 'vazia' ou 'fora' (pausada, ou a semana em que o hábito nasceu). */
  function semana(m, seg) {
    const feitas = feitasNa(m, seg);
    const alvo = alvoDa(m, seg);
    let estado = feitas >= alvo ? 'cumprida' : feitas ? 'parcial' : 'vazia';
    if (estado !== 'cumprida' && (semanaPausada(m, seg) || seg <= D.segunda(m.criadaEm))) estado = 'fora';
    return { seg, feitas, alvo, estado };
  }

  function sequencia(m, hoje) {
    const estaSemana = D.segunda(hoje);
    const marcas = Object.keys(m.marcas).filter((d) => d <= hoje).sort();
    let seg = D.segunda(marcas[0] && marcas[0] < m.criadaEm ? marcas[0] : m.criadaEm);
    if (D.dif(seg, estaSemana) > LIMITE * 7) seg = D.somar(estaSemana, -LIMITE * 7);
    let atual = 0; let melhor = 0; let vazias = 0; let recomecou = false;
    for (; seg <= estaSemana; seg = D.somar(seg, 7)) {
      const { estado } = semana(m, seg);
      if (estado === 'cumprida') { atual += 1; vazias = 0; melhor = Math.max(melhor, atual); recomecou = false; } else if (seg < estaSemana) {
        if (estado === 'parcial') vazias = 0;
        if (estado === 'vazia' && ++vazias === 2) { recomecou = atual > 0 || recomecou; atual = 0; }
      }
    }
    return { atual, melhor, total: marcas.length, vazias, recomecou };
  }

  /** Como está a semana de hoje: 'pausada', 'cumprida', 'furou' (não cabe mais), 'volta' (a anterior ficou vazia e esta ainda não começou) ou 'cabe'. */
  function situacao(m, hoje) {
    const seg = D.segunda(hoje);
    const { feitas, alvo } = semana(m, seg);
    const livres = dias(seg).filter((d) => d >= hoje && !m.marcas[d]).length;
    const faltam = Math.max(0, alvo - feitas);
    const estreia = seg <= D.segunda(m.criadaEm);
    let estado = 'cabe';
    if (emPausa(m, hoje)) estado = 'pausada';
    else if (!faltam) estado = 'cumprida';
    else if (!estreia && faltam > livres) estado = 'furou';
    else if (!feitas && semana(m, D.somar(seg, -7)).estado === 'vazia') estado = 'volta';
    return { seg, feitas, alvo, faltam, livres, estreia, ajustada: alvo !== m.vezes, feitoHoje: m.marcas[hoje] || '', estado };
  }
  M27.habitos = { alvoDa, dias, feitasNa, emPausa, semana, sequencia, situacao };
})();

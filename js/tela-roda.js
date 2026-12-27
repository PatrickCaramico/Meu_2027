/* Meu 2027: a roda do Vem Girar! em SVG, com giro, ponteiro e som. O resultado é lido de onde a roda parou, então a tela e o sorteio não divergem. */
(function () {
  'use strict';
  const M27 = (globalThis.M27 = globalThis.M27 || {});
  const { comeca: C, ui: { esc, $ } } = M27;
  const MS = 4200; const VOLTAS = 6;
  const COM_NOME = 10; // com mais fatias, só o número cabe
  let rot = 0; let vez = 0;

  /* ---------- Desenho ---------- */
  const ponto = (r, a) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
  /** `lista` traz { nome, area }. A roda é só imagem: quem lê a tela usa a lista numerada ao lado. */
  function desenhar(lista, destaque = -1) {
    const n = lista.length; const passo = C.VOLTA / n;
    if (!rot) rot = -passo / 2;
    const corta = (t) => { const max = 15; return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t; };
    const fatias = lista.map((t, k) => {
      const a = k * passo; const cor = t.area ? ` data-cor="${M27.areas[t.area].cor}"` : '';
      const forma = n === 1 ? '<circle cx="100" cy="100" r="92"/>' : `<path d="M100 100L${ponto(92, a)}A92 92 0 ${passo > Math.PI ? 1 : 0} 1 ${ponto(92, a + passo)}Z"/>`;
      return `<g class="fatia${destaque >= 0 && destaque !== k ? ' apagada' : ''}"${cor}>${forma}<text x="179" y="100" transform="rotate(${(((a + passo / 2) * 180) / Math.PI).toFixed(2)} 100 100)">${n > COM_NOME ? k + 1 : esc(corta(t.nome))}</text></g>`;
    }).join('');
    return `<div class="roda" aria-hidden="true"><svg class="disco" viewBox="0 0 200 200" style="transform:rotate(${rot}rad)">${fatias}</svg><svg class="cubo" viewBox="0 0 200 200"><circle class="aro" cx="100" cy="100" r="95"/><circle class="miolo-r" cx="100" cy="100" r="17"/><path class="l2" d="M91 97h4c6 0 3 8 8 8s2-8 8-8"/></svg><i class="ponteiro"></i></div>`;
  }

  /* ---------- Som ---------- */
  let audio = null; let ultimo = 0;
  const comSom = () => M27.loja.estado.comeca.opcoes.som;
  function abrir() { const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext; if (!audio && Ctx && comSom()) audio = new Ctx(); }
  /** Abrir o áudio pode prender a página por um instante, então isso acontece com a tela parada, antes do primeiro toque. */
  let marcado = false;
  function preparar() {
    if (audio || marcado || !comSom()) return;
    marcado = true;
    (globalThis.requestIdleCallback || ((f) => setTimeout(f, 400)))(() => { marcado = false; try { abrir(); } catch (_) { audio = null; } });
  }
  /** Só dentro de um toque: é quando o navegador libera o som. */
  function acordar() {
    if (!comSom()) return;
    try {
      abrir();
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    } catch (_) { audio = null; }
  }
  function nota(freq, inicio, dura, volume) {
    const o = audio.createOscillator(); const g = audio.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(freq, inicio);
    g.gain.setValueAtTime(0.0001, inicio); g.gain.exponentialRampToValueAtTime(volume, inicio + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);
    o.connect(g).connect(audio.destination); o.start(inicio); o.stop(inicio + dura + 0.02);
  }
  const mudo = () => !comSom() || !audio || audio.state !== 'running';
  function clique() { if (mudo() || audio.currentTime - ultimo < 0.032) return; ultimo = audio.currentTime; nota(1200, ultimo, 0.035, 0.1); }
  function acorde(notas) { if (!mudo()) notas.forEach((f, k) => nota(f, audio.currentTime + 0.02 + k * 0.09, 0.5, 0.1)); }

  /* ---------- Giro ---------- */
  const semMovimento = () => !M27.loja.estado.comeca.opcoes.animacao || matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Gira até uma fatia sorteada entre `n` e devolve o índice de onde parou, ou -1 se a pessoa saiu da tela no meio. `alvo` evita repetir a que acabou de ser recusada. */
  function girar(n, alvo) {
    const minha = ++vez;
    const de = rot % C.VOLTA; const ate = C.rotacaoAte(n, alvo, de, VOLTAS);
    const parar = () => { rot = ate; return C.noPonteiro(n, rot); };
    const disco = $('.disco'); const ponteiro = $('.ponteiro');
    if (semMovimento() || !disco) return Promise.resolve(parar());
    return new Promise((ok) => {
      const inicio = performance.now(); let antes = inicio; let sob = C.noPonteiro(n, de); let ang = 0; let vel = 0; let fim = false;
      const acabar = () => { if (fim) return; fim = true; clearTimeout(reserva); ponteiro.style.transform = ''; ok(minha === vez ? parar() : -1); };
      const reserva = setTimeout(acabar, MS + 400); // com a aba escondida os quadros param; o giro termina mesmo assim
      const quadro = (agora) => {
        if (fim) return;
        const t = (agora - inicio) / MS;
        if (t >= 1 || minha !== vez) { acabar(); return; }
        const r = de + (ate - de) * C.curva(t); disco.style.transform = `rotate(${r}rad)`;
        const k = C.noPonteiro(n, r);
        if (k !== sob) { sob = k; vel = -950; clique(); }
        const dt = Math.min((agora - antes) / 1000, 0.034) / 4; antes = agora;
        for (let x = 0; x < 4; x++) { vel += (-1500 * ang - 34 * vel) * dt; ang = Math.max(-24, Math.min(8, ang + vel * dt)); }
        ponteiro.style.transform = `rotate(${ang.toFixed(2)}deg)`;
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    });
  }
  M27.roda = { desenhar, girar, cancelar: () => { vez++; }, preparar, acordar, vitoria: () => acorde([523.25, 659.25, 783.99, 1046.5]), sino: () => acorde([783.99, 659.25, 783.99]) };
})();

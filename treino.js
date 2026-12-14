/* Alonga — "Meu dia": alongamento + caminhada + treino no banco, com diário */
(function () {
  const KT = 'alonga_treino';
  const $ = (s, r = document) => r.querySelector(s);
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const dkeyMain = s => { const [y, m, d] = s.split('-').map(Number); return y + '-' + m + '-' + d; }; // formato do app principal
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 86400000);
  const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const dow = s => new Date(s + 'T12:00').getDay(); // 0 dom
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  let st = Object.assign({ start: today(), dias: [1, 3, 5], log: {}, carga: {} }, load(KT, {}));
  const persist = () => save(KT, st);
  const L = d => (st.log[d] = st.log[d] || { sets: {} });

  // ---------- exercícios ----------
  const EXS = {
    supino: { n: 'Supino reto com barra', img: 'supino', alvo: 'Peito, ombros e tríceps', carga: 'Só a barra nas 2 primeiras semanas',
      como: ['Deite com os olhos embaixo da barra, pés firmes no chão.', 'Desça a barra devagar até perto do peito (2 s).', 'Empurre para cima soltando o ar.'],
      cuidado: 'Sem ajudante: pare 2–3 repetições antes de não conseguir mais. Não aperte as presilhas, para poder inclinar a barra e soltar as anilhas se travar.' },
    agacha: { n: 'Agachamento até o banco', img: 'agacha', alvo: 'Pernas e glúteos', carga: 'Anilha de 5 kg no peito (ou sem peso)',
      como: ['Fique de costas para o banco, pés na largura dos ombros.', 'Leve o quadril para trás e sente de leve no banco.', 'Levante empurrando o chão, joelhos na direção dos pés.'],
      cuidado: 'Coluna reta e calcanhar no chão. Só encoste no banco, não desabe.' },
    remada: { n: 'Remada unilateral apoiada', img: 'remada', alvo: 'Costas e bíceps', carga: 'Anilha de 5 kg',
      como: ['Joelho e mão do mesmo lado apoiados no banco.', 'Costas retas, paralelas ao chão.', 'Puxe a anilha até o quadril, cotovelo rente ao corpo.'],
      cuidado: 'Faça as repetições de um lado e depois troque. Não gire o tronco.' },
    pelvica: { n: 'Elevação pélvica no banco', img: 'pelvica', alvo: 'Glúteos e posterior', carga: 'Anilha de 5 kg no quadril (ou sem peso)',
      como: ['Encoste a parte de cima das costas na lateral do banco.', 'Pés no chão, joelhos dobrados.', 'Suba o quadril até alinhar joelhos e ombros, segure 1 s.'],
      cuidado: 'Aperte o glúteo no alto, sem arquear a lombar.' },
    prancha: { n: 'Prancha', img: 'prancha', alvo: 'Abdômen e lombar', carga: 'Peso do corpo', tempo: true,
      como: ['Antebraços no chão, cotovelos embaixo dos ombros.', 'Corpo reto da cabeça ao calcanhar.', 'Respire normalmente.'],
      cuidado: 'Se doer a lombar, apoie os joelhos no chão.' },
    inclinado: { n: 'Supino inclinado com barra', img: 'inclinado', alvo: 'Peito alto e ombros', carga: 'Só a barra no começo',
      como: ['Encosto do banco a uns 30°.', 'Desça a barra até a parte de cima do peito.', 'Empurre para cima soltando o ar.'],
      cuidado: 'Mesmas regras do supino: pare antes da falha, presilhas folgadas.' },
    afundo: { n: 'Afundo (passada parada)', img: 'afundo', alvo: 'Pernas e glúteos', carga: 'Anilha de 2 kg em cada mão (ou sem peso)',
      como: ['Um pé à frente e outro atrás, tronco reto.', 'Desça até o joelho de trás quase tocar o chão.', 'Suba empurrando com o pé da frente.'],
      cuidado: 'Faça um lado e depois o outro. Se perder o equilíbrio, segure no banco.' },
    desenv: { n: 'Desenvolvimento sentado', img: 'desenv', alvo: 'Ombros e tríceps', carga: 'Anilha de 2 ou 3 kg em cada mão',
      como: ['Sente com o encosto do banco em pé.', 'Anilhas na altura dos ombros.', 'Empurre para cima e desça devagar.'],
      cuidado: 'Não arqueie as costas. Abdômen firme.' },
    rosca: { n: 'Rosca direta com barra', img: 'rosca', alvo: 'Bíceps', carga: 'Só a barra',
      como: ['Em pé, cotovelos colados no corpo.', 'Suba a barra até os ombros.', 'Desça devagar, sem balançar.'],
      cuidado: 'Se balançar o corpo, a carga está pesada.' },
    triceps: { n: 'Tríceps francês sentado', img: 'triceps', alvo: 'Tríceps', carga: 'Anilha de 3 ou 5 kg com as duas mãos',
      como: ['Sente no banco com o encosto em pé.', 'Segure a anilha atrás da cabeça, cotovelos para cima.', 'Estique os braços e volte devagar.'],
      cuidado: 'Segure firme a anilha. Cotovelos parados.' },
    abdominal: { n: 'Abdominal curto', img: 'abdominal', alvo: 'Abdômen', carga: 'Peso do corpo',
      como: ['Deitado, joelhos dobrados, pés no chão.', 'Tire só os ombros do chão, soltando o ar.', 'Desça devagar.'],
      cuidado: 'Mãos só apoiando a cabeça, sem puxar o pescoço.' }
  };
  const TREINOS = {
    A: { n: 'Treino A', ex: ['supino', 'agacha', 'remada', 'pelvica', 'prancha'] },
    B: { n: 'Treino B', ex: ['inclinado', 'afundo', 'desenv', 'rosca', 'triceps', 'abdominal'] }
  };
  // fases (dupla progressão, estilo StrongLifts/JEFIT, só que bem iniciante)
  function fase(w) {
    if (w < 2) return { n: 'Fase 1 · Aprender o movimento', series: 2, reps: '12', prancha: 20, desc: 'Carga leve. O foco é fazer certo, sem pressa.' };
    if (w < 4) return { n: 'Fase 2 · Ganhar volume', series: 3, reps: '12', prancha: 30, desc: 'Uma série a mais. Mesma carga.' };
    return { n: 'Fase 3 · Subir a carga aos poucos', series: 3, reps: '10–12', prancha: 45, desc: 'Fez 3 × 12 com folga? Na próxima, +2 kg (anilha de 2 kg de cada lado na barra, ou anilha maior).' };
  }
  const semana = d => Math.max(0, Math.floor(dayDiff(st.start, d) / 7));
  // dia de treino? alterna A/B (A-B-A, B-A-B)
  function treinoDo(d) {
    if (d < st.start || !st.dias.includes(dow(d))) return null;
    let n = 0;
    for (let x = st.start; x < d; x = addDays(x, 1)) if (st.dias.includes(dow(x))) n++;
    return n % 2 === 0 ? 'A' : 'B';
  }

  // ---------- integração com o resto do app ----------
  const alongouManha = d => load('alonga.days', []).includes(dkeyMain(d)) || !!(load('alonga_cam_cfg', {}).stretch || {})[d];
  const walksDo = d => load('alonga_walks', []).filter(w => w.d === d);
  function abrirRotina(id) { fechar(); setTimeout(() => { const b = document.querySelector('#routines [data-r="' + id + '"]'); if (b) b.click(); }, 80); }
  function abrirCaminhada(t) { fechar(); setTimeout(() => window.AlongaCam && window.AlongaCam.open(t), 80); }

  function statusDia(d) {
    const l = st.log[d] || { sets: {} }, tr = treinoDo(d);
    const manha = alongouManha(d) ? 2 : (l.manha || 0);
    const km = walksDo(d).reduce((s, w) => s + w.km, 0);
    const caminhou = km > 0 ? 2 : (l.cam || 0);
    let treino = null;
    if (tr) {
      const F = fase(semana(d)), tot = TREINOS[tr].ex.length * F.series;
      let feito = 0; TREINOS[tr].ex.forEach(e => { feito += (l.sets[e] || []).filter(Boolean).length; });
      treino = { tr, feito, tot, v: feito >= tot ? 2 : feito > 0 ? 1 : 0 };
    }
    const noite = l.noite || 0;
    return { manha, caminhou, km, treino, noite, l };
  }
  const ico = v => v === 2 ? '✅' : v === 1 ? '🟡' : '⬜';

  // ---------- UI ----------
  const css = `
  #diawrap{position:fixed;inset:0;z-index:9000;background:var(--bg,#fdf8f4);color:var(--ink,#2a1f2d);overflow:auto;font:16px/1.5 Nunito,system-ui,sans-serif;display:none;padding:0 0 40px}
  #diawrap.on{display:block}
  #diawrap .hd{position:sticky;top:0;background:var(--bg,#fdf8f4);padding:14px 16px 8px;display:flex;align-items:center;gap:10px;z-index:2;border-bottom:1px solid var(--line,#efe4dc)}
  #diawrap h2{margin:0;font-size:24px;font-weight:900;flex:1;color:#e8603c}
  #diawrap .x{background:transparent;color:var(--ink);font-size:22px;min-height:40px;padding:0 10px;border:0}
  #diawrap .tabs{display:flex;gap:6px;padding:10px 16px;overflow-x:auto}
  #diawrap .tabs button{background:var(--card,#fff);color:var(--ink);border:1px solid var(--line);min-height:40px;padding:0 14px;font-weight:800;white-space:nowrap;border-radius:12px}
  #diawrap .tabs button.on{background:#e8603c;color:#fff;border-color:#e8603c}
  #diawrap .body{padding:0 16px;max-width:640px;margin:0 auto}
  #diawrap .card{background:var(--card,#fff);border:1px solid var(--line,#efe4dc);border-radius:20px;padding:16px;margin:0 0 14px}
  #diawrap .card h3{margin:0 0 8px;font-size:18px;font-weight:900}
  #diawrap .muted{color:var(--soft,#6d5f6f);font-size:14px}
  #diawrap .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  #diawrap .btn{background:#1f8a8a;color:#fff;border:0;border-radius:14px;min-height:46px;padding:0 16px;font-weight:900;font-size:16px}
  #diawrap .btn.alt{background:#e8603c}
  #diawrap .btn.ghost{background:var(--card);color:var(--ink);border:1px solid var(--line)}
  #diawrap .btn.sm{min-height:38px;font-size:14px;padding:0 12px}
  #diawrap .step{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)}
  #diawrap .step:last-child{border-bottom:0}
  #diawrap .step .n{width:34px;height:34px;border-radius:50%;background:#e8603c;color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none}
  #diawrap .step .t{flex:1}
  #diawrap .dxe{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--line)}
  #diawrap .dxe img{width:96px;height:96px;image-rendering:pixelated;border-radius:14px;background:#fff;flex:none;border:1px solid var(--line);object-fit:contain}
  #diawrap .sets{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
  #diawrap .sets button{min-width:44px;min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:900}
  #diawrap .sets button.on{background:#1f8a8a;color:#fff;border-color:#1f8a8a}
  #diawrap input,#diawrap select,#diawrap textarea{font:inherit;min-height:40px;border-radius:12px;border:1px solid var(--line);padding:0 10px;background:var(--card);color:var(--ink)}
  #diawrap textarea{width:100%;min-height:70px;padding:8px 10px;box-sizing:border-box}
  #diawrap table{width:100%;border-collapse:collapse;font-size:15px}
  #diawrap td,#diawrap th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
  #diawrap .seg{display:flex;gap:6px;flex-wrap:wrap}
  #diawrap .seg button{min-height:38px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:800}
  #diawrap .seg button.on{background:#e8603c;color:#fff;border-color:#e8603c}
  #diawrap .timer{position:sticky;bottom:12px;background:#1f8a8a;color:#fff;border-radius:16px;padding:12px 16px;font-weight:900;font-size:20px;display:none;justify-content:space-between;align-items:center;margin-top:10px}
  #diawrap .timer.on{display:flex}
  #diawrap ul{margin:0;padding-left:20px}
  #diawrap .big{font-size:40px;font-weight:900;color:#1f8a8a;line-height:1}
  #diawrap .dxa{width:200px;height:200px;image-rendering:pixelated;display:block;margin:0 auto 10px;background:#fff;border-radius:14px}
  #diawrap .dxs{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;margin-top:8px}
  `;
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
  const wrap = document.createElement('div'); wrap.id = 'diawrap';
  wrap.innerHTML = `
    <div class="hd"><h2>Meu dia</h2><button class="x" id="diax" aria-label="Fechar">✕</button></div>
    <div class="tabs">
      <button data-t="hoje" class="on">Hoje</button><button data-t="treino">Treino</button>
      <button data-t="semana">Semana</button><button data-t="diario">Diário</button><button data-t="dicas">Dicas</button>
    </div>
    <div class="body"><div id="dv"></div></div>`;
  document.body.appendChild(wrap);
  const V = $('#dv', wrap);
  let tab = 'hoje', tmr = null, tmrEnd = 0;
  function abrir(t) { wrap.classList.add('on'); show(t || 'hoje'); }
  function fechar() { wrap.classList.remove('on'); }
  function show(t) { tab = t; wrap.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); ({ hoje, treino, semana: semanaV, diario, dicas })[t](); }
  wrap.querySelectorAll('.tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
  $('#diax', wrap).onclick = fechar;

  // ---------- Hoje ----------
  function hoje() {
    const d = today(), s = statusDia(d), w = semana(d), F = fase(w);
    const tr = s.treino;
    V.innerHTML = `
      <div class="card"><h3>${DIAS[dow(d)]}, ${new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</h3>
        <div class="muted">Semana ${w + 1} · ${F.n}</div>
        <div class="step"><div class="n">1</div><div class="t"><b>${ico(s.manha)} Alongar de manhã</b><div class="muted">Rotina "Manhã", ~9 min</div></div>
          <button class="btn sm alt" id="g1">${s.manha === 2 ? 'Refazer' : 'Começar'}</button></div>
        <div class="step"><div class="n">2</div><div class="t"><b>${ico(s.caminhou)} Caminhar</b><div class="muted">${s.km ? s.km.toFixed(2) + ' km hoje' : (tr ? '15–20 min leve (aquecimento do treino)' : 'Treino do seu plano de caminhada')}</div></div>
          <button class="btn sm" id="g2">GPS</button></div>
        <div class="step"><div class="n">3</div><div class="t"><b>${tr ? ico(tr.v) + ' ' + TREINOS[tr.tr].n + ' no banco' : '😌 Hoje sem musculação'}</b>
          <div class="muted">${tr ? tr.feito + ' de ' + tr.tot + ' séries · ~25 min' : 'Dia de descanso dos músculos. Só caminhar e alongar.'}</div></div>
          ${tr ? '<button class="btn sm" id="g3">Treinar</button>' : ''}</div>
        <div class="step"><div class="n">4</div><div class="t"><b>${ico(s.noite)} Alongar à noite</b><div class="muted">Rotina "Para dormir", ~11 min</div></div>
          <button class="btn sm ghost" id="g4">Começar</button></div>
      </div>
      <div class="card"><h3>Marcar à mão</h3>
        <p class="muted" style="margin-top:0">Fez fora do app ou só um pedaço? Marque aqui. Feito pela metade também conta.</p>
        ${marcador('Alongamento manhã', 'manha', s.manha)}
        ${marcador('Caminhada', 'cam', s.caminhou)}
        ${marcador('Alongamento noite', 'noite', s.noite)}
      </div>
      <div class="card"><h3>Como você está hoje?</h3>
        <div class="seg" id="en">${['😫', '😕', '🙂', '😃', '🔥'].map((e, i) => `<button data-v="${i + 1}" class="${s.l.energia === i + 1 ? 'on' : ''}">${e}</button>`).join('')}</div>
        <textarea id="nota" placeholder="Anotação do dia: dor, cansaço, o que deu certo..." style="margin-top:10px">${s.l.nota || ''}</textarea>
      </div>
      <div class="card"><h3>Sequência</h3><div class="big">${streak()} <span style="font-size:18px">dias seguidos</span></div>
        <div class="muted">Conta qualquer dia em que você fez pelo menos uma parte.</div></div>`;
    $('#g1', V).onclick = () => abrirRotina('manha');
    $('#g2', V).onclick = () => abrirCaminhada('walk');
    if ($('#g3', V)) $('#g3', V).onclick = () => show('treino');
    $('#g4', V).onclick = () => { L(d).noite = 2; persist(); abrirRotina('dormir'); };
    V.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { L(d)[b.dataset.k] = +b.dataset.v; persist(); hoje(); });
    $('#en', V).onclick = e => { const b = e.target.closest('button'); if (!b) return; L(d).energia = +b.dataset.v; persist(); hoje(); };
    $('#nota', V).onchange = e => { L(d).nota = e.target.value; persist(); };
  }
  function marcador(nome, k, v) {
    return `<div class="row" style="justify-content:space-between;margin:6px 0"><span>${nome}</span><div class="seg">${[['Não', 0], ['Parcial', 1], ['Feito', 2]].map(([t, n]) => `<button data-k="${k}" data-v="${n}" class="${v === n ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
  }
  function streak() {
    let n = 0, d = today();
    const ativo = x => { const s = statusDia(x); return s.manha || s.caminhou || s.noite || (s.treino && s.treino.feito); };
    if (!ativo(d)) d = addDays(d, -1);
    while (ativo(d) && n < 999) { n++; d = addDays(d, -1); }
    return n;
  }

  // ---------- Treino ----------
  let qual = null;
  function treino() {
    const d = today(), w = semana(d), F = fase(w);
    const tr = qual || treinoDo(d) || 'A';
    const l = L(d);
    V.innerHTML = `
      <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${TREINOS[tr].n}</h3>
        <div class="seg">${['A', 'B'].map(t => `<button data-tr="${t}" class="${t === tr ? 'on' : ''}">${t}</button>`).join('')}</div></div>
        <div class="muted">${F.n}: <b>${F.series} séries × ${F.reps}</b> · descanso 60–90 s. ${F.desc}</div>
        <div class="dxs"><b>Aquecimento (5 min):</b> caminhada leve ou marcha no lugar + 1 série bem leve do 1º exercício.</div>
      </div>
      <div class="card">${TREINOS[tr].ex.map((id, i) => exCard(id, i, F, l)).join('')}
        <div class="timer" id="tmr"><span>Descanso</span><span id="tmrv">60</span><button class="btn sm ghost" id="tmrx">Pular</button></div>
      </div>
      <div class="card"><h3>Terminou?</h3><p class="muted" style="margin-top:0">Alongue 3–5 min: peito, ombros, posterior da coxa e quadril. Faltou alguma série? Tudo bem, fica marcado como parcial no diário.</p>
        <button class="btn alt" id="fim">Fazer alongamento "Pernas"</button></div>`;
    V.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { qual = b.dataset.tr; treino(); });
    V.querySelectorAll('.sets button').forEach(b => b.onclick = () => {
      const e = b.dataset.e, i = +b.dataset.i; l.sets[e] = l.sets[e] || []; l.sets[e][i] = !l.sets[e][i]; persist();
      b.classList.toggle('on', !!l.sets[e][i]); if (l.sets[e][i]) descanso(e === 'prancha' || e === 'abdominal' ? 45 : 75);
    });
    V.querySelectorAll('[data-carga]').forEach(inp => inp.onchange = () => { st.carga[inp.dataset.carga] = inp.value; persist(); });
    V.querySelectorAll('[data-como]').forEach(b => b.onclick = () => { const el = $('#c_' + b.dataset.como, V); el.hidden = !el.hidden; const a = el.querySelector('.dxa'); if (a && !a.src) a.src = a.dataset.src; });
    $('#tmrx', V).onclick = () => paraTimer();
    $('#fim', V).onclick = () => abrirRotina('pernas');
  }
  function exCard(id, i, F, l) {
    const e = EXS[id], feito = l.sets[id] || [];
    const reps = e.tempo ? F.prancha + ' s' : F.reps + ' rep.';
    return `<div class="dxe"><img src="img/ex/${e.img}.png" alt="${e.n}" data-como="${id}" style="cursor:pointer" onerror="this.style.visibility='hidden'">
      <div style="flex:1"><b>${i + 1}. ${e.n}</b><div class="muted">${e.alvo} · ${F.series} × ${reps}</div>
        <div class="muted">Carga: <input data-carga="${id}" value="${(st.carga[id] || '').replace(/"/g, '')}" placeholder="${e.carga}" style="width:100%;margin-top:4px"></div>
        <div class="sets">${Array.from({ length: F.series }, (_, k) => `<button data-e="${id}" data-i="${k}" class="${feito[k] ? 'on' : ''}">${k + 1}ª</button>`).join('')}
          <button data-como="${id}" style="min-width:auto;padding:0 10px">Como fazer</button></div>
        <div id="c_${id}" class="dxs" hidden><img class="dxa" data-src="img/ex/anim/${id}.gif" alt="Animação: ${e.n}"><ol style="margin:0;padding-left:20px">${e.como.map(c => `<li>${c}</li>`).join('')}</ol><p style="margin:8px 0 0"><b>Atenção:</b> ${e.cuidado}</p></div>
      </div></div>`;
  }
  function descanso(s) {
    paraTimer(); tmrEnd = Date.now() + s * 1000;
    const box = $('#tmr', V); if (!box) return; box.classList.add('on');
    const tick = () => {
      const r = Math.ceil((tmrEnd - Date.now()) / 1000), v = $('#tmrv', V);
      if (!v) return paraTimer();
      v.textContent = r > 0 ? r + ' s' : 'Bora!';
      if (r <= 0) { paraTimer(true); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); const u = new SpeechSynthesisUtterance('Próxima série'); u.lang = 'pt-BR'; speechSynthesis.speak(u); } catch (e) {} }
    };
    tick(); tmr = setInterval(tick, 500);
  }
  function paraTimer(keep) { clearInterval(tmr); tmr = null; const b = $('#tmr', V); if (b && !keep) b.classList.remove('on'); if (keep) setTimeout(() => { const x = $('#tmr', V); if (x) x.classList.remove('on'); }, 2500); }

  // ---------- Semana ----------
  function semanaV() {
    const d = today();
    let rows = '';
    const ini = addDays(d, -dow(d) + 1); // segunda
    for (let i = 0; i < 7; i++) {
      const x = addDays(ini, i), tr = treinoDo(x), s = statusDia(x);
      rows += `<tr style="${x === d ? 'background:rgba(232,96,60,.12);font-weight:800' : ''}"><td>${DIAS[dow(x)]}</td>
        <td>🧘 Manhã ${ico(s.manha)}</td>
        <td>${tr ? '💪 ' + TREINOS[tr].n + ' ' + (s.treino ? ico(s.treino.v) : '') + '<br>🚶 leve 15–20 min' : (dow(x) === 0 ? '😌 Descanso<br><span class="muted">só alongar</span>' : '🚶 Caminhada do plano ' + ico(s.caminhou))}</td></tr>`;
    }
    V.innerHTML = `
      <div class="card"><h3>Esta semana</h3><table><tr><th>Dia</th><th>Manhã</th><th>Depois</th></tr>${rows}</table>
        <p class="muted">Toda noite: alongamento "Para dormir" (opcional, ajuda a relaxar).</p></div>
      <div class="card"><h3>Dias de musculação</h3>
        <div class="seg" id="dsel">${[1, 2, 3, 4, 5, 6, 0].map(n => `<button data-d="${n}" class="${st.dias.includes(n) ? 'on' : ''}">${DIAS[n]}</button>`).join('')}</div>
        <p class="muted">Recomendado: 3 dias não seguidos (ex.: Seg, Qua, Sex). Os treinos A e B se alternam sozinhos.</p></div>
      <div class="card"><h3>As 3 fases</h3><table>
        <tr><th>Semanas</th><th>Como fazer</th></tr>
        <tr><td>1–2</td><td>2 séries × 12, só a barra / anilha leve. Prancha 20 s.</td></tr>
        <tr><td>3–4</td><td>3 séries × 12, mesma carga. Prancha 30 s.</td></tr>
        <tr><td>5 em diante</td><td>3 × 10–12. Fez 12 em todas com folga? +2 kg na próxima. Prancha 45 s.</td></tr></table>
        <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="rst">Recomeçar da semana 1</button></div></div>`;
    $('#dsel', V).onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.d; st.dias = st.dias.includes(n) ? st.dias.filter(x => x !== n) : st.dias.concat(n); persist(); semanaV(); };
    $('#rst', V).onclick = () => { st.start = today(); persist(); semanaV(); };
  }

  // ---------- Diário ----------
  function diario() {
    let rows = '';
    for (let i = 0; i < 21; i++) {
      const x = addDays(today(), -i), s = statusDia(x);
      const tr = s.treino ? `${TREINOS[s.treino.tr].n.replace('Treino ', '')} ${s.treino.feito}/${s.treino.tot}` : '—';
      const en = s.l.energia ? ['😫', '😕', '🙂', '😃', '🔥'][s.l.energia - 1] : '';
      rows += `<tr><td>${DIAS[dow(x)]} ${x.slice(8)}/${x.slice(5, 7)}</td><td>${ico(s.manha)}</td><td>${s.km ? s.km.toFixed(1) + ' km' : ico(s.caminhou)}</td><td>${tr}</td><td>${ico(s.noite)}</td><td>${en}</td></tr>` +
        (s.l.nota ? `<tr><td></td><td colspan="5" class="muted">📝 ${s.l.nota.replace(/</g, '&lt;')}</td></tr>` : '');
    }
    V.innerHTML = `<div class="card"><h3>Diário (últimas 3 semanas)</h3>
      <table><tr><th>Dia</th><th>🧘</th><th>🚶</th><th>💪</th><th>🌙</th><th></th></tr>${rows}</table>
      <p class="muted">✅ feito · 🟡 parcial · ⬜ não fez. O que você faz no app entra sozinho; o resto você marca na aba Hoje.</p></div>`;
  }

  // ---------- Dicas ----------
  function dicas() {
    V.innerHTML = `
      <div class="card"><h3>De onde veio este plano</h3>
      <table><tr><th>App de referência</th><th>O que pegamos</th></tr>
        <tr><td><b>StrongLifts 5×5</b></td><td>Treinos A e B alternados, 3 vezes por semana, com barra.</td></tr>
        <tr><td><b>JEFIT / Fitbod</b></td><td>Anotar a carga de cada exercício e subir aos poucos (sobrecarga progressiva).</td></tr>
        <tr><td><b>Nike Training Club</b></td><td>Figura de cada exercício com 3 passos e cuidados.</td></tr>
        <tr><td><b>Couch to 5K / Nike Run Club</b></td><td>Caminhada que sobe ~10% por semana e intervalos de trote.</td></tr>
        <tr><td><b>Strava</b></td><td>GPS, mapa do trajeto e km por semana/mês.</td></tr>
        <tr><td><b>StretchIt / Bend</b></td><td>Alongamento curto todo dia no mesmo horário.</td></tr>
        <tr><td><b>Streaks / Habitica</b></td><td>Diário com sequência de dias; feito pela metade também conta.</td></tr></table></div>
      <div class="card"><h3>Regras de ouro</h3><ul>
        <li>Ordem do dia: alongar de manhã → caminhar → musculação (a caminhada leve já aquece).</li>
        <li>Nunca treine até falhar, ainda mais no supino sozinho: pare com 2–3 repetições sobrando.</li>
        <li>Desça o peso sempre devagar (2 segundos).</li>
        <li>Dor em articulação é sinal para parar. Dor muscular leve no dia seguinte é normal.</li>
        <li>Pelo menos 1 dia de descanso entre musculações.</li>
        <li>Dia corrido? Faça só o alongamento de 5 min. Manter o hábito vale mais que o treino perfeito.</li>
        <li>Beba água e durma bem: é no descanso que o músculo cresce.</li></ul>
      <p class="muted">Se tiver algum problema de saúde, dor no peito, tontura ou falta de ar fora do normal, pare e procure um médico antes de continuar.</p></div>`;
  }

  // botão na tela inicial
  function botao() {
    const cam = document.getElementById('campen'); if (!cam || document.getElementById('diapen')) return;
    const b = document.createElement('button'); b.id = 'diapen';
    b.style.cssText = 'background:#e8603c;color:#fff;min-height:48px;padding:0 18px;border-radius:14px;font-weight:900';
    b.textContent = '📅 Meu dia: alongar, caminhar e treinar';
    cam.parentNode.insertBefore(b, cam);
    b.onclick = () => abrir('hoje');
  }
  botao();
  window.AlongaDia = { abrir };
})();

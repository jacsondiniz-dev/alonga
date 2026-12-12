(function () {
  const KW = 'alonga_walks', KC = 'alonga_cam_cfg';
  const $ = (s, r = document) => r.querySelector(s);
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 86400000);
  const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const r1 = x => Math.round(x * 10) / 10;
  const fmtT = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), q = s % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(q); };
  const fmtPace = (dur, km) => km < 0.02 ? '--' : fmtT(dur / km) + ' /km';
  const hav = (a, b) => {
    const R = 6371000, t = Math.PI / 180;
    const dl = (b[0] - a[0]) * t, dn = (b[1] - a[1]) * t;
    const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dn / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };
  const thin = pts => { if (pts.length <= 600) return pts; const k = Math.ceil(pts.length / 600); return pts.filter((_, i) => i % k === 0 || i === pts.length - 1); };

  let cfg = Object.assign({ start: today(), morning: '07:00', evening: '19:00', perWeek: 4, base: 1, prog: 'livre', progStart: today(), stretch: {}, walked: {}, notified: {} }, load(KC, {}));
  let walks = load(KW, []);
  const persist = () => { save(KC, cfg); save(KW, walks); };

  // ---------- plano ----------
  function weekInfo(day) {
    const w = Math.max(0, Math.floor(dayDiff(cfg.start, day) / 7));
    const ws = addDays(cfg.start, w * 7);
    const per = Math.min(5, r1(cfg.base * Math.pow(1.1, w)));
    return { w, ws, per, target: r1(per * cfg.perWeek) };
  }
  const PROGS = {
    leve: { nome: 'Caminhada leve', sub: 'Para começar devagar', semanas: [
      { dias: 4, txt: '15 min (~1 km) em ritmo de conversa' },
      { dias: 4, txt: '20 min (~1,3 km) em ritmo de conversa' },
      { dias: 5, txt: '20 min em ritmo de conversa' },
      { dias: 5, txt: '25 a 30 min (~2 km)' }] },
    ritmo: { nome: 'Ganhar ritmo', sub: 'Caminhar mais e um pouco mais rápido', semanas: [
      { dias: 5, txt: '30 min em ritmo de conversa' },
      { dias: 5, txt: '30 min com 3 trechos de 1 min mais rápido', iv: { a: 'Mais rápido', as: 60, b: 'Ritmo de conversa', bs: 240, n: 3 } },
      { dias: 5, txt: '35 min (1 dia no fim de semana: 45 min)' },
      { dias: 5, txt: '40 min (1 dia no fim de semana: 50 min)' }] },
    trote: { nome: 'Caminhar e trotar', sub: 'Rumo aos 5 km, em dias alternados', semanas: [
      { dias: 3, txt: '5 min andando + 8× (1 min trote + 2 min andando)', iv: { a: 'Trote', as: 60, b: 'Caminhe', bs: 120, n: 8 } },
      { dias: 3, txt: '5 min andando + 6× (2 min trote + 2 min andando)', iv: { a: 'Trote', as: 120, b: 'Caminhe', bs: 120, n: 6 } },
      { dias: 3, txt: '5 min andando + 5× (3 min trote + 1,5 min andando)', iv: { a: 'Trote', as: 180, b: 'Caminhe', bs: 90, n: 5 } },
      { dias: 3, txt: '5 min andando + 4× (5 min trote + 2 min andando)', iv: { a: 'Trote', as: 300, b: 'Caminhe', bs: 120, n: 4 } }] }
  };
  function progInfo(day) {
    const P = PROGS[cfg.prog]; if (!P) return null;
    const w = Math.max(0, Math.floor(dayDiff(cfg.progStart, day) / 7));
    const ws = addDays(cfg.progStart, w * 7);
    return { P, w, ws, fim: w >= P.semanas.length, S: P.semanas[Math.min(w, P.semanas.length - 1)] };
  }
  // fase do intervalo: aquecimento 5 min, ciclos, depois desaquecer
  function fase(sec, iv) {
    const WU = 300;
    if (sec < WU) return { nome: 'Aquecimento andando', rest: WU - sec, k: 'wu' };
    let t = sec - WU; const ciclo = iv.as + iv.bs;
    const i = Math.floor(t / ciclo);
    if (i >= iv.n) return { nome: 'Desaqueça andando', rest: 0, k: 'cd' };
    t -= i * ciclo;
    return t < iv.as ? { nome: iv.a + ' (' + (i + 1) + '/' + iv.n + ')', rest: iv.as - t, k: 'a' + i } : { nome: iv.b, rest: ciclo - t, k: 'b' + i };
  }
  function falar(t) {
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
    try { const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }
  const kmBetween = (a, b) => walks.filter(x => x.d >= a && x.d < b).reduce((s, x) => s + x.km, 0);
  const countBetween = (a, b) => walks.filter(x => x.d >= a && x.d < b).length;

  // ---------- UI ----------
  const css = `
  #camwrap{position:fixed;inset:0;z-index:9000;background:var(--bg,#fdf8f4);color:var(--ink,#2a1f2d);overflow:auto;font:16px/1.5 Nunito,system-ui,sans-serif;display:none;padding:0 0 40px}
  #camwrap.on{display:block}
  #camwrap .hd{position:sticky;top:0;background:var(--bg,#fdf8f4);padding:14px 16px 8px;display:flex;align-items:center;gap:10px;z-index:2;border-bottom:1px solid var(--line,#efe4dc)}
  #camwrap h2{margin:0;font-size:24px;font-weight:900;flex:1;color:#e8603c}
  #camwrap .x{background:transparent;color:var(--ink);font-size:22px;min-height:40px;padding:0 10px}
  #camwrap .tabs{display:flex;gap:6px;padding:10px 16px;overflow-x:auto}
  #camwrap .tabs button{background:var(--card,#fff);color:var(--ink);border:1px solid var(--line);min-height:40px;padding:0 14px;font-weight:800;white-space:nowrap}
  #camwrap .tabs button.on{background:#e8603c;color:#fff;border-color:#e8603c}
  #camwrap .body{padding:0 16px;max-width:640px;margin:0 auto}
  #camwrap .ban{width:100%;border-radius:20px;display:block;margin:10px 0 14px}
  #camwrap .card{background:var(--card,#fff);border:1px solid var(--line,#efe4dc);border-radius:20px;padding:16px;margin:0 0 14px}
  #camwrap .card h3{margin:0 0 8px;font-size:18px;font-weight:900}
  #camwrap .big{font-size:44px;font-weight:900;color:#1f8a8a;line-height:1;background:transparent;padding:0;min-height:0;border:0;box-shadow:none;width:auto;height:auto;aspect-ratio:auto;display:block;margin:0;overflow:visible;border-radius:0}
  [data-noite] #camwrap .ban{filter:brightness(.55) saturate(.75) hue-rotate(15deg)}
  #camwrap .muted{color:var(--soft,#6d5f6f);font-size:14px}
  #camwrap .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  #camwrap .btn{background:#1f8a8a;color:#fff;border:0;border-radius:14px;min-height:48px;padding:0 18px;font-weight:900;font-size:17px}
  #camwrap .btn.alt{background:#e8603c}
  #camwrap .btn.ghost{background:var(--card);color:var(--ink);border:1px solid var(--line)}
  #camwrap .btn.stop{background:#b3261e}
  #camwrap input,#camwrap select{font:inherit;min-height:44px;border-radius:12px;border:1px solid var(--line);padding:0 10px;background:var(--card);color:var(--ink)}
  #camwrap .bar{height:14px;border-radius:9px;background:var(--line);overflow:hidden;margin:8px 0}
  #camwrap .bar i{display:block;height:100%;background:#1f8a8a}
  #camwrap table{width:100%;border-collapse:collapse;font-size:15px}
  #camwrap td,#camwrap th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:left}
  #camwrap .msg{color:#b3261e;font-weight:800;min-height:20px;margin:6px 0}
  #camwrap canvas.live{width:100%;height:240px;border-radius:16px;background:#fff;display:block;margin-top:10px}
  #camcard{width:100%;border-radius:16px;margin-top:8px;display:block}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const wrap = document.createElement('div'); wrap.id = 'camwrap';
  wrap.innerHTML = `
    <div class="hd"><h2>Caminhada</h2><button class="x" id="camx" aria-label="Fechar">✕</button></div>
    <div class="tabs">
      <button data-t="hoje" class="on">Hoje</button><button data-t="walk">Caminhar</button>
      <button data-t="plano">Plano</button><button data-t="hist">Histórico</button>
    </div>
    <div class="body">
      <img class="ban" src="img/caminhada-banner.png" alt="">
      <div id="v"></div>
    </div>`;
  document.body.appendChild(wrap);
  const V = $('#v', wrap);
  let lastFase = null, tab = 'hoje', running = false, watchId = null, pts = [], km = 0, last = null, t0 = 0, ticker = null, wl = null;

  function open(t) { wrap.classList.add('on'); show(t || 'hoje'); }
  function show(t) {
    tab = t;
    wrap.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    ({ hoje, walk, plano, hist })[t]();
  }
  wrap.querySelectorAll('.tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
  $('#camx', wrap).onclick = () => { if (running) { if (!confirm('Parar a caminhada e salvar?')) return; stopWalk(); } wrap.classList.remove('on'); };

  // ---------- Hoje ----------
  function hoje() {
    const d = today(), wi = weekInfo(d);
    const done = cfg.stretch[d], walkedToday = walks.some(x => x.d === d);
    V.innerHTML = `
      <div class="card"><h3>Hoje</h3>
        <div class="row" style="justify-content:space-between">
          <div><b>Alongar de manhã</b><div class="muted">no horário: <input type="time" id="tm" value="${cfg.morning}"></div></div>
          <button class="btn ${done ? 'ghost' : 'alt'}" id="tst">${done ? '✓ Feito' : 'Marcar feito'}</button>
        </div>
        <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
        <div class="row" style="justify-content:space-between">
          <div><b>Caminhar à noite</b><div class="muted">${metaHoje()} · no horário: <input type="time" id="te" value="${cfg.evening}"></div></div>
          <button class="btn ${walkedToday ? 'ghost' : ''}" id="gowalk">${walkedToday ? '✓ Caminhou hoje' : 'Começar'}</button>
        </div>
      </div>
      ${semanaCard(d, wi)}
      <div class="card"><h3>Lembretes</h3>
        <p class="muted">Os lembretes aparecem enquanto o Alonga estiver aberto no celular.</p>
        <button class="btn ghost" id="notif">${'Notification' in window && Notification.permission === 'granted' ? '✓ Lembretes ativos' : 'Ativar lembretes'}</button>
      </div>`;
    $('#tm', V).onchange = e => { cfg.morning = e.target.value; persist(); };
    $('#te', V).onchange = e => { cfg.evening = e.target.value; persist(); };
    $('#tst', V).onclick = () => { cfg.stretch[d] = !cfg.stretch[d]; persist(); hoje(); };
    $('#gowalk', V).onclick = () => show('walk');
    $('#notif', V).onclick = async () => { if ('Notification' in window) { await Notification.requestPermission(); hoje(); } };
  }

  function metaHoje() {
    const pi = progInfo(today());
    if (!pi) return 'meta de hoje: <b>' + weekInfo(today()).per + ' km</b>';
    if (pi.fim) return '<b>' + pi.P.nome + ' concluído!</b>';
    return 'treino: <b>' + pi.S.txt + '</b>';
  }
  function semanaCard(d, wi) {
    const pi = progInfo(d);
    if (!pi) return `<div class="card"><h3>Esta semana</h3>
        <div class="big">${r1(kmBetween(wi.ws, addDays(wi.ws, 7)))} <span style="font-size:20px">/ ${wi.target} km</span></div>
        <div class="bar"><i style="width:${Math.min(100, 100 * kmBetween(wi.ws, addDays(wi.ws, 7)) / wi.target)}%"></i></div>
        <div class="muted">${countBetween(wi.ws, addDays(wi.ws, 7))} de ${cfg.perWeek} caminhadas · semana ${wi.w + 1}</div></div>`;
    if (pi.fim) return `<div class="card"><h3>🏆 ${pi.P.nome} concluído</h3><p class="muted">Você terminou as 4 semanas. Na aba Plano, repita o plano ou passe para o próximo.</p></div>`;
    const feitos = countBetween(pi.ws, addDays(pi.ws, 7));
    return `<div class="card"><h3>${pi.P.nome} · semana ${pi.w + 1} de 4</h3>
        <div class="big">${feitos} <span style="font-size:20px">/ ${pi.S.dias} treinos</span></div>
        <div class="bar"><i style="width:${Math.min(100, 100 * feitos / pi.S.dias)}%"></i></div>
        <div class="muted">${pi.S.txt} · ${r1(kmBetween(pi.ws, addDays(pi.ws, 7)))} km na semana</div></div>`;
  }

  // ---------- Caminhar ----------
  function walk() {
    const d = today(), wi = weekInfo(d);
    V.innerHTML = `
      <div class="card">
        <div class="row" style="justify-content:space-between">
          <div><div class="muted">Distância</div><div class="big" id="km">${km.toFixed(2)} <span style="font-size:20px">km</span></div></div>
          <div style="text-align:right"><div class="muted">Tempo</div><div class="big" style="font-size:30px" id="tt">00:00</div></div>
        </div>
        <div class="muted" style="margin-top:6px">Ritmo: <b id="rp">--</b> · ${metaHoje()}</div>
        <div id="ivbox"></div>
        <canvas class="live" id="lv" width="640" height="480"></canvas>
        <div class="msg" id="msg"></div>
        <div class="row" style="margin-top:8px">
          ${running ? '<button class="btn stop" id="stp">Parar e salvar</button>' : '<button class="btn" id="go">Começar caminhada</button>'}
        </div>
        <p class="muted" style="margin-top:10px">Deixe o Alonga aberto e a tela ligada. Se o celular travar ou o app fechar, a gravação para. O GPS fica mais preciso ao ar livre.</p>
      </div>
      <div id="res"></div>`;
    if ($('#go', V)) $('#go', V).onclick = startWalk;
    if ($('#stp', V)) $('#stp', V).onclick = stopWalk;
    render();
  }
  function msg(t) { const m = $('#msg', V); if (m) m.textContent = t; }
  function render() {
    const dur = running ? (Date.now() - t0) / 1000 : 0;
    const k = $('#km', V); if (!k) return;
    k.innerHTML = km.toFixed(2) + ' <span style="font-size:20px">km</span>';
    $('#tt', V).textContent = fmtT(dur);
    $('#rp', V).textContent = fmtPace(dur, km);
    const pi = progInfo(today()), box = $('#ivbox', V);
    if (box && pi && !pi.fim && pi.S.iv) {
      if (!running) box.innerHTML = '<p class="muted" style="margin:8px 0 0">O app avisa por voz e vibração quando trocar entre ' + pi.S.iv.a.toLowerCase() + ' e caminhada.</p>';
      else {
        const f = fase(dur, pi.S.iv);
        box.innerHTML = `<div style="margin-top:10px;padding:12px 14px;border-radius:14px;background:${f.k[0] === 'a' ? '#e8603c' : '#1f8a8a'};color:#fff;font-weight:900;font-size:22px;display:flex;justify-content:space-between"><span>${f.nome}</span><span>${f.rest ? fmtT(f.rest) : ''}</span></div>`;
        if (f.k !== lastFase) { if (lastFase !== null) falar(f.nome.replace(/ \(.*/, '')); lastFase = f.k; }
      }
    } else if (box) box.innerHTML = '';
    drawRoute($('#lv', V), pts, '#e8603c', 'live');
  }
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator) wl = await navigator.wakeLock.request('screen');
      if (!on && wl) { await wl.release(); wl = null; }
    } catch (e) {}
  }
  function startWalk() {
    if (!navigator.geolocation) { msg('Este celular não tem GPS disponível.'); return; }
    pts = []; km = 0; last = null; t0 = Date.now(); running = true; lastFase = null;
    keepAwake(true);
    watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    ticker = setInterval(render, 1000);
    walk();
    msg('Procurando sinal de GPS...');
  }
  function onPos(p) {
    const c = p.coords;
    if (c.accuracy > 30) { msg('Sinal de GPS fraco, aguardando...'); return; }
    const cur = [c.latitude, c.longitude];
    if (last) { const dd = hav(last, cur); if (dd < 3) return; km += dd / 1000; }
    last = cur; pts.push(cur); msg('');
    render();
  }
  function onErr(e) {
    msg(e && e.code === 1 ? 'Permissão de localização negada. Ative o GPS do Chrome para o Alonga.' : 'Não consegui o sinal de GPS. Tente em local aberto.');
  }
  function stopWalk() {
    const dur = (Date.now() - t0) / 1000;
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    clearInterval(ticker); watchId = null; running = false; keepAwake(false);
    if (km < 0.02) { msg('Caminhada muito curta, não salvei.'); walk(); return; }
    const w = { d: today(), t: Date.now(), dur: Math.round(dur), km: r1(km * 100) / 100, pts: thin(pts) };
    walks.unshift(w); persist();
    walk();
    showResult(w);
  }
  function showResult(w) {
    const res = $('#res', V); if (!res) return;
    res.innerHTML = `<div class="card"><h3>Caminhada salva</h3>
      <div class="row"><b>${w.km.toFixed(2)} km</b><span class="muted">· ${fmtT(w.dur)} · ${fmtPace(w.dur, w.km)}</span></div>
      <canvas id="cardc" width="1080" height="1350" style="display:none"></canvas>
      <img id="camcard" alt="Mapa da caminhada">
      <div class="row" style="margin-top:12px"><button class="btn" id="shr">Compartilhar mapa</button></div></div>`;
    const c = document.createElement('canvas'); makeCard(c, w);
    $('#camcard', res).src = c.toDataURL('image/png');
    $('#shr', res).onclick = () => shareCard(c, w);
    res.scrollIntoView({ behavior: 'smooth' });
  }

  // ---------- desenho do mapa ----------
  function drawRoute(cv, list, color, kind) {
    if (!cv) return;
    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, P = kind === 'live' ? 36 : 90;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    if (!list || list.length < 2) { ctx.fillStyle = '#9a8f9d'; ctx.font = '600 28px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('o trajeto aparece aqui', W / 2, H / 2); return; }
    let a = 90, b = -90, c1 = 180, d1 = -180;
    list.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c1 = Math.min(c1, p[1]); d1 = Math.max(d1, p[1]); });
    const kx = Math.cos((a + b) / 2 * Math.PI / 180);
    const sx = Math.max((d1 - c1) * kx, 1e-6), sy = Math.max(b - a, 1e-6);
    const s = Math.min((W - 2 * P) / sx, (H - 2 * P) / sy);
    const ox = (W - sx * s) / 2, oy = (H - sy * s) / 2;
    const xy = p => [ox + (p[1] - c1) * kx * s, oy + (b - p[0]) * s];
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = color; ctx.lineWidth = kind === 'live' ? 7 : 14;
    ctx.beginPath(); list.forEach((p, i) => { const [x, y] = xy(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    const [x0, y0] = xy(list[0]), [x1, y1] = xy(list[list.length - 1]);
    dot(ctx, x0, y0, '#1f8a8a'); dot(ctx, x1, y1, '#e8603c');
  }
  function dot(ctx, x, y, col) { ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  function makeCard(cv, w) {
    cv.width = 1080; cv.height = 1350;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#ffd6b0'); g.addColorStop(1, '#e8603c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = '#2a1f2d'; ctx.textAlign = 'center';
    ctx.font = '900 64px Nunito,sans-serif'; ctx.fillText('Minha caminhada', 540, 120);
    const dt = new Date(w.t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
    ctx.font = '700 36px Nunito,sans-serif'; ctx.fillText(dt, 540, 176);
    ctx.fillStyle = '#fff'; roundRect(ctx, 60, 230, 960, 780, 40); ctx.fill();
    const tmp = document.createElement('canvas'); tmp.width = 960; tmp.height = 740;
    drawRoute(tmp, w.pts, '#e8603c', 'card');
    ctx.save(); roundRect(ctx, 70, 240, 940, 740, 32); ctx.clip(); ctx.drawImage(tmp, 70, 240, 940, 740); ctx.restore();
    const stats = [[w.km.toFixed(2) + ' km', 'distância'], [fmtT(w.dur), 'tempo'], [fmtPace(w.dur, w.km).replace(' /km', ''), 'ritmo /km']];
    stats.forEach(([v, l], i) => {
      const x = 180 + i * 360;
      ctx.fillStyle = '#2a1f2d'; ctx.font = '900 56px Nunito,sans-serif'; ctx.fillText(v, x, 1100);
      ctx.fillStyle = '#6d5f6f'; ctx.font = '700 30px Nunito,sans-serif'; ctx.fillText(l, x, 1148);
    });
    ctx.fillStyle = '#2a1f2d'; ctx.font = '800 32px Nunito,sans-serif';
    ctx.fillText('Alonga · Um dia de cada vez', 540, 1250);
    ctx.font = '700 28px Nunito,sans-serif'; ctx.fillStyle = '#6d5f6f';
    ctx.fillText('jacsondiniz-dev.github.io/alonga', 540, 1296);
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function shareCard(cv, w) {
    cv.toBlob(b => {
      const f = new File([b], 'caminhada-' + w.d + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: 'Minha caminhada', text: w.km.toFixed(2) + ' km' }).catch(() => {}); }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); }
    }, 'image/png');
  }

  // ---------- Plano ----------
  function plano() {
    const d = today(), pi = progInfo(d);
    const opts = [['livre', 'Livre (por km)', 'Você escolhe dias e km; sobe 10% por semana']].concat(Object.keys(PROGS).map(k => [k, PROGS[k].nome, PROGS[k].sub]));
    const sel = `<div class="card"><h3>Escolha o plano</h3>${opts.map(o => `<button class="btn ${cfg.prog === o[0] ? '' : 'ghost'} pg" data-p="${o[0]}" style="width:100%;margin:0 0 8px;text-align:left;display:block;padding:10px 14px;min-height:56px">${cfg.prog === o[0] ? '✓ ' : ''}${o[1]}<div style="font-size:13px;font-weight:700;opacity:.8">${o[2]}</div></button>`).join('')}</div>`;
    const dicas = `<div class="card"><h3>Dicas</h3><ul style="margin:0;padding-left:20px">
        <li>De manhã: rotina <b>Manhã</b> do Alonga.</li>
        <li>Antes de caminhar: 3 a 5 min bem leve para aquecer.</li>
        <li>Depois: alongue panturrilha, posterior da coxa e quadril.</li>
        <li>Ritmo certo: dá para conversar sem perder o fôlego.</li>
        <li>Sentiu dor? Repita a semana em vez de avançar.</li>
        <li>Tenha pelo menos 1 dia de descanso por semana.</li></ul></div>`;
    const bind = () => V.querySelectorAll('.pg').forEach(b => b.onclick = () => {
      if (b.dataset.p !== cfg.prog) { cfg.prog = b.dataset.p; cfg.progStart = d; persist(); }
      plano();
    });
    if (pi) {
      let rows = '';
      pi.P.semanas.forEach((S, i) => {
        const ws = addDays(cfg.progStart, i * 7), cur = i === pi.w;
        const feitos = ws <= d ? countBetween(ws, addDays(ws, 7)) + '/' + S.dias : '—';
        rows += `<tr style="${cur ? 'background:rgba(232,96,60,.12);font-weight:800' : ''}"><td>${i + 1}${cur ? ' ◀' : ''}</td><td>${S.dias}×</td><td>${S.txt}</td><td>${feitos}</td></tr>`;
      });
      V.innerHTML = sel + `<div class="card"><h3>${pi.P.nome}</h3>
          <table><tr><th>Sem.</th><th>Dias</th><th>Treino</th><th>Feito</th></tr>${rows}</table>
          ${pi.fim ? '<p><b>🏆 Plano concluído!</b> Repita ou escolha o próximo.</p>' : ''}
          <div class="row" style="margin-top:10px"><button class="btn ghost" id="rst">Recomeçar da semana 1</button></div>
          <p class="muted">Cada caminhada gravada conta como um treino da semana.</p></div>
        <div class="card"><h3>Este mês</h3>
          <div class="big">${r1(monthKm(d))} <span style="font-size:20px">km</span></div>
          <div class="muted">${monthCount(d)} caminhadas em ${new Date().toLocaleDateString('pt-BR', { month: 'long' })}</div></div>` + dicas;
      $('#rst', V).onclick = () => { cfg.progStart = d; persist(); plano(); };
      bind(); return;
    }
    const wi = weekInfo(d);
    let rows = '';
    for (let i = 0; i < 4; i++) {
      const ws = addDays(cfg.start, (wi.w + i) * 7), we = addDays(ws, 7);
      const per = Math.min(5, r1(cfg.base * Math.pow(1.1, wi.w + i)));
      const target = r1(per * cfg.perWeek), done = r1(kmBetween(ws, we));
      rows += `<tr><td>Semana ${wi.w + i + 1}</td><td>${per} km × ${cfg.perWeek}</td><td><b>${target} km</b></td><td>${i === 0 ? done + ' km' : (ws < d ? done + ' km' : '—')}</td></tr>`;
    }
    V.innerHTML = sel + `
      <div class="card"><h3>Seu plano</h3>
        <div class="row" style="gap:12px">
          <label>Caminhadas por semana <select id="pw">${[2, 3, 4, 5, 6].map(n => `<option ${n === cfg.perWeek ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Primeira caminhada (km) <select id="pb">${[0.5, 0.75, 1, 1.5, 2].map(n => `<option ${n === cfg.base ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        </div>
        <p class="muted">A distância por caminhada sobe cerca de 10% por semana, com teto de 5 km. Pode mudar a qualquer momento.</p>
      </div>
      <div class="card"><h3>Próximas 4 semanas</h3>
        <table><tr><th>Semana</th><th>Por caminhada</th><th>Meta</th><th>Feito</th></tr>${rows}</table>
      </div>
      <div class="card"><h3>Este mês</h3>
        <div class="big">${r1(monthKm(d))} <span style="font-size:20px">km</span></div>
        <div class="muted">${monthCount(d)} caminhadas em ${new Date().toLocaleDateString('pt-BR', { month: 'long' })}</div>
      </div>` + dicas;
    bind();
    $('#pw', V).onchange = e => { cfg.perWeek = +e.target.value; persist(); plano(); };
    $('#pb', V).onchange = e => { cfg.base = +e.target.value; persist(); plano(); };
  }
  const monthKm = d => walks.filter(x => x.d.slice(0, 7) === d.slice(0, 7)).reduce((s, x) => s + x.km, 0);
  const monthCount = d => walks.filter(x => x.d.slice(0, 7) === d.slice(0, 7)).length;

  // ---------- Histórico ----------
  function hist() {
    if (!walks.length) { V.innerHTML = '<div class="card"><p>Nenhuma caminhada ainda. Toque em "Caminhar" para começar.</p></div>'; return; }
    V.innerHTML = `<div class="card"><h3>Caminhadas</h3><table>
      <tr><th>Data</th><th>km</th><th>Tempo</th><th>Ritmo</th><th></th></tr>
      ${walks.map((w, i) => `<tr><td>${w.d.slice(8)}/${w.d.slice(5, 7)}</td><td>${w.km.toFixed(2)}</td><td>${fmtT(w.dur)}</td><td>${fmtPace(w.dur, w.km).replace(' /km', '')}</td><td><button class="btn ghost" data-i="${i}" style="min-height:36px;padding:0 10px">Mapa</button></td></tr>`).join('')}
      </table></div><div id="res"></div>`;
    V.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => showResult(walks[+b.dataset.i]));
  }

  // ---------- lembretes com o app aberto ----------
  setInterval(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const n = new Date(), hm = pad(n.getHours()) + ':' + pad(n.getMinutes()), d = today();
    if (hm === cfg.morning && !cfg.notified[d + 'm']) { cfg.notified[d + 'm'] = true; persist(); new Notification('Alonga', { body: 'Hora de alongar de manhã 🧘', icon: 'icons/icon-192.png' }); }
    if (hm === cfg.evening && !cfg.notified[d + 'e']) { cfg.notified[d + 'e'] = true; persist(); new Notification('Alonga', { body: 'Hora de caminhar um pouco 🚶', icon: 'icons/icon-192.png' }); }
  }, 30000);

  // botão de entrada
  const btn = document.getElementById('campen');
  if (btn) btn.onclick = () => open('hoje');
  window.AlongaCam = { open };
})();

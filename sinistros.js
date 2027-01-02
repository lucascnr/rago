// Demonstração local com dados fictícios. Não lê, envia ou processa documentos reais.
(() => {
  const host = document.getElementById('flow');
  const pick = (s, root = host) => root.querySelector(s),
    all = (s, root = host) => [...root.querySelectorAll(s)];
  const toggle = pick('.toggle'),
    ready = pick('#ready'),
    count = pick('#count'),
    counter = pick('#count text'),
    wave = pick('#wave'),
    back = [pick('#behind'), pick('#behind2')];
  const mails = all('.letter').map(g => ({
    g,
    hi: pick('.highlight', g),
    rects: all('.highlight rect', g),
    clip: pick('.paperclip', g),
    places: [],
  }));
  const lanes = all('.lane').map(g => ({
    track: pick('.flow-track', g),
    line: pick('.line', g),
    light: pick('.spark', g),
    pin: pick('.pin', g),
  }));
  const rows = all('.record').map(g => ({
    ghost: pick('.placeholder', g),
    wash: pick('.wash', g),
    ok: pick('.ok', g),
    texts: all('.values text', g),
  }));
  const attr = (el, n, v) => el.setAttribute(n, v),
    opacity = (el, v) => attr(el, 'opacity', Math.max(0, Math.min(1, v)).toFixed(3)),
    move = (el, x, y, s = 1) => attr(el, 'transform', 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const clamp = x => Math.min(1, Math.max(0, x)),
    span = (a, b, t) => clamp((t - a) / (b - a)),
    smooth = x => x * x * (3 - 2 * x),
    ease = x => 1 - Math.pow(1 - x, 3);
  // A segunda mensagem reserva tempo para comparar a fatura com a cópia.
  const step = 3100,
    privacyHold = 2350,
    maskAt = step + 1600;
  const end = step * 2 + privacyHold + 2650;
  const invoice = pick('.invoice');
  const protectedHeader = pick('.protected', invoice);
  const fields = all('.personal', invoice).map(el => ({ el, sample: el.textContent }));
  const subject = pick('.subject'),
    originalTitle = subject.textContent;
  let masked, phase;
  function showInvoice(ms) {
    const hideFields = ms >= maskAt;
    if (masked !== hideFields) {
      masked = hideFields;
      invoice.classList.toggle('masked', masked);
      for (const { el, sample } of fields) {
        el.textContent = masked ? sample.replace(/\S/g, '•') : sample;
      }
    }
    const title =
      ms < step || ms >= 2 * step + privacyHold
        ? originalTitle
        : masked
          ? subject.dataset.privacy
          : subject.dataset.sample;
    if (phase !== title) {
      phase = title;
      subject.textContent = title;
    }
    opacity(protectedHeader, smooth(span(maskAt, maskAt + 200, ms)));
  }
  let position = 0,
    stamp = 0,
    frame = 0,
    prev = -1,
    active = true,
    onScreen = false,
    rendered = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const english = document.documentElement.lang.startsWith('en');
  function label() {
    const mode = position >= end ? 'repeat' : active ? 'pause' : 'play';
    const word = english
      ? { repeat: 'Replay animation', play: 'Resume animation', pause: 'Pause animation' }
      : { repeat: 'Repetir animação', play: 'Continuar animação', pause: 'Pausar animação' };
    toggle.dataset.mode = mode;
    toggle.title = word[mode];
    attr(toggle, 'aria-label', word[mode]);
  }
  // Os pontos de partida dependem da largura do texto em cada idioma.
  function measure() {
    for (const mail of mails) {
      mail.places = ['.q', '.item', '.loc'].map((selector, i) => {
        const el = pick(selector, mail.g);
        const b = el.getBBox(),
          rect = mail.rects[i];
        if (i === 2) attr(mail.clip, 'x', b.x - 31);
        attr(rect, 'x', b.x - 2.9);
        attr(rect, 'width', b.width + 5.8);
        return b.x + b.width / 2;
      });
    }
    prev = -1;
  }
  // Todas as linhas passam pelo símbolo da RAGO e terminam na coluna correspondente.
  function route(i) {
    const from = mails[i].places,
      targets = [79, 223, 407];
    lanes.forEach(({ line, track, pin }, k) => {
      const x = i === 1 && k === 1 ? 276 : from[k],
        tx = targets[k];
      const start = 'M' + x + ' 155 C' + x + ' 183 ' + (x + (276 - x) * 0.23) + ' 187 276 198';
      const finish = ' C' + (276 + (tx - 276) * 0.65) + ' 211 ' + tx + ' 218 ' + tx + ' 243';
      attr(track, 'd', start + finish);
      attr(line, 'd', start + finish);
      attr(pin, 'cx', x);
      lanes[k].len = track.getTotalLength();
    });
  }
  function paint(ms) {
    showInvoice(ms);
    // Parar o relógio dos três envios antes do segundo impulso de luz.
    const elapsed = ms - Math.min(privacyHold, Math.max(0, ms - step - 250));
    const current = Math.min(2, Math.floor(elapsed / step)),
      t = elapsed - current * step;
    if (prev !== current) {
      route(current);
      prev = current;
    }
    const settle = ease(span(0, 170, t)),
      exit = current === 2 ? 0 : smooth(span(step - 420, step, t));
    opacity(back[1], current === 0 ? 1 - exit : 0);
    opacity(back[0], current === 2 ? 0 : current === 1 ? 1 - exit : 1);
    mails.forEach(({ g, hi }, j) => {
      if (j === current + 1 && exit > 0) {
        const s = 0.94 + 0.05 * exit;
        opacity(g, exit * exit);
        opacity(hi, 0);
        move(g, 276 * (1 - s), -13 + 11 * exit, s);
        return;
      }
      if (j !== current) {
        opacity(g, 0);
        return;
      }
      const incoming = current === 0 ? 0 : 1 - settle;
      const s = 1 - 0.01 * incoming - 0.025 * exit;
      opacity(g, 1 - exit);
      move(g, 276 * (1 - s), -2 * incoming + 13 * exit, s);
      opacity(hi, smooth(span(510, 790, t)) * (1 - 0.83 * smooth(span(1800, 2320, t))));
    });
    lanes.forEach(({ line, light, pin, track, len }, k) => {
      const p = span(910 + k * 85, 1690 + k * 85, t);
      if (p <= 0 || p >= 1) {
        opacity(line, 0);
        opacity(light, 0);
        opacity(pin, 0.58);
        return;
      }
      const pos = 0.48 * p + 0.52 * smooth(p),
        q = track.getPointAtLength(pos * len);
      const vis = span(0, 0.1, p) * (1 - span(0.84, 1, p));
      opacity(pin, 0.6 + vis * 0.4);
      opacity(line, vis);
      opacity(light, vis);
      attr(line, 'stroke-dashoffset', (18 - 100 * pos).toFixed(3));
      move(light, q.x, q.y);
    });
    const glow = smooth(span(1040, 1370, t)) * (1 - smooth(span(1470, 1800, t)));
    attr(wave, 'r', 45 + glow * 28);
    opacity(wave, 0.36 + glow * 0.6);
    rows.forEach(({ ghost, wash, ok, texts }, j) => {
      const age = elapsed - j * step;
      opacity(ghost, 1 - smooth(span(1520, 1720, age)));
      opacity(wash, 0.62 * span(1570, 1740, age) * (1 - (j === 2 ? 0.44 : 1) * smooth(span(1920, 2360, age))));
      texts.forEach((text, k) => {
        const x = span(1570 + k * 90, 1850 + k * 90, age);
        opacity(text, smooth(x));
        move(text, 0, -10 * (1 - ease(x)));
      });
      const q = span(1950, 2250, age);
      opacity(ok, span(0, 0.35, q));
      move(ok, 0, 0, ease(q) + 0.15 * Math.sin(Math.PI * q));
    });
    const num = current + (t >= 2010 ? 1 : 0);
    const complete = smooth(span(2020, 2320, elapsed - 2 * step));
    counter.textContent = num + ' / 3';
    opacity(count, 1 - complete);
    opacity(ready, complete);
    move(ready, 0, 4 * (1 - complete));
    if (ms >= end) {
      position = end;
      active = false;
      label();
    }
  }
  function running() {
    return active && onScreen && !document.hidden && position < end;
  }
  function tick(now) {
    frame = 0;
    if (!running()) return;
    if (stamp) position = Math.min(end, position + Math.max(0, Math.min(now - stamp, 140)));
    stamp = now;
    paint(position);
    if (running()) frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    stamp = 0;
    label();
    if (running()) frame = requestAnimationFrame(tick);
  }
  function init() {
    measure();
    if (reduce.matches) {
      position = end;
      active = false;
    }
    paint(position);
    rendered = true;
    toggle.hidden = false;
    sync();
  }
  toggle.addEventListener('click', () => {
    if (position >= end) {
      position = 0;
      prev = -1;
      active = true;
      paint(position);
    } else active = !active;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', ev => {
    if (ev.matches) {
      active = false;
      position = end;
      paint(end);
      sync();
    }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting && entry.intersectionRatio >= 0.38;
        if (rendered) sync();
      },
      { threshold: [0, 0.38] }
    ).observe(host);
  } else onScreen = true;
  document.fonts.ready.then(init);
})();

// Abertura: a luz percorre a espiral até ao centro. O rato só a ilumina; o dedo também a faz rodar.
// A arte é a mesma imagem da página; aqui só ganha luz e movimento. Sem WebGL 2, ou com
// movimento reduzido, fica a imagem parada no mesmo sítio.
(() => {
  const upright = matchMedia("(max-width: 760px) and (orientation: portrait)"); // telemóvel ao alto, como em style.css
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const stage = document.querySelector(".abertura"), hero = stage.querySelector(".hero");
  const art = hero.querySelector(".hero-art"), image = art.querySelector("img");
  const copy = hero.querySelector(".hero-copy"), title = copy.querySelector("h1"), lead = copy.querySelector(".lead"), watch = copy.querySelector(".watch");
  // Na imagem original: tamanho, olho da espiral e limites do corpo.
  const SIZE = [1672, 941], EYE = [935, 545], BODY = { left: 515, right: 1505, top: 18, bottom: 825 };

  const vertex = `#version 300 es
  in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
  // Corre em cada ponto, 60 vezes por segundo: sai cedo onde não há imagem e evita exp() e pow().
  const fragment = `#version 300 es
  precision highp float;
  uniform sampler2D art;
  uniform vec2 view, eye, touch, foot, side;
  uniform vec4 lamp; // posição, força e lugar no braço
  uniform float unit, time, front, twist, flash, wave, force, bend;
  out vec4 color;
  const vec2 SIZE = vec2(1672., 941.), EYE = vec2(935., 545.);
  const vec3 CYAN = vec3(.32, .87, .97);
  float bump(float x) { x = max(0., 1. - x * x * .25); x *= x; return x * x; }
  // Aceso, frente da entrada, impulso que volta a passar e rasto do rato, num ponto do braço.
  vec4 shine(float along) {
    along = max(along, -5.);
    float lit = smoothstep(front - .4, front + 1.8, along);
    return vec4(lit, bump((along - front - .4) * 1.11), bump((mod(along + time * 2.4, 22.) - 11.) * .62) * lit * smoothstep(-5., -1., along), bump((along - lamp.w) * 1.2));
  }
  void main() {
    color = vec4(0.);
    vec2 at = vec2(gl_FragCoord.x, view.y - gl_FragCoord.y), p = (at - eye) / unit;
    // Onda que parte do dedo ou do clique.
    float ring = 0.;
    if (force > 0.) {
      vec2 q = (at - touch) / unit;
      float far = length(q) + .001;
      ring = bump((far - wave * 900.) / 90.) * force;
      p -= q / far * ring * bend;
    }
    // O centro roda mais do que a orla, como uma mola.
    float turn = twist * exp(-dot(p, p) / 160000.), c = cos(turn), s = sin(turn);
    p = mat2(c, s, -s, c) * p;
    vec2 uv = (EYE + p) / SIZE;
    vec2 edge = smoothstep(vec2(0.), vec2(.04), uv) * smoothstep(vec2(0.), vec2(.04), 1. - uv);
    float shown = edge.x * edge.y * (1. - smoothstep(foot.x, foot.y, at.y)) * smoothstep(side.x, side.y, at.x);
    if (shown < .004) return;
    // Ângulo total ao longo do braço: cresce do olho para a cauda. Entre voltas vizinhas o valor
    // salta, por isso misturam-se as duas para a luz não deixar arestas.
    float r = length(p) + .001, angle = atan(p.y, p.x);
    float turns = (7.6 * log(r / 60.) - angle) / 6.28318 + .5, lap = floor(turns), part = turns - lap;
    float low = angle + 6.28318 * (part < .5 ? lap - 1. : lap);
    float blend = part < .5 ? .5 + .5 * smoothstep(0., .3, part) : .5 * smoothstep(.7, 1., part);
    vec4 beam = mix(shine(low), shine(low + 6.28318), blend);
    vec3 glass = max(texture(art, uv).rgb - vec3(.0, .022, .07), 0.) * vec3(.92, 1.04, 1.1);
    vec3 haze = max(textureLod(art, uv, 4.5).rgb - vec3(.0, .03, .09), 0.);
    float strand = min(dot(glass, vec3(.6)) + .12, 1.);
    // Sob o rato, a luz junta-se nos fios que lá passam e o resto baixa um pouco.
    float reach = length(at - lamp.xy) / unit;
    float held = lamp.z * beam.x * (bump(reach / 130.) * .75 + bump(reach / 330.) * beam.w);
    vec3 light = glass * beam.x * (1. - .3 * lamp.z);
    light += (glass * 1.3 + CYAN * haze * .5 * strand) * beam.z;
    light += (glass * 2.6 + haze * 1.5) * beam.y;
    light += (glass * 1.6 + haze * .8) * ring;
    // Só o vidro ganha brilho: no fundo escuro, os blocos de compressão da imagem ficariam à vista.
    light += (glass * 1.8 * smoothstep(.08, .4, dot(glass, vec3(.33))) + haze * .45) * held;
    if (flash > 0.) light += (CYAN * bump(r / 95.) + haze * 1.1 * bump(r / 520.)) * flash;
    light *= shown;
    light = min(light, .8) + .2 * (1. - exp(-max(light - .8, 0.) * 2.5));
    color = vec4(light, max(light.r, max(light.g, light.b)));
  }`;

  // Em píxeis da página: centro e escala da espiral, e onde a luz se apaga em baixo e à esquerda.
  let eye = [0, 0], unit = 1, foot = [0, 1], side = [-2, -1];
  function place() {
    const width = art.offsetWidth, height = art.offsetHeight, wide = BODY.right - BODY.left, tall = BODY.bottom - BODY.top;
    if (upright.matches) {
      // O corpo da espiral enche o espaço acima do título, sem passar muito da largura do ecrã.
      // Em ecrãs baixos passa um pouco para trás da barra, e a cauda sai sempre pela direita.
      const below = title.offsetTop + copy.offsetTop, room = below + 14, fade = width / 390;
      unit = Math.min(room / tall * (room < width * .6 ? 1.22 : 1), width * 1.16 / wide);
      const across = width * .5 + (EYE[0] - (BODY.left + BODY.right) / 2) * unit, spare = room - tall * unit;
      eye = [Math.max(across, width * 1.06 - (SIZE[0] - EYE[0]) * unit), (spare > 0 ? spare / 2 : spare) + (EYE[1] - BODY.top) * unit];
      foot = [below - 70 * fade, below + 34 * fade];
      side = [-2, -1];
    } else {
      // Ao lado do texto. A cauda sai pela direita e a luz desvanece antes de chegar às letras.
      const box = hero.getBoundingClientRect(), text = Math.max(lead.getBoundingClientRect().right, watch.getBoundingClientRect().right) - box.left + (width - box.width) / 2;
      unit = Math.min(height * .9 / tall, width * .62 / wide, 1.35);
      if (height < 540) unit = height * 1.2 / tall;
      const left = (EYE[0] - BODY.left) * unit;
      eye = [Math.min(width * .8, Math.max(width * 1.05 - (SIZE[0] - EYE[0]) * unit, text + left + 16)), (height - tall * unit) * .42 + (EYE[1] - BODY.top) * unit];
      foot = [height - 90, height];
      side = [text - 130, text + 50];
    }
    art.style.transformOrigin = `${eye[0]}px ${eye[1]}px`;
    image.style.width = SIZE[0] * unit + "px";
    image.style.left = eye[0] - EYE[0] * unit + "px";
    image.style.top = eye[1] - EYE[1] * unit + "px";
  }

  const pause = (time) => new Promise((next) => setTimeout(next, time));
  const tick = () => new Promise(requestAnimationFrame);
  async function start() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return false;
    // A imagem é descodificada e o programa compilado fora da linha principal, para não atrasar a entrada.
    const parallel = gl.getExtension("KHR_parallel_shader_compile"), program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const bitmap = await createImageBitmap(image);
    for (let tries = 0; parallel && tries < 120 && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR); tries += 1) await pause(16);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    bitmap.close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.enable(gl.SCISSOR_TEST);
    const uniform = Object.fromEntries(["view", "eye", "touch", "foot", "side", "lamp", "unit", "time", "front", "twist", "flash", "wave", "force", "bend"].map((name) => [name, gl.getUniformLocation(program, name)]));
    let lost = false;
    canvas.addEventListener("webglcontextlost", () => { lost = true; canvas.remove(); delete root.dataset.espiral; });

    // Resolução: nunca mais do que a imagem tem para dar. Escolhe-se antes da entrada e já não muda:
    // trocar o tamanho do canvas a meio do movimento nota-se como um soluço.
    let density = 1, quality = 1, from = 25;
    function fit() {
      place();
      const deep = Math.min(art.offsetHeight, Math.ceil(foot[1])), wide = art.offsetWidth;
      density = Math.min(devicePixelRatio || 1, 1.75, Math.max(1, 1.1 / unit)) * quality;
      const across = Math.round(wide * density), down = Math.round(deep * density);
      canvas.style.height = deep + "px";
      if (canvas.width !== across || canvas.height !== down) { canvas.width = across; canvas.height = down; }
      gl.viewport(0, 0, across, down);
      const left = Math.max(0, Math.floor(side[0] * density));
      gl.scissor(left, 0, across - left, down);
      // A luz parte logo a seguir ao ponto mais afastado que se vê, para a entrada não gastar tempo fora do ecrã.
      const reach = (axis, size) => Math.max(Math.min(eye[axis] / unit, EYE[axis]), Math.min((size - eye[axis]) / unit, SIZE[axis] - EYE[axis]));
      from = 7.6 * Math.log(Math.hypot(reach(0, wide), reach(1, deep)) / 60) + 4.4;
    }

    // Espera que a placa gráfica acabe o que lhe foi pedido e diz quanto demorou.
    async function drain() {
      const asked = performance.now(), fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - asked < 1500) await pause(2);
      gl.deleteSync(fence);
      return performance.now() - asked;
    }
    // Ensaio às escuras: o primeiro desenho acaba de compilar o programa, os seguintes medem o aparelho.
    // Mede-se a placa e não o intervalo entre imagens, que em poupança de bateria é de 33 ms sem culpa dela.
    async function rehearse() {
      const DRAWS = 4, ENOUGH = 11; // ms por desenho com que ainda cabe tudo a 60 por segundo
      render(ENTER / 2);
      await drain();
      gl.enable(gl.BLEND); // sem isto, a placa só faria o último dos desenhos sobrepostos
      for (let draw = 0; draw < DRAWS; draw += 1) render(ENTER / 2);
      const cost = await drain() / DRAWS;
      gl.disable(gl.BLEND);
      if (cost > ENOUGH) { quality = Math.max(.55, Math.sqrt(ENOUGH / cost)); fit(); }
    }
    // A página ainda está a carregar: espera por imagens a ritmo certo, no máximo meio segundo.
    async function settle() {
      const waited = performance.now(), gaps = [];
      let before = await tick();
      while (performance.now() - waited < 500) {
        const now = await tick();
        gaps.push(now - before);
        before = now;
        if (gaps.length > 4) gaps.shift();
        if (gaps.length === 4 && Math.max(...gaps) - Math.min(...gaps) < 6) break;
      }
      return Math.min(34, gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length || 16.7);
    }

    // Entrada: a luz leva 1,8 s da cauda ao olho, enquanto a mola se desenrola.
    const ENTER = 1800;
    // Lugar da luz no braço. O que avança a ritmo quase certo é a distância no ecrã, e não o ângulo:
    // nas voltas de fora, um passo igual em ângulo dava saltos de mais de 100 px entre imagens.
    const EVEN = .7, out = (along) => (60 * Math.exp(along / 7.6)) ** EVEN;
    function front(entered) {
      const start = out(from), end = out(-7);
      return 7.6 * Math.log((start + (end - start) * (1 - (1 - entered) ** 1.3)) ** (1 / EVEN) / 60);
    }
    // Relógio próprio: se uma imagem se atrasar, o movimento abranda um nada em vez de saltar.
    let clock = 0, step = 16.7, last = 0, twist = -2.6, speed = 0, tap = -Infinity, spot = [0, 0], finger = null, seen = true;
    let lamp = [0, 0], aim = lamp, glow = 0, near = 0, bend = 0, lit = false;
    // O mesmo lugar no braço que o programa gráfico calcula, para o ponto do rato.
    function along([x, y]) {
      const across = (x - eye[0]) / unit, down = (y - eye[1]) / unit, angle = Math.atan2(down, across);
      return angle + 2 * Math.PI * Math.floor((7.6 * Math.log((Math.hypot(across, down) + .001) / 60) - angle) / (2 * Math.PI) + .5);
    }
    function render(now) {
      const since = (now - tap) / 1000, arrived = (now - ENTER) / 1000 + .12; // s desde que a luz chega ao olho
      gl.uniform2f(uniform.view, canvas.width, canvas.height);
      gl.uniform2f(uniform.eye, eye[0] * density, eye[1] * density);
      gl.uniform2f(uniform.touch, spot[0] * density, spot[1] * density);
      gl.uniform2f(uniform.foot, foot[0] * density, foot[1] * density);
      gl.uniform2f(uniform.side, side[0] * density, side[1] * density);
      gl.uniform4f(uniform.lamp, lamp[0] * density, lamp[1] * density, glow, along(lamp));
      gl.uniform1f(uniform.unit, unit * density);
      gl.uniform1f(uniform.time, Math.max(0, now - ENTER) / 1000);
      gl.uniform1f(uniform.front, front(Math.min(1, now / ENTER)));
      gl.uniform1f(uniform.twist, twist);
      gl.uniform1f(uniform.flash, arrived < 0 || arrived > 4 ? 0 : Math.min(1, arrived / .22) * Math.exp(-Math.max(0, arrived - .22) * 1.73) * 1.1);
      gl.uniform1f(uniform.bend, bend);
      gl.uniform1f(uniform.wave, Math.min(9, since));
      gl.uniform1f(uniform.force, since < 1.6 ? Math.exp(-since * 2.4) * (1 - since / 1.6) : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function frame(now) {
      if (lost) return;
      requestAnimationFrame(frame);
      if (!seen || document.hidden) { last = 0; return; }
      if (last) step += (Math.min(34, now - last) - step) * .2;
      last = now;
      clock += step;
      const elapsed = step / 1000;
      speed += (-twist * 14 - speed * 4.4) * elapsed;
      twist += speed * elapsed;
      const ease = 1 - Math.exp(-elapsed * 11); // a luz vem um pouco atrás do rato
      lamp = [lamp[0] + (aim[0] - lamp[0]) * ease, lamp[1] + (aim[1] - lamp[1]) * ease];
      glow += (near - glow) * (1 - Math.exp(-elapsed * 7));
      render(clock);
      if (!lit && clock > ENTER - 120) { lit = true; root.dataset.acesa = ""; } // o botão acende com a chegada da luz (style.css)
    }

    await document.fonts?.ready; // o título dá a medida da espiral
    fit();
    await rehearse();
    render(0); // ainda sem luz: o canvas entra na página vazio e a entrada só começa com tudo pronto
    art.append(canvas);
    step = await settle();
    if (lost) return false;
    new ResizeObserver(() => { fit(); render(clock); }).observe(hero);
    new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; }).observe(stage);
    requestAnimationFrame(frame);

    // Só escuta: o scroll e as ligações continuam a ser do resto da página.
    const locate = (point) => { const box = hero.getBoundingClientRect(); return [point.clientX - box.left + (art.offsetWidth - box.width) / 2, point.clientY - box.top]; };
    const wave = (spread) => { spot = aim; tap = clock; bend = spread; };
    const shine = (point) => { aim = locate(point); if (glow < .02) lamp = aim; };

    // Dedo: ilumina e puxa a espiral.
    hero.addEventListener("touchstart", (event) => { shine(event.touches[0]); finger = aim; near = 1; wave(26); }, { passive: true });
    hero.addEventListener("touchmove", (event) => {
      if (!finger) return;
      shine(event.touches[0]);
      const x = finger[0] - eye[0], y = finger[1] - eye[1], arm = Math.max(60, Math.hypot(x, y));
      speed = Math.max(-9, Math.min(9, speed - (x * (aim[1] - finger[1]) - y * (aim[0] - finger[0])) / arm * .09));
      finger = aim;
    }, { passive: true });
    for (const type of ["touchend", "touchcancel"]) hero.addEventListener(type, () => { finger = null; near = 0; }, { passive: true });

    // Rato: só luz, sem deformar. Passa por ali a caminho de outra coisa, e a forma tem de ficar quieta.
    const mouse = (action) => (event) => { if (event.pointerType === "mouse") action(event); };
    stage.addEventListener("pointermove", mouse((event) => {
      shine(event);
      near = Math.max(0, Math.min(1, 3 - Math.hypot(aim[0] - eye[0], aim[1] - eye[1]) / unit / 230));
    }), { passive: true });
    stage.addEventListener("pointerdown", mouse((event) => { shine(event); if (near > 0) wave(0); }), { passive: true });
    stage.addEventListener("pointerleave", mouse(() => { near = 0; }), { passive: true });
    return true;
  }

  place();
  addEventListener("resize", place);
  document.fonts?.ready.then(place);
  // A imagem parada fica escondida enquanto a viva se prepara, senão aparecia e voltava a apagar-se.
  const giveUp = () => { delete root.dataset.espiral; };
  if (!still.matches) {
    root.dataset.espiral = "viva";
    image.decode().then(start).then((alive) => { if (!alive) giveUp(); }).catch(giveUp);
  }
})();

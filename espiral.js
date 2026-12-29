// Abertura no telemóvel ao alto: a luz percorre a espiral até ao centro e o toque fá-la rodar.
// A arte é a mesma imagem da página; aqui só ganha luz e movimento. Sem WebGL 2, ou com
// movimento reduzido, fica a imagem parada no mesmo sítio.
(() => {
  const upright = matchMedia("(max-width: 760px) and (orientation: portrait)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const stage = document.querySelector(".palco"), hero = stage.querySelector(".hero");
  const art = hero.querySelector(".hero-art"), image = art.querySelector("img"), title = hero.querySelector("h1");
  // Na imagem original: tamanho, olho da espiral e limites do corpo.
  const SIZE = [1672, 941], EYE = [935, 545], BODY = { left: 515, right: 1505, top: 18, bottom: 825 };

  const vertex = `#version 300 es
  in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
  const fragment = `#version 300 es
  precision highp float;
  uniform sampler2D art;
  uniform vec2 view, eye, touch;
  uniform float unit, foot, time, front, twist, flash, wave, force;
  out vec4 color;
  const vec2 SIZE = vec2(1672., 941.), EYE = vec2(935., 545.);
  const vec3 CYAN = vec3(.32, .87, .97);
  // Aceso, frente da entrada e impulso que volta a passar, num ponto do braço.
  vec3 shine(float along) {
    along = max(along, -5.);
    float lit = smoothstep(front - .4, front + 1.8, along);
    float beat = mod(along + time * 2.4, 22.) - 11.;
    return vec3(lit, exp(-pow((along - front - .4) / .9, 2.)), exp(-beat * beat / 2.6) * lit * smoothstep(-5., -1., along));
  }
  void main() {
    vec2 at = vec2(gl_FragCoord.x, view.y - gl_FragCoord.y);
    vec2 p = (at - eye) / unit;
    // Onda que parte do dedo.
    vec2 q = (at - touch) / unit;
    float far = length(q), ring = exp(-pow((far - wave * 900.) / 90., 2.)) * force;
    p -= normalize(q + .001) * ring * 26.;
    // O centro roda mais do que a orla, como uma mola.
    float turn = twist * exp(-dot(p, p) / 160000.), c = cos(turn), s = sin(turn);
    p = mat2(c, s, -s, c) * p;
    vec2 uv = (EYE + p) / SIZE;
    float r = length(p) + .001, angle = atan(p.y, p.x);
    // Ângulo total ao longo do braço: cresce do olho para a cauda. Entre voltas vizinhas o valor
    // salta, por isso misturam-se as duas para a luz não deixar arestas.
    float turns = (7.6 * log(r / 60.) - angle) / 6.28318 + .5, lap = floor(turns), part = fract(turns);
    float near = smoothstep(.0, .3, part) * .5 + smoothstep(.7, 1., part) * .5;
    vec3 inner = shine(angle + 6.28318 * (part < .5 ? lap - 1. : lap)), outer = shine(angle + 6.28318 * (part < .5 ? lap : lap + 1.));
    vec3 beam = part < .5 ? mix(inner, outer, .5 + near) : mix(inner, outer, near - .5);
    float lit = beam.x, head = beam.y, flow = beam.z;
    vec3 glass = max(texture(art, uv).rgb - vec3(.0, .022, .07), 0.) * vec3(.92, 1.04, 1.1);
    vec3 haze = max(textureLod(art, uv, 4.5).rgb - vec3(.0, .03, .09), 0.);
    float strand = clamp(dot(glass, vec3(.6)) + .12, 0., 1.);
    vec3 light = glass * lit;
    light += (glass * 1.3 + CYAN * haze * .5 * strand) * flow;
    light += (glass * 2.6 + haze * 1.5) * head;
    light += (glass * 1.6 + haze * .8) * ring;
    light += (CYAN * exp(-r * r / 9000.) + haze * 1.1 * exp(-r / 420.)) * flash;
    vec2 edge = smoothstep(vec2(0.), vec2(.04), uv) * smoothstep(vec2(0.), vec2(.04), 1. - uv);
    light *= edge.x * edge.y * (1. - smoothstep(foot - 70. * view.x / 390., foot + 34. * view.x / 390., at.y));
    light = min(light, .8) + .2 * (1. - exp(-max(light - .8, 0.) * 2.5));
    color = vec4(light, max(light.r, max(light.g, light.b)));
  }`;

  let eye = [0, 0], unit = 1, foot = 0;
  function place() {
    if (!upright.matches) return;
    const width = art.offsetWidth, below = title.offsetTop + title.offsetParent.offsetTop;
    foot = below;
    // O corpo da espiral enche o espaço acima do título, sem passar muito da largura do ecrã.
    const room = below + 14, wide = BODY.right - BODY.left, tall = BODY.bottom - BODY.top;
    // Em ecrãs baixos passa um pouco para trás da barra, e a cauda sai sempre pela direita.
    unit = Math.min(room / tall * (room < width * .6 ? 1.22 : 1), width * 1.16 / wide);
    const across = width * .5 + (EYE[0] - (BODY.left + BODY.right) / 2) * unit, spare = room - tall * unit;
    eye = [Math.max(across, width * 1.06 - (SIZE[0] - EYE[0]) * unit), (spare > 0 ? spare / 2 : spare) + (EYE[1] - BODY.top) * unit];
    art.style.transformOrigin = `${eye[0]}px ${eye[1]}px`;
    image.style.width = SIZE[0] * unit + "px";
    image.style.left = eye[0] - EYE[0] * unit + "px";
    image.style.top = eye[1] - EYE[1] * unit + "px";
  }

  function start() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    const uniform = Object.fromEntries(["view", "eye", "touch", "unit", "foot", "time", "front", "twist", "flash", "wave", "force"].map((name) => [name, gl.getUniformLocation(program, name)]));
    canvas.addEventListener("webglcontextlost", () => { canvas.remove(); delete root.dataset.espiral; });
    art.append(canvas);
    root.dataset.espiral = "viva";

    let density = 1;
    const fit = () => {
      place();
      density = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(art.offsetWidth * density);
      canvas.height = Math.round(art.offsetHeight * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    fit();
    new ResizeObserver(fit).observe(hero);
    document.fonts?.ready.then(fit);

    // Entrada: a luz leva 1,5 s da cauda ao olho, enquanto a mola se desenrola.
    const ENTER = 1500, FAR = 25;
    let begin = 0, last = 0, twist = -2.6, speed = 0, tap = -Infinity, spot = [0, 0], finger = null;
    function frame(now) {
      requestAnimationFrame(frame);
      if (!upright.matches || document.hidden || hero.style.visibility === "hidden" || stage.getBoundingClientRect().bottom < 0) { last = now; return; }
      begin ||= now;
      const elapsed = Math.min(40, now - (last || now)) / 1000, t = (now - begin) / ENTER;
      last = now;
      speed += (-twist * 14 - speed * 4.4) * elapsed;
      twist += speed * elapsed;
      const entered = Math.min(1, t), front = FAR - (FAR + 7) * (1 - (1 - entered) ** 1.7);
      const since = (now - tap) / 1000;
      gl.uniform2f(uniform.view, canvas.width, canvas.height);
      gl.uniform2f(uniform.eye, eye[0] * density, eye[1] * density);
      gl.uniform2f(uniform.touch, spot[0] * density, spot[1] * density);
      gl.uniform1f(uniform.unit, unit * density);
      gl.uniform1f(uniform.foot, foot * density);
      gl.uniform1f(uniform.time, Math.max(0, now - begin - ENTER) / 1000);
      gl.uniform1f(uniform.front, front);
      gl.uniform1f(uniform.twist, twist);
      gl.uniform1f(uniform.flash, t < .8 ? 0 : Math.min(1, (t - .8) / .15) * Math.exp(-Math.max(0, t - .95) * 2.6) * 1.1);
      gl.uniform1f(uniform.wave, Math.min(9, since));
      gl.uniform1f(uniform.force, since < 1.6 ? Math.exp(-since * 2.4) : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);

    // O dedo puxa a espiral. Só escuta: o scroll e as ligações continuam a ser do resto da página.
    const locate = (touch) => { const box = hero.getBoundingClientRect(); return [touch.clientX - box.left, touch.clientY - box.top]; };
    hero.addEventListener("touchstart", (event) => { finger = locate(event.touches[0]); spot = finger; tap = performance.now(); }, { passive: true });
    hero.addEventListener("touchmove", (event) => {
      if (!finger) return;
      const now = locate(event.touches[0]), x = finger[0] - eye[0], y = finger[1] - eye[1], reach = Math.max(60, Math.hypot(x, y));
      speed = Math.max(-9, Math.min(9, speed - (x * (now[1] - finger[1]) - y * (now[0] - finger[0])) / reach * .09));
      finger = now;
    }, { passive: true });
    for (const type of ["touchend", "touchcancel"]) hero.addEventListener(type, () => { finger = null; }, { passive: true });
  }

  let started = false;
  function open() {
    if (started || !upright.matches) return;
    started = true;
    place();
    addEventListener("resize", place);
    if (still.matches) return;
    image.decode().then(start, () => {});
  }
  open();
  upright.addEventListener("change", open);
})();

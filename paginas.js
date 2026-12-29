{
  // Linha do tempo: preenche-se à medida que se desce
  const linha = document.querySelector('.percurso .timeline'), pontos = [...document.querySelectorAll('.percurso .role')];
  // Índice da política: marca o ponto que se está a ler
  const links = [...document.querySelectorAll('.indice a')], titulos = links.map((a) => document.querySelector(a.getAttribute('href')));
  const atualizar = () => {
    if (linha) {
      const r = linha.getBoundingClientRect(), y = innerHeight * .62;
      linha.style.setProperty('--p', Math.min(1, Math.max(0, (y - r.top) / r.height)).toFixed(3));
      pontos.forEach((p) => p.classList.toggle('on', p.getBoundingClientRect().top < y));
    }
    if (links.length) {
      const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      let n = 0; titulos.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * .35) n = i; }); if (fim) n = links.length - 1;
      links.forEach((a, i) => { if (i === n) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
  };
  addEventListener('scroll', atualizar, { passive: true }); addEventListener('resize', atualizar); atualizar();
}

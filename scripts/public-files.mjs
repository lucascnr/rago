import { access } from 'node:fs/promises';

// Direct Upload manifest: do not infer public files from every tracked path.
export const publicFiles = [
  'index.html', 'en/index.html', 'especialista/index.html', 'en/specialist/index.html',
  'consultoria-ia/index.html', 'en/ai-consulting/index.html', 'consultoria.css', 'sinistros.js',
  'privacidade/index.html', 'en/privacy/index.html', '404.html',
  'style.css', 'site.js', 'inicio.js', 'espiral.js', 'paginas.js', 'language.js', 'robots.txt', 'sitemap.xml',
  'assets/dm-sans-LICENSE.txt', 'assets/dm-sans.woff2',
  'assets/manrope-LICENSE.txt', 'assets/manrope.woff2',
  'assets/espiral-960.webp', 'assets/espiral.webp',
  'assets/favicon-16.png', 'assets/favicon-32.png', 'assets/favicon-64.png',
  'assets/lucas-carneiro.webp', 'assets/ricardo-barcelo.webp', 'assets/logo-light-450.webp', 'assets/logo-light.png', 'assets/logo.png',
  'assets/rago-video.mp4', 'assets/rago-video-en.mp4', 'assets/video-poster.jpg', 'assets/video-poster-en.jpg',
  'assets/partilha.jpg', 'assets/partilha-en.jpg',
  'assets/video-capa.jpg', 'assets/video-capa-en.jpg',
];
for (const path of publicFiles) await access(new URL('../' + path, import.meta.url));
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  console.log(JSON.stringify(publicFiles.map(path => '/' + path)));
}

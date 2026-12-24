# RAGO — website institucional

Site estático em português de Portugal. As duas páginas partilham `style.css`, `site.js` e os recursos de `assets/`. As fontes Manrope e DM Sans são servidas localmente e as respetivas licenças estão na mesma pasta.

## Executar localmente

Na pasta que contém este ficheiro, execute um servidor HTTP estático.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Abra a [página inicial](http://127.0.0.1:8080/) ou o [percurso do especialista](http://127.0.0.1:8080/especialista/). Para testar também o avanço no vídeo por intervalos de bytes, use um servidor com suporte para pedidos Range, por exemplo `npx http-server . -a 127.0.0.1 -p 8080`.

## Contacto e vídeo

O formulário prepara uma mensagem dirigida a `contacto@rago.pt`. O visitante revê e envia o pedido na sua aplicação de e-mail. Em alternativa, pode copiar a mensagem. Não há servidor de envio nem reserva automática na agenda.

O vídeo institucional mantém as legendas incorporadas. A página inclui uma versão em texto. A reprodução começa por iniciativa do visitante. Sem JavaScript, o leitor conserva os controlos nativos e o pedido de diagnóstico pode ser feito por e-mail.

A simulação parte de 120 pedidos por mês e 10 minutos poupados por pedido. Os valores são ilustrativos.

## Publicação

A raiz do site corresponde a esta pasta. Os URLs canónicos, os metadados de partilha, os dados estruturados e o mapa do site assumem `https://rago.pt/`. Se o endereço público mudar, atualize as duas páginas HTML, `robots.txt` e `sitemap.xml` em conjunto.

As duas páginas estão preparadas para indexação. Se publicar uma pré-visualização que deva permanecer privada, limite o acesso no alojamento. Na publicação definitiva, confirme os redirecionamentos para o domínio canónico, o acesso aos recursos e a disponibilidade de `/sitemap.xml`.

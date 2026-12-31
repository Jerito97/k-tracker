# Ramyeon · 라면

Mi tracker personal de k-dramas y películas coreanas. Es una app web instalable en el iPhone, con la interfaz en español y estética de papel rosado y flores de cerezo.

- **Explorar:** arriba, **Vuelven** (series que ya vi con temporada nueva anunciada o por salir; "Ver todos" las muestra en Vista), **Para vos** (recomendaciones a partir de lo que califiqué con 8 o más) y **De tus actores** (lo que se viene y lo que salió hace poco de los actores que sigo). Después, cuatro modos que entran siempre en el ancho: **Estrenos**, **En emisión**, **Próximos** e **Imperdibles** (lo mejor puntuado de siempre). Tipo, Género y **Prometen** están a la vista; el botón de filtros abre una hoja con todos (año, plataforma en Argentina, puntaje de TMDB, cantidad de capítulos y "Ocultar lo que ya vi"), con un numerito de cuántos hay activos. También hay búsqueda por nombre.
- **Ficha:** póster grande, título en inglés y original en hangul, puntaje de TMDB, mi nota y plataforma, sinopsis en español (o en inglés si no hay traducción), reparto (cada actor lleva a su página y dice en qué otros títulos míos aparece: "También en…"), dónde verlo, **"Si te gustó esto…"** con dramas coreanos parecidos y fechas. Tiene botones para **Para ver / Viendo / Vista / Abandonada**; en lo visto se puede corregir el día en que lo terminé (los capítulos marcados ese mismo día se mueven con la fecha).
- **Capítulos:** fila de capítulos por temporada (1화, 2화…) que se marcan con un toque, botón "Marcar siguiente capítulo", la sinopsis del próximo capítulo tapada para no comerme spoilers (en español si TMDB la tiene) y aviso de capítulos que ya salieron y no vi.
- **Mi nota y reseña:** del 1 al 10, al lado del puntaje de TMDB. **Compartir como imagen** arma una tarjeta formato historia (póster, nota y reseña) para mandar o subir.
- **Mi lista:** pestañas por estado, con orden (más recientes, A–Z, mi nota, puntaje de TMDB, más nuevos, los que agregué primero) y filtros por tipo y género. La lupa busca por título en toda la lista, y la pestaña **Mis actores** muestra a quienes sigo. Las series que estoy viendo muestran cuántos capítulos tengo pendientes y un botón **+ Cap. N** que marca el siguiente sin entrar a la ficha; en Para ver, lo que todavía no salió dice cuándo sale ("En 12 días", "Sale el 5 feb", con la fecha actual de TMDB); las vistas que vuelven dicen "Vuelve: T2 · fecha", y arriba aparece **Esta semana**: los capítulos que salen en los próximos 7 días de lo que estoy viendo o quiero ver. Si hoy sale un capítulo de algo que estoy viendo y no lo vi, la pestaña Mi lista de la barra de abajo muestra un puntito.
- **Actores:** foto, nombre en hangul, edad, biografía y todos sus dramas y películas coreanas, marcando cuáles vi. Con **Seguir** los marco como favoritos: sus títulos aparecen con ★ en Explorar.
- **Amigos** (cuando hay alguien más anotado): qué está viendo cada persona, lo último que empezó, terminó o dejó, y su perfil con lo que le encantó y no vi, las notas de lo que vimos las dos personas y su lista. En la ficha se ve quién más la vio, su nota y su reseña. Todos ven lo de todos.
- Al marcar el último capítulo de lo estrenado, la serie pasa sola a Vistas (si se desmarca, vuelve a Viendo). Si el estado se elige a mano, la app lo respeta.
- **Tu ADN** (Perfil → Mi ADN): historias sobre todo lo cargado, sin hablar de fechas. El completo se abre con 20 vistas; el de series y el de películas, con 5 de ese tipo (`ADN_MIN` y `ADN_PARTE_MIN` en `src/lib/adn.ts`). Termina en imágenes para compartir (hélice, paquete y afiche).
- **Perfil:** dos pestañas. **Lo que vi** es un estante con lo que terminé, mes por mes, con mi nota (la mejor de cada mes va en grande) y un salto por año; "Corregir fechas" permite elegir varias y pasarlas juntas a otro día. **Mi ADN** tiene mis mejores notas, géneros, cómo puntúo comparado con TMDB, dónde no coincido con la mayoría, los actores que más se repiten y récords. Lo que no tiene datos no se muestra. Desde ahí se abre el **resumen del año**, en historias, que termina en una imagen para compartir, con tres diseños (ticket, fotitos y pasaje). El engranaje lleva a Mi cuenta.
- **Sin conexión:** lo último que abrí queda guardado en el teléfono y se puede ver sin internet (marcar capítulos necesita conexión).
- **Modo oscuro:** automático, sigue la configuración del iPhone.

Los datos de los títulos vienen de [TMDB](https://www.themoviedb.org/): series y pelis con país de origen Corea del Sur **y** habladas en coreano (así no se cuelan producciones coreanas en inglés).

## Cómo está hecho

| Pieza | Qué usa |
|---|---|
| App | Next.js 14 (App Router) + TypeScript, en Vercel (plan Hobby) |
| Datos de títulos | API de TMDB, llamada **solo desde el servidor**: la key nunca llega al navegador. Las respuestas se cachean entre 30 minutos y 1 día. |
| Mis datos | Postgres en **Neon** (plan gratis, se conecta desde Vercel). Las tablas se crean solas la primera vez. |
| Acceso | Cada quien entra con nombre y contraseña, y la sesión dura un año. Quien administra la app usa `ILGI_PASSWORD`; el resto crea su cuenta con un link de invitación de un solo uso (vence en 7 días), que sale de **Mi cuenta**. Sin sesión, la API responde 401. |
| Instalable | Manifest + íconos para "Agregar a inicio" en iPhone (pantalla completa, respeta el notch). Un service worker (`public/sw.js`) guarda páginas, archivos y pósters para usarla sin conexión. |
| Tipografía | Cormorant Garamond para títulos, Noto Serif KR para el hangul y el texto. Se sirven desde la propia app con `next/font`. |
| Imágenes | Los pósters se piden a TMDB en el tamaño que se muestran (w342 en grillas, w92/w185 en miniaturas). |
| Velocidad | Las funciones corren en São Paulo (`gru1`, en `vercel.json`), la misma región que la base de Neon. Explorar llega con la primera tanda de pósters ya armada y cada pestaña muestra un esqueleto al instante mientras carga. |

Como mis datos viven en Neon, no se pierden si borro el caché del iPhone ni si cambio de teléfono.

```
src/
  app/
    page.tsx              Explorar (pantalla principal)
    serie/[id], peli/[id] Ficha de cada título
    lista/                Mi lista (con "Esta semana")
    amigos/, amigos/[id]  Lo que mira el resto, y el perfil de cada persona
    persona/[id]          Página de un actor o actriz
    perfil/               Mi perfil
    entrar/               Entrar, y crear la cuenta desde una invitación
    cuenta/               Mi cuenta: nombre, invitar, cerrar sesión
    manifest.ts           Manifest de la PWA
    api/
      explorar/           Resultados filtrados (TMDB + mis estados)
      buscar/             Búsqueda por nombre
      biblioteca/[media]/[id]  PUT estado/nota/reseña · DELETE sacar de la lista
      episodios/[id]      Marcar / desmarcar capítulos
      estados/            Mis estados (para refrescar Explorar)
      actores/[id]        Seguir / dejar de seguir
      tarjeta/[media]/[id]  Imagen para compartir (next/og)
      entrar/             Login con la contraseña
  components/             Pantallas cliente (Explorar, capítulos, nota, etc.) e íconos
  lib/
    tmdb.ts               Cliente de TMDB (descubrir, buscar, ficha, temporadas)
    biblioteca.ts         Mis datos en Postgres
    resumen.ts            El resumen del año
    adn.ts                Tu ADN: quién sos según todo lo que cargaste
    genes.ts              Los géneros agrupados y el tipo que se gana con cada uno
    laminas-adn.tsx       Las imágenes para compartir Tu ADN
    laminas.tsx           Los tres diseños para compartir el año
    tarjeta.ts            Fuentes y fotos para las imágenes que se comparten
    perfil.ts             Mi estante, mis gustos y mis récords
    amigos.ts             Lo de las otras personas (solo lectura)
    semana.ts             Capítulos que salen esta semana
    paravos.ts            Recomendaciones "Para vos"
    actores.ts            Actores que sigo y sus novedades
    vuelven.ts            Series vistas con temporada nueva
    imagenes.ts           Tamaños de imagen de TMDB
    db.ts                 Conexión y creación de tablas
    filtros.ts            Filtros de Explorar ↔ URL
    auth.ts, middleware   Cookie de sesión y primer filtro
    usuario.ts            Usuarios, sesiones e invitaciones
    mio.ts                Puerta a los datos: cada consulta ve solo los de quien la hace
```

### Tablas

Las tres tablas de datos llevan `usuario_id`: cada quien tiene su lista, sus capítulos y sus actores.

- `usuarios`, `sesiones`, `invitaciones`: cuentas, sesiones abiertas y links de un solo uso. Las contraseñas se guardan con scrypt; de los códigos se guarda solo el hash.
- `titulos`: un registro por título que agregué, con estado, nota, reseña y fechas. Guarda además una copia de los datos básicos (título, póster, géneros, duración y reparto principal) para que la lista y las estadísticas no dependan de TMDB.
- `actores_seguidos`: los actores y actrices que sigo (id de TMDB, nombre y foto).
- `episodios_vistos`: un registro por capítulo marcado, con su duración (para las horas vistas).

### Detalles de los filtros

- **Estrenos:** ordenados del más nuevo al más viejo, por fecha de estreno o primera emisión.
- **En emisión:** series con capítulos emitidos entre 10 días atrás y 10 días adelante. Para películas: estrenadas en las últimas 6 semanas.
- **Próximos:** fecha de estreno futura, de la más cercana a la más lejana.
- **Imperdibles:** lo mejor puntuado en TMDB, de mayor a menor. Solo entran series con 200 votos o más y películas con 300 o más, para que no se cuelen títulos desconocidos con pocas notas. Los filtros siguen funcionando (por ejemplo, los mejores thrillers, o los mejores de 2016).
- **Prometen** (en Estrenos, En emisión y Próximos): deja solo lo que tiene buena pinta y dice por qué en cada tarjeta. Cuenta como motivo, alcanza con uno:
  - ya salió y arrancó con ★ 7,5 o más (con al menos 10 votos);
  - actúa alguien que sigo;
  - quien la escribe o dirige ya hizo algo con ★ 7,8 o más y 100 votos ("Escrita por quien hizo Mr. Sunshine").
  Si no hay ninguno de esos, hacen falta dos de estos: una figura en los tres primeros del elenco, un canal fuerte (Netflix, tvN, JTBC, Disney+, Coupang Play) o mucha expectativa en TMDB. Si ya tiene 30 votos o más y la nota es menor a 7, no entra aunque tenga buen elenco. Los umbrales están en `src/lib/tmdb.ts`.
- **Capítulos:** TMDB no permite filtrar por esto, así que se filtra después de recibir los resultados. Solo aplica a series.
- **Plataforma:** según lo que TMDB tiene cargado para Argentina, que suele ser poco para dramas coreanos.

## Correrlo en local

Requisitos: Node 18.18+ y un Postgres. Sirve una base de Neon (podés crear una branch de desarrollo) o uno local.

```bash
npm install
cp .env.example .env.local   # y completá las 3 variables
npm run dev
```

Abrí http://localhost:3000. En desarrollo, si `ILGI_PASSWORD` está vacía, no pide contraseña.

## Deploy en Vercel

1. **TMDB:** conseguí una key gratis en https://www.themoviedb.org/settings/api.
2. **Neon:** en el proyecto de Vercel, andá a **Storage → Create Database → Neon** (plan Free) y conectala al proyecto. Eso agrega `DATABASE_URL` sola.
3. **Variables:** en **Settings → Environment Variables**, cargá `TMDB_API_KEY` y `ILGI_PASSWORD`.
4. **Deploy.**
5. **En el iPhone:** abrí la URL en Safari, entrá con tu nombre (al principio, `Jero`; se cambia en **Mi cuenta**) y la contraseña, y tocá **Compartir → Agregar a inicio**.

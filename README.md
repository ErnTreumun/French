# Bonjour !

App web instalable (PWA) para leer y escribir en francés, con miras al C1–C2:

- **Leer:** noticias del día, microficciones, clásicos cortos, y diez clásicos largos en partes con glosario y preguntas (Poincaré, Zola, Hugo, Valéry, Voltaire, Whymper, Maupassant, Diderot, Alain, Proust).
- **Escribir:** taller con temas y dosieres del tipo DALF, corrección en dos pasos, cuaderno de errores, frases del día y examen de práctica.
- **Vocabulario:** paquetes temáticos con repaso espaciado y, en cada uno, dos textos para leer, completar y escribir.
- **Gramática** B2–C2, con ejercicios que vuelven cuando se fallan.

- Ábrela en el teléfono y elige **Instalar** (Android, Chrome) o **Compartir → Agregar a inicio** (iPhone, Safari).
- Funciona sin conexión; las noticias nuevas se descargan cuando hay red.
- Tus palabras, tus textos y tu progreso se guardan solo en el teléfono (Réglages → sauvegarde para copiarlos).
- La corrección de un texto no la hace la página: la app prepara un mensaje para copiar y pegar en Claude, y luego lee la respuesta pegada.
- « Vérifier sans IA » revisa un texto en el propio teléfono, con un diccionario y reglas: es prudente y no ve todo.
- Todo es gratis: no usa ningún servicio de pago (GitHub Pages, Wiktionnaire y la voz del teléfono).

## Cómo se actualiza

`.github/workflows/carnet.yml` publica el sitio en GitHub Pages cada vez que cambia el repositorio y, varias veces al día (en la madrugada y la mañana, y luego hacia las 16 h 40 y las 19 h, hora de París; GitHub suele atrasar estas tareas unas horas), agrega las **brèves**: título y resumen de los flujos RSS de Le Monde, France 24, franceinfo y Le Figaro (Francia, y el mundo con África, Asia, las Américas y Europa, alternando las fuentes), de actu.fr, France 3, 20 Minutes y Le Parisien para París, de The Conversation (artículos de investigadores: solo título, resumen y enlace), y la **agenda** de la Ciudad (datos abiertos « Que faire à Paris ? »: jazz, mercados, deporte…) (`tools/breves.py`), con el enlace al artículo completo. Las brèves se guardan en `data/news/` y se borran después de 21 días (`tools/manifest.py`).
- `data/flux.json`: estado de cada fuente en las últimas pasadas (descargada o no, cuántos artículos, cuántos descartados y por qué). Si una fuente no aporta nada, mira ahí.

- Primera vez: Settings → Pages → Source: **GitHub Actions**; después Actions → Carnet → **Run workflow**.
- Si las noticias dejan de llegar: pestaña Actions → Carnet → mira el último registro, o pulsa **Run workflow**.

## Fuentes y licencias

- `data/lexique.json` (diccionario del corrector): derivado del lexique français de Dicollecte / Grammalecte (Olivier R., MPL 2.0) en la versión de LanguageTool (french-pos-dict, CC BY-SA 4.0); este archivo conserva esas licencias.
- Clásicos de `data/stories/longues.json`: textos de dominio público tomados de [Wikisource](https://fr.wikisource.org).
- The Conversation y los demás medios: solo título, resumen y enlace al artículo original.

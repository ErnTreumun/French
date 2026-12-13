# Bonjour !

App web instalable (PWA) para aprender francés: noticias del día, microficciones, vocabulario con repaso espaciado y gramática B2–C1.

- Ábrela en el teléfono y elige **Instalar** (Android, Chrome) o **Compartir → Agregar a inicio** (iPhone, Safari).
- Funciona sin conexión; las noticias nuevas se descargan cuando hay red.
- Tus palabras y tu progreso se guardan solo en el teléfono (Réglages → sauvegarde para copiarlos).
- Todo es gratis: no usa ningún servicio de pago (GitHub Pages, Wiktionnaire y la voz del teléfono).

## Cómo se actualiza

`.github/workflows/carnet.yml` publica el sitio en GitHub Pages cada vez que cambia el repositorio y, varias veces al día (en la madrugada y la mañana, y luego hacia las 16 h 40 y las 19 h, hora de París; GitHub suele atrasar estas tareas unas horas), agrega las **brèves**: título y resumen de los flujos RSS de Le Monde, France 24, franceinfo y Le Figaro (Francia, y el mundo con África, Asia y las Américas), y de Le Parisien y Sortir à Paris para París (`tools/breves.py`), con el enlace al artículo completo. Las brèves se guardan en `data/news/` y se borran después de 21 días (`tools/manifest.py`).

- Primera vez: Settings → Pages → Source: **GitHub Actions**; después Actions → Carnet → **Run workflow**.
- Si las noticias dejan de llegar: pestaña Actions → Carnet → mira el último registro, o pulsa **Run workflow**.

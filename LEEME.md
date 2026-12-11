# Menú semanal · Power-Up para Trello

Un botón «Generar menú» en vuestro tablero de Trello. Elige platos de la lista **Repertorio**, los pone en **Menú de la semana** (una tarjeta por día, con fecha) y crea una tarjeta **Lista de compras** con los ingredientes.

## Instalación (una sola vez, ~15 minutos)

### 1. Publicar los archivos (GitHub Pages, gratis)
1. Crea una cuenta en github.com si no tienes.
2. Crea un repositorio nuevo **público**, por ejemplo `menu-trello`.
3. «Add file → Upload files» y sube **todos** los archivos de esta carpeta (sin la carpeta, solo los archivos).
4. Settings → Pages → Source: «Deploy from a branch», rama `main`, carpeta `/ (root)` → Save.
5. Tras uno o dos minutos tendrás una dirección como `https://TU-USUARIO.github.io/menu-trello/`.

### 2. Crear el Power-Up en Trello
1. Crea el tablero nuevo (p. ej. «Comidas») dentro de un Workspace donde los dos seáis miembros.
2. Entra en **https://trello.com/power-ups/admin** (puede redirigir a trello.com/apps/admin). La primera vez te pide aceptar un acuerdo de desarrollador.
3. **New** → elige que la app usa capacidades de Power-Up.
   - Workspace: el del tablero.
   - Name: `Menu semanal`
   - Iframe connector URL: `https://TU-USUARIO.github.io/menu-trello/index.html`
   - Emails y autor: los tuyos.
4. Pestaña **Capabilities**: activa **Board buttons** y **Card buttons**.
5. Pestaña **Trello Auth** (o «API key»): **Generate a new API Key**. En *Allowed origins* añade `https://TU-USUARIO.github.io`.

### 3. Pegar la API key
En GitHub abre `config.js`, pulsa el lápiz y cambia `PEGA_AQUI_TU_API_KEY` por la clave. Commit. Espera un minuto.

### 4. Activarlo en el tablero
En el tablero: **Power-Ups → Custom** (o buscar «Menu semanal») → Añadir.
Aparece el botón **Generar menú** arriba del tablero.

### 5. Primer uso
- Pulsa **Generar menú** → **Conectar con Trello** → Permitir. (Tu pareja hace esto una vez con su cuenta.)
- **Preparar tablero** crea las listas, las etiquetas y, si quieres, 12 platos de ejemplo.
- Elige semana y días y pulsa **Generar menú**.

## Uso diario
- **Añadir un plato**: tarjeta nueva en *Repertorio*. Etiqueta de categoría (Carne, Pollo, Pescado, Vegetariano, Pasta, Legumbres, Sopa) y, si aplica, *Rápida* o *Elaborada*.
- **Ingredientes**: en la descripción del plato, separados por comas o uno por línea. Lo que escribas debajo de una línea `---` o `Notas:` no entra en la lista de compras.
- **Fijar un día**: pon la etiqueta *Fijo* en la tarjeta del menú; al regenerar se conserva.
- **Cambiar un día**: abre la tarjeta del menú → botón **Otro plato**.
- **Pausar un plato**: muévelo fuera del Repertorio (o archívalo).
- **Reglas**: en la ventana de «Generar menú» → *Reglas de la rotación* (no repetir N semanas, máximo por categoría, nada elaborado de lunes a jueves).

Consejo: con 15 platos o más la regla de «no repetir en 2 semanas» se cumple siempre; con menos, el generador la relaja cuando no le quedan opciones.

## Si algo falla
- *«Falta la API key en config.js»*: revisa el paso 3.
- La ventana de conexión no se abre o vuelve a pedir permiso: comprueba *Allowed origins* (paso 2.5).
- El botón no aparece: revisa que la URL del conector termine en `index.html` y que las *Capabilities* estén activadas.

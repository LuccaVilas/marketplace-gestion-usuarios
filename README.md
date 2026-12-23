# Legajo

Gestión del personal interno de un marketplace. Responde una pregunta que un ABM común no puede contestar: **¿cómo era el equipo un día cualquiera del pasado?**

![Padrón al 31 de marzo de 2026, con la línea de tiempo arriba y los datos que cambiaron desde entonces resaltados](docs/padron-en-una-fecha.png)

Se arrastra la línea de tiempo y el padrón vuelve a esa fecha: quién estaba, en qué área y con qué puesto. Lo que cambió desde entonces aparece marcado junto a su valor actual.

## El problema

Cuando un sistema de personal edita un registro, el dato anterior se pierde. Cuando lo borra, se pierde la persona. Y si dos cuentas editan a la vez, la segunda pisa a la primera sin que nadie se entere.

| Situación | Cómo se resuelve |
| --- | --- |
| Saber cómo era el padrón en una fecha | Cada cambio guarda una foto completa. Una consulta con `ROW_NUMBER()` toma la última de cada persona hasta ese día. |
| Confiar en el historial | Dos *triggers* de SQLite rechazan cualquier `UPDATE` o `DELETE` sobre los movimientos. |
| Dos personas editan a la vez | Cada edición declara con `If-Match` la versión que estaba viendo. Si quedó vieja, la API responde `412` y la interfaz combina los cambios. |
| Alguien deja la empresa | La baja conserva los datos, y después se puede registrar un reingreso. |

### Ediciones simultáneas

Si cada persona tocó datos distintos, las dos ediciones se combinan solas. Si tocaron el mismo, decide quien está guardando.

![Diálogo que avisa que otra cuenta guardó cambios y permite elegir entre los dos puestos](docs/edicion-simultanea.png)

## Probarlo

Hace falta [Node.js](https://nodejs.org) 22.12 o posterior.

```bash
git clone https://github.com/LuccaVilas/marketplace-gestion-usuarios
cd marketplace-gestion-usuarios
npm install
npm run dev
```

Abrí <http://localhost:5173> y elegí una de las cuentas de demostración. La base se crea sola, con 46 personas ficticias y un año y medio de historia.

| Usuario | Contraseña | Permiso |
| --- | --- | --- |
| `carla` | `legajo-rrhh` | Consulta y modifica |
| `diego` | `legajo-lectura` | Solo consulta |

Para ver una edición simultánea, abrí la misma ficha en dos pestañas, cambiá el puesto en las dos y guardá.

## Tecnologías

- **Backend:** Node.js, Express 5, Sequelize, SQLite, Zod.
- **Frontend:** React 19, React Router, Vite y CSS sin framework.
- **Pruebas:** Jest y Supertest en la API, Vitest y Testing Library en la interfaz.

## Arquitectura

```text
backend/src
├── rutas/         HTTP: qué se pide y qué se responde
├── middlewares/   sesión, permisos, validación, versión y errores
├── servicios/     reglas: empleados (escritura), padrón (lectura), sesiones
├── base/          conexión, modelos y migraciones
└── demo/          historia ficticia, cargada con los mismos servicios

frontend/src
├── paginas/       ingreso, padrón, ficha y actividad
├── componentes/   línea de tiempo, tabla, diálogos
└── utiles/        funciones puras: fechas, fusión de ediciones, evolución
```

Algunas decisiones:

- **Guardar una foto completa por cambio, y no solo la diferencia.** Ocupa más espacio, pero leer cualquier fecha cuesta una consulta y no hay que reaplicar cambios uno por uno.
- **Mantener también una tabla con el estado actual.** Es lo que más se consulta, y permite que la base garantice legajos, documentos y correos únicos. Ambas se escriben en la misma transacción, y una prueba comprueba que reconstruir el presente desde el historial da el mismo resultado.
- **El reloj se inyecta.** Las pruebas viajan en el tiempo sin esperas, y la demostración registra movimientos pasados con las mismas reglas que la API.
- **La línea de tiempo es un `<input type="range">` nativo** debajo del gráfico. Funciona con mouse, dedo, teclado y lector de pantalla.
- **Los días terminan a la medianoche de Argentina,** no a la de UTC.

### Seguridad

- Contraseñas con `scrypt` y sal propia. De cada sesión se guarda solo el hash.
- Cookie `HttpOnly` y `SameSite=Strict`, sin CORS: la interfaz y la API comparten origen.
- Límite de intentos de ingreso y la misma respuesta para usuario o contraseña incorrectos.
- Validación de cada entrada con Zod y consultas SQL con parámetros.
- El CSV neutraliza las celdas que Excel ejecutaría como fórmulas.

## API

Todas las rutas empiezan con `/api` y, salvo las de ingreso y `/salud`, exigen una sesión. Los errores usan `application/problem+json`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/sesion` | Ingresar |
| `GET` | `/sesion` | Cuenta actual, o `null` |
| `DELETE` | `/sesion` | Salir |
| `GET` | `/empleados` | Padrón. Acepta `fecha`, `buscar`, `area`, `estado`, `orden`, `sentido`, `pagina` y `porPagina` |
| `GET` | `/empleados/exportacion` | El mismo padrón, en CSV |
| `POST` | `/empleados` | Registrar un alta |
| `GET` | `/empleados/:id` | Ficha, con su versión en `ETag` |
| `PATCH` | `/empleados/:id` | Editar correo, domicilio, área o puesto. Exige `If-Match` |
| `POST` | `/empleados/:id/baja` | Dar de baja. Exige `If-Match` |
| `POST` | `/empleados/:id/reingreso` | Registrar un reingreso. Exige `If-Match` |
| `GET` | `/empleados/:id/movimientos` | Historial de una persona |
| `GET` | `/movimientos` | Actividad de todo el padrón, paginada por cursor |
| `GET` | `/areas` | Personas activas por área. Acepta `fecha` |
| `GET` | `/evolucion` | Personas activas a lo largo del tiempo |
| `GET` | `/salud` | Estado del servicio |

## Pruebas

```bash
npm test
npm run lint
```

Son 55 pruebas: 44 de la API y 11 de la interfaz. Las de la API usan un archivo SQLite temporal en lugar de una base en memoria, para que las transacciones compitan como en producción. Una de ellas envía ocho ediciones simultáneas y verifica que se guarde exactamente una.

## Producción

```bash
npm run build
NODE_ENV=production npm start
```

Express sirve la API y la interfaz compilada en el mismo puerto. [`render.yaml`](render.yaml) deja lista la publicación de la demostración en Render, y [`backend/.env.example`](backend/.env.example) describe la configuración.

Fuera del modo demostración no hay cuentas creadas. La primera se agrega así:

```bash
CLAVE='una-clave-larga' npm run cuenta -w backend -- --usuario ana --nombre "Ana Ruiz" --rol rrhh
```

## Autor

**Lucca Vilas**, desarrollador web full stack · [GitHub](https://github.com/LuccaVilas)

# Invitaciones de boda

Invitación digital personalizada por invitado: sobre animado, animaciones al hacer scroll, cuenta regresiva, confirmación de asistencia con pase QR y álbum compartido donde cada invitado sube hasta 10 fotos.

**Stack (todo con plan gratuito que permite uso comercial):** Next.js 16 · Tailwind CSS 4 · Motion (animaciones) · Supabase (base de datos y fotos) · hosting previsto en Cloudflare Workers.

## Probar en local (modo demo, sin base de datos)

```powershell
npm install
npm run dev
```

- Invitación: http://localhost:3000/demo/familia-perez (otros: `/demo/maria-lopez`, `/demo/jose-y-sofia`)
- Panel del organizador: http://localhost:3000/panel (en modo demo no pide contraseña)

En modo demo los datos viven en la memoria del servidor: puedes crear bodas, importar invitados y ver en el panel las confirmaciones que hagas desde la invitación, pero todo se pierde al reiniciar `npm run dev`. Las fotos se optimizan de verdad, pero solo se ven en tu navegador.

## Conectar Supabase

1. Crea un proyecto gratuito en https://supabase.com.
2. En **SQL Editor** pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql). Crea las tablas, el bucket `fotos` y una boda de ejemplo.
3. Copia `.env.example` como `.env.local` y llena las 3 claves (**Project Settings → API**).
4. Crea la cuenta del organizador en **Authentication → Users → Add user** (correo y contraseña). No hay registro público: tú das las cuentas.
5. Para que esa cuenta vea la boda de ejemplo, asígnasela en el SQL Editor:
   `update events set owner_id = (select id from auth.users where email = 'TU_CORREO') where slug = 'ana-y-carlos';`
6. Reinicia `npm run dev`, entra a http://localhost:3000/panel y abre la invitación desde ahí.

## Panel del organizador

| Ruta | Qué hace |
|---|---|
| `/panel` | Tus bodas, con invitaciones, confirmados y pendientes |
| `/panel/nueva` | Crear boda: novios, enlace, fecha y zona horaria, programa, lugares, vestimenta, regalos, mensaje de WhatsApp, fotos y música |
| `/panel/<boda>` | Tablero: estadísticas y lista de invitados con filtros, búsqueda, agregar, importar desde Excel/CSV, exportar CSV, copiar enlace y enviar por WhatsApp |
| `/panel/<boda>/editar` | Editar todo el contenido de la boda |

Cada boda pertenece a una cuenta (`events.owner_id`); el servidor verifica la sesión y la propiedad en cada página y acción.

## Cómo está armado

| Ruta / archivo | Qué hace |
|---|---|
| `/[evento]/[token]` | Invitación de un invitado (ej. `/ana-y-carlos/familia-perez`) |
| `src/components/invitation/` | Secciones de la invitación y sus animaciones |
| `src/lib/actions.ts` | Acciones del servidor: confirmar asistencia y subir, registrar o borrar fotos |
| `src/lib/data.ts` | Lectura de evento, invitado, confirmación y fotos |
| `supabase/schema.sql` | Esquema multi-evento: `events`, `guests`, `rsvps`, `photos` |

**Seguridad:** los invitados nunca hablan directo con la base de datos. Cada acción pasa por el servidor, que valida que el token pertenezca a la boda. Las fotos se suben con URLs firmadas de un solo uso, y el límite por invitado se revisa dos veces.

**Fotos y plan gratuito:** cada foto se convierte a WebP de máximo 1600 px y ~400 KB en el celular antes de subirse. 200 invitados × 10 fotos ≈ 0.8 GB, dentro de 1 GB de Supabase Free. Para bodas más grandes, baja `max_photos_per_guest` en la tabla `events`.

## Próximas fases

- Vista previa al compartir con el nombre del invitado (imagen Open Graph)
- Despliegue en Cloudflare y tarea programada para que Supabase no pause el proyecto
- Check-in con escáner de QR el día del evento

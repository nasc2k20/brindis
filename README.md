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
4. **Desactiva el registro público:** Authentication → Sign In / Providers → apaga **"Allow new users to sign up"**. La clave pública viaja en la página, así que sin este paso cualquiera podría crearse una cuenta llamando a la API de Supabase.
5. Crea tu cuenta en **Authentication → Users → Add user** (correo y contraseña, marca "Auto Confirm User").
6. Hazte administrador en el SQL Editor (cambia el correo):
   ```sql
   insert into public.profiles (user_id, role, name)
   select id, 'admin', 'Administrador' from auth.users where email = 'TU_CORREO'
   on conflict (user_id) do update set role = 'admin';
   ```
7. Reinicia `npm run dev` y entra a http://localhost:3000/panel. Las cuentas de tus clientes las creas desde **Clientes** en el panel.

## Roles

|                                                                  | Administrador (tú)       | Cliente (los novios)    |
| ---------------------------------------------------------------- | ------------------------ | ----------------------- |
| Ver bodas                                                        | Todas                    | Solo las que le asignes |
| Crear bodas                                                      | Sí                       | No                      |
| Editar el contenido (novios, fecha, lugares, programa, regalos…) | Sí                       | No                      |
| Cambiar enlace, cliente asignado y fotos por invitado            | Sí                       | No                      |
| Asignar una boda a un cliente                                    | Sí                       | No                      |
| Crear cuentas de clientes y generar contraseñas nuevas           | Sí, en `/panel/clientes` | No                      |
| Agregar, importar, editar y eliminar invitados                   | Sí                       | Sí, en sus bodas        |
| Enviar por WhatsApp, copiar enlaces y exportar CSV               | Sí                       | Sí, en sus bodas        |

Una cuenta sin fila en `profiles` puede iniciar sesión, pero ve un aviso de "sin acceso". En modo demo, el selector **Admin / Cliente** del encabezado permite probar ambas vistas.

## Panel del organizador

| Ruta                   | Qué hace                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/panel`               | Bodas (admin: todas, con su cliente; cliente: las suyas)                                                                                                |
| `/panel/nueva`         | Crear boda (admin): cliente asignado, novios, enlace, fecha y zona horaria, programa, lugares, vestimenta, regalos, mensaje de WhatsApp, fotos y música |
| `/panel/<boda>`        | Tablero: estadísticas y lista de invitados con filtros, búsqueda, agregar, importar desde Excel/CSV, exportar CSV, copiar enlace y enviar por WhatsApp  |
| `/panel/<boda>/editar` | Editar todo el contenido de la boda (admin)                                                                                                             |
| `/panel/clientes`      | Crear cuentas de clientes, generar contraseñas nuevas y eliminar cuentas (admin)                                                                        |

El servidor verifica la sesión y el rol en cada página y en cada acción, no solo en la interfaz.

## Cómo está armado

| Ruta / archivo               | Qué hace                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `/[evento]/[token]`          | Invitación de un invitado (ej. `/ana-y-carlos/familia-perez`)                 |
| `src/components/invitation/` | Secciones de la invitación y sus animaciones                                  |
| `src/lib/actions.ts`         | Acciones del servidor: confirmar asistencia y subir, registrar o borrar fotos |
| `src/lib/data.ts`            | Lectura de evento, invitado, confirmación y fotos                             |
| `supabase/schema.sql`        | Esquema multi-evento: `events`, `guests`, `rsvps`, `photos`                   |

**Seguridad:** los invitados nunca hablan directo con la base de datos. Cada acción pasa por el servidor, que valida que el token pertenezca a la boda. Las fotos se suben con URLs firmadas de un solo uso, y el límite por invitado se revisa dos veces.

**Fotos y plan gratuito:** cada foto se convierte a WebP de máximo 1600 px y ~400 KB en el celular antes de subirse. 200 invitados × 10 fotos ≈ 0.8 GB, dentro de 1 GB de Supabase Free. Para bodas más grandes, baja `max_photos_per_guest` en la tabla `events`.

## Vista previa en WhatsApp

Cada enlace muestra al compartirse una tarjeta con imagen personalizada (nombre del invitado, novios y fecha, en el estilo Jardín), además de título y descripción propios.

- Imagen: [`src/app/[evento]/[token]/opengraph-image.tsx`](src/app/[evento]/[token]/opengraph-image.tsx), 1200×630 PNG (~80 KB). Fuentes en `assets/fonts/` (licencia OFL).
- Título y descripción: `generateMetadata` en la página de la invitación. Next.js entrega los metadatos completos a WhatsApp, Facebook, Telegram y otros bots.
- En el panel, el botón **Vista previa** simula el mensaje de WhatsApp para cualquier invitado.
- **Configura `NEXT_PUBLIC_SITE_URL`** con tu dominio público: WhatsApp necesita la URL absoluta de la imagen. En `localhost` la vista previa no aparece en WhatsApp real.
- WhatsApp guarda la vista previa en caché la primera vez que alguien comparte un enlace; si cambias la boda después, los enlaces ya compartidos pueden seguir mostrando la imagen anterior.

## Próximas fases

- Despliegue en Cloudflare y tarea programada para que Supabase no pause el proyecto (verificar ahí la lectura de `assets/fonts` de la imagen de vista previa)
- Check-in con escáner de QR el día del evento

## Licencia

Copyright (c) 2026 Nahum Sánchez. Publicado bajo una [licencia de uso no comercial](LICENSE), traducción al español de la PolyForm Noncommercial License 1.0.0.

- **Permitido:** ver, estudiar, modificar y usar el código para fines personales, educativos o sin fines de lucro.
- **Obligatorio:** mantener el crédito al autor (la línea `Required Notice` del archivo [LICENSE](LICENSE)) en cualquier copia o proyecto derivado.
- **No permitido:** venderlo, ofrecerlo como servicio de pago o usarlo con fines comerciales sin permiso del autor.

Para uso comercial, contacta al autor.

Este resumen es solo orientativo; lo que vale legalmente es el texto completo del archivo [LICENSE](LICENSE).

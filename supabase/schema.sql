-- =====================================================================
-- Invitaciones de boda — esquema multi-evento para Supabase (plan gratuito)
-- Ejecutar completo en: Supabase → SQL Editor → New query → Run
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Perfiles: rol de cada cuenta del panel
--   admin   → crea y edita bodas, ve todas, gestiona clientes
--   cliente → solo ve las bodas asignadas y gestiona sus invitados
-- Una cuenta sin perfil no tiene acceso al panel.
-- ---------------------------------------------------------------------
do $$ begin
  create type public.panel_role as enum ('admin', 'cliente');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        public.panel_role not null default 'cliente',
  name        text not null default '',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Eventos (una fila por boda / cliente)
-- ---------------------------------------------------------------------
create table if not exists public.events (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  partner1              text not null,
  partner2              text not null,
  starts_at             timestamptz not null,
  rsvp_deadline         date,
  theme                 text not null default 'jardin',
  -- Programa, lugares, vestimenta, regalos… (ver src/lib/types.ts → EventContent)
  content               jsonb not null default '{}'::jsonb,
  music_url             text,
  max_photos_per_guest  int  not null default 10 check (max_photos_per_guest between 0 and 50),
  owner_id              uuid references auth.users (id) on delete set null,  -- admin que la creó
  client_id             uuid references auth.users (id) on delete set null,  -- cliente asignado
  created_at            timestamptz not null default now()
);
-- Para proyectos creados con la versión anterior del esquema
alter table public.events add column if not exists client_id uuid references auth.users (id) on delete set null;
create index if not exists events_client_idx on public.events (client_id);

-- ---------------------------------------------------------------------
-- Invitados (cada uno tiene un link único: /<slug>/<token>)
-- ---------------------------------------------------------------------
do $$ begin
  create type public.guest_status as enum ('pendiente', 'abierta', 'confirmada', 'declinada');
exception when duplicate_object then null; end $$;

create table if not exists public.guests (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null references public.events (id) on delete cascade,
  token         text not null unique check (char_length(token) between 6 and 64),
  display_name  text not null,
  passes        int  not null default 1 check (passes between 1 and 20),
  phone         text,
  status        public.guest_status not null default 'pendiente',
  opened_at     timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists guests_event_idx on public.guests (event_id);

-- ---------------------------------------------------------------------
-- Confirmaciones de asistencia (una por invitado, se puede cambiar)
-- ---------------------------------------------------------------------
create table if not exists public.rsvps (
  guest_id    uuid primary key references public.guests (id) on delete cascade,
  attending   boolean not null,
  attendees   int not null default 0 check (attendees between 0 and 20),
  message     text check (char_length(message) <= 1000),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Fotos que suben los invitados (máx. max_photos_per_guest por invitado)
-- ---------------------------------------------------------------------
create table if not exists public.photos (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events (id) on delete cascade,
  guest_id    uuid not null references public.guests (id) on delete cascade,
  path        text not null unique,
  width       int,
  height      int,
  created_at  timestamptz not null default now()
);
create index if not exists photos_event_idx on public.photos (event_id, created_at desc);
create index if not exists photos_guest_idx on public.photos (guest_id);

-- ---------------------------------------------------------------------
-- Seguridad: RLS activado SIN políticas públicas.
-- Los invitados nunca hablan directo con la base: todo pasa por el
-- servidor de Next.js (service role), que valida el token del invitado.
-- El panel del organizador (siguiente fase) agregará políticas por owner_id.
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps  enable row level security;
alter table public.photos enable row level security;

-- ---------------------------------------------------------------------
-- Almacenamiento de fotos: bucket público de solo lectura.
-- Las rutas llevan IDs aleatorios; la subida solo es posible con una
-- URL firmada que emite el servidor tras validar el token.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- =====================================================================
-- Tu cuenta de administrador. Primero créala en Authentication → Users,
-- luego cambia el correo y ejecuta esto (una sola vez):
--
--   insert into public.profiles (user_id, role, name)
--   select id, 'admin', 'Administrador' from auth.users where email = 'TU_CORREO'
--   on conflict (user_id) do update set role = 'admin';
--
-- Las cuentas de clientes se crean desde el panel: /panel/clientes
-- =====================================================================

-- =====================================================================
-- Datos de ejemplo (opcional): una boda y un invitado para probar.
-- Link resultante: /ana-y-carlos/familia-perez
-- =====================================================================
insert into public.events (slug, partner1, partner2, starts_at, rsvp_deadline, content)
values (
  'ana-y-carlos', 'Ana', 'Carlos', '2027-05-15 16:00:00-06', '2027-04-15',
  '{
    "quote": "Dos almas, un solo jardín donde crecer juntos.",
    "program": [
      {"time": "4:00 p. m.", "title": "Ceremonia religiosa", "icon": "rings"},
      {"time": "6:00 p. m.", "title": "Recepción y cóctel", "icon": "cheers"},
      {"time": "7:30 p. m.", "title": "Cena", "icon": "dinner"},
      {"time": "9:00 p. m.", "title": "¡A bailar!", "icon": "music"}
    ],
    "places": [
      {"kind": "Ceremonia", "name": "[Nombre de la iglesia]", "address": "[Dirección]", "mapsUrl": "https://maps.google.com", "wazeUrl": "https://waze.com"},
      {"kind": "Recepción", "name": "[Nombre del salón o jardín]", "address": "[Dirección]", "mapsUrl": "https://maps.google.com", "wazeUrl": "https://waze.com"}
    ],
    "dressCode": {"title": "Formal", "note": "Sugerimos tonos tierra, verdes y neutros. El blanco es solo para la novia.", "palette": ["#5E7351", "#9CAF88", "#C9A96E", "#B98B73", "#E8DCC8"]},
    "gifts": {"note": "Tu presencia es nuestro mejor regalo. Si deseas tener un detalle con nosotros:", "links": [{"label": "Mesa de regalos", "url": ""}, {"label": "Lluvia de sobres", "detail": "Habrá un buzón en la recepción"}]}
  }'::jsonb
)
on conflict (slug) do nothing;

insert into public.guests (event_id, token, display_name, passes)
select id, 'familia-perez', 'Familia Pérez', 4 from public.events where slug = 'ana-y-carlos'
on conflict (token) do nothing;

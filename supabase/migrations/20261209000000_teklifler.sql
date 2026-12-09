create table if not exists public.opacity_teklifleri (
    id uuid primary key,
    olusturulma_zamani timestamptz not null default now(),
    ad text,
    marka text not null,
    e_posta text not null,
    hizmet text not null,
    butce text,
    hedef_tarih date,
    mesaj text not null
);

alter table public.opacity_teklifleri enable row level security;
revoke all on public.opacity_teklifleri from public, anon, authenticated;
grant select, insert on public.opacity_teklifleri to service_role;

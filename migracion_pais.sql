-- La Visual MK · Prospectos — soporte de país (Brasil / Argentina)
-- Ejecutar UNA vez en el SQL Editor de Supabase (proyecto redaqqxoeciycqgjhpbv). Es seguro repetirlo.
-- Todo lo que ya existe queda como Brasil ('BR'); no se pierde ni se cambia ningún dato.
create extension if not exists btree_gist;

-- 1) Prospectos: país de cada negocio.
alter table lv_prospectos add column if not exists pais text not null default 'BR';
alter table lv_prospectos drop constraint if exists lv_prospectos_pais_chk;
alter table lv_prospectos add constraint lv_prospectos_pais_chk check (pais in ('BR','AR'));
create index if not exists lv_prospectos_pais_idx on lv_prospectos (pais);

-- 2) Búsquedas: país y domicilio de origen desde donde se midió el anillo.
--    Las búsquedas anteriores (0–25 km) se midieron desde el centro de Imbituba y quedan así registradas.
alter table lv_busquedas add column if not exists pais text not null default 'BR';
alter table lv_busquedas add column if not exists origen text not null default 'Imbituba, SC';
alter table lv_busquedas drop constraint if exists lv_busquedas_pais_chk;
alter table lv_busquedas add constraint lv_busquedas_pais_chk check (pais in ('BR','AR'));

-- 3) El anillo ya buscado solo bloquea repetir en el MISMO país y rubro
--    (así Argentina puede tener su propio 0 a 5 km aunque Brasil ya lo tenga).
alter table lv_busquedas drop constraint if exists lv_busquedas_sin_solape;
alter table lv_busquedas add constraint lv_busquedas_sin_solape
  exclude using gist (pais with =, rubro with =, numrange(km_desde, km_hasta, '[)') with &&);

-- 4) Domicilio de origen completo para las búsquedas nuevas de Brasil (no toca las filas existentes).
alter table lv_busquedas alter column origen set default 'Rua Manoel Domingo Maciel 250, Arroio, Imbituba, Santa Catarina, Brasil';

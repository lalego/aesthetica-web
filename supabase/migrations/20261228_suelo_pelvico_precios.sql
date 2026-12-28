-- Suelo Pélvico Saludable (b7): descripción ampliada y precios (sesión, primera sesión promocional y bonos).
-- Idempotente. Debe ejecutarse después de 20261227_suelo_pelvico.sql.
update treatments set description = 'Sillón con tecnología electromagnética HIFEM para tonificar el suelo pélvico. Bienestar íntimo femenino y masculino, para mujeres y hombres. Sesión de unos 30 minutos.' where id = 'b7';

insert into treatment_variants (treatment_id, name, duration_min, price_eur) values
  ('b7', 'Sesión individual', 30, 45),
  ('b7', 'Primera sesión promocional', 30, 35),
  ('b7', 'Bono 5 sesiones', 30, 199),
  ('b7', 'Bono 10 sesiones', 30, 359)
on conflict (treatment_id, name) do update set duration_min = excluded.duration_min, price_eur = excluded.price_eur, is_active = true;

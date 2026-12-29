-- Eliminación de tatuajes (nd1): precios por tamaño 60 / 90 / 120 € (antes 40 / 60 / 90 €).
-- Idempotente. Debe ejecutarse después de 20261230_laser_nd_yag_zonas.sql.
update treatments set price_eur = 60 where id = 'nd1';

insert into treatment_variants (treatment_id, name, duration_min, price_eur) values
  ('nd1', 'Tatuaje pequeño', 30, 60),
  ('nd1', 'Tatuaje mediano', 40, 90),
  ('nd1', 'Tatuaje grande', 60, 120)
on conflict (treatment_id, name) do update set duration_min = excluded.duration_min, price_eur = excluded.price_eur, is_active = true;

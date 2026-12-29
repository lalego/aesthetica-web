-- Láser ND:YAG: pecas y manchas de nacimiento pueden estar en la cara o en el cuerpo.
-- Los de 20261229 pasan a "en el cuerpo" (corporal) y se crean sus versiones "en la cara" (facial), con los mismos precios.
-- También baja los precios de todos los servicios del ND:YAG (tatuajes 40/60/90, pecas 60, manchas de nacimiento 80, nevus de Ota 90, uñas 80).
-- Idempotente. Debe ejecutarse después de 20261229_laser_nd_yag.sql.
update treatments set name = 'Pecas en el cuerpo', description = 'Láser ND:YAG para aclarar las pecas y unificar el tono de la piel. Sesión de unos 40 minutos.' where id = 'nd3';
update treatments set name = 'Manchas de nacimiento en el cuerpo', description = 'Láser ND:YAG para aclarar manchas de nacimiento pigmentadas, tras una valoración previa de la zona. Sesión de unos 40 minutos.' where id = 'nd4';

insert into treatments (id, name, category, description, duration_min, price_eur, is_active, image_url) values
  ('nd6', 'Pecas en la cara', 'facial', 'Láser ND:YAG para aclarar las pecas de la cara y unificar el tono de la piel. Sesión de unos 40 minutos.', 40, 60, true, null),
  ('nd7', 'Manchas de nacimiento en la cara', 'facial', 'Láser ND:YAG para aclarar manchas de nacimiento pigmentadas de la cara, tras una valoración previa de la zona. Sesión de unos 40 minutos.', 40, 80, true, null)
on conflict (id) do nothing;

insert into treatment_variants (treatment_id, name, duration_min, price_eur) values
  ('nd6', '1 sesión', 40, 60),
  ('nd6', 'Bono 3 sesiones', 40, 150),
  ('nd7', '1 sesión', 40, 80),
  ('nd7', 'Bono 3 sesiones', 40, 210)
on conflict (treatment_id, name) do update set duration_min = excluded.duration_min, price_eur = excluded.price_eur, is_active = true;

-- Precios nuevos de los servicios que ya estaban en producción (nd1 a nd5).
update treatments set price_eur = 40 where id = 'nd1';
update treatments set price_eur = 90 where id = 'nd2';
update treatments set price_eur = 60 where id = 'nd3';
update treatments set price_eur = 80 where id = 'nd4';
update treatments set price_eur = 80 where id = 'nd5';

insert into treatment_variants (treatment_id, name, duration_min, price_eur) values
  ('nd1', 'Tatuaje pequeño', 30, 40),
  ('nd1', 'Tatuaje mediano', 40, 60),
  ('nd1', 'Tatuaje grande', 60, 90),
  ('nd2', '1 sesión', 40, 90),
  ('nd2', 'Bono 3 sesiones', 40, 240),
  ('nd3', '1 sesión', 40, 60),
  ('nd3', 'Bono 3 sesiones', 40, 150),
  ('nd4', '1 sesión', 40, 80),
  ('nd4', 'Bono 3 sesiones', 40, 210),
  ('nd5', '1 sesión', 40, 80),
  ('nd5', 'Bono 3 sesiones', 40, 200),
  ('nd5', 'Bono 6 sesiones', 40, 380)
on conflict (treatment_id, name) do update set duration_min = excluded.duration_min, price_eur = excluded.price_eur, is_active = true;

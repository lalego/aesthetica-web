-- Láser ND:YAG: servicios nuevos (tatuajes, manchas azuladas, pecas, manchas de nacimiento, uñas). Categoría corporal, 40 min.
-- Tatuajes por tamaño; el resto al mismo precio que el Hollywood Peeling (120 € / bono 3 = 300 €).
-- Idempotente. Los textos y los precios se pueden editar desde el panel.
insert into treatments (id, name, category, description, duration_min, price_eur, is_active, image_url) values
  ('nd1', 'Eliminación de tatuajes', 'corporal', 'Láser ND:YAG para aclarar tatuajes oscuros, negros y azules. Los colores más claros suelen combinarse con otras longitudes de onda. Precio según el tamaño; valoración previa. Sesión de entre 30 y 60 minutos según el tamaño.', 30, 60, true, null),
  ('nd2', 'Manchas azuladas de la piel (nevus de Ota)', 'corporal', 'Láser ND:YAG, de penetración profunda, para aclarar manchas azuladas o grisáceas de la piel. Valoración previa. Sesión de unos 40 minutos.', 40, 120, true, null),
  ('nd3', 'Pecas', 'corporal', 'Láser ND:YAG para aclarar las pecas y unificar el tono de la piel. Sesión de unos 40 minutos.', 40, 120, true, null),
  ('nd4', 'Manchas de nacimiento', 'corporal', 'Láser ND:YAG para aclarar manchas de nacimiento pigmentadas, tras una valoración previa de la zona. Sesión de unos 40 minutos.', 40, 120, true, null),
  ('nd5', 'Uñas con hongos (onicomicosis)', 'corporal', 'Láser ND:YAG dirigido a la uña afectada, sin dañar la piel de alrededor, para mejorar su aspecto. Valoración previa. Sesión de unos 40 minutos.', 40, 90, true, null)
on conflict (id) do nothing;

insert into treatment_variants (treatment_id, name, duration_min, price_eur) values
  ('nd1', 'Tatuaje pequeño', 30, 60),
  ('nd1', 'Tatuaje mediano', 40, 90),
  ('nd1', 'Tatuaje grande', 60, 120),
  ('nd2', '1 sesión', 40, 120),
  ('nd2', 'Bono 3 sesiones', 40, 300),
  ('nd3', '1 sesión', 40, 120),
  ('nd3', 'Bono 3 sesiones', 40, 300),
  ('nd4', '1 sesión', 40, 120),
  ('nd4', 'Bono 3 sesiones', 40, 300),
  ('nd5', '1 sesión', 40, 90),
  ('nd5', 'Bono 3 sesiones', 40, 225),
  ('nd5', 'Bono 6 sesiones', 40, 420)
on conflict (treatment_id, name) do update set duration_min = excluded.duration_min, price_eur = excluded.price_eur, is_active = true;

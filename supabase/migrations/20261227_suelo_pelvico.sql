-- Servicio nuevo: Suelo Pélvico Saludable (bienestar, 30 min, 45 €).
-- Tiene id fijo 'b7' porque la landing /salud-mujer-hombre lo busca por id.
-- Idempotente: si ya existe, no lo toca (el precio y el texto se editan desde el panel).
insert into treatments (id, name, category, description, duration_min, price_eur, is_active, image_url) values
  ('b7', 'Suelo Pélvico Saludable', 'bienestar', 'Sillón con tecnología electromagnética HIFEM para tonificar y fortalecer la musculatura del suelo pélvico. Para mujeres y hombres.', 30, 45, true, null)
on conflict (id) do nothing;

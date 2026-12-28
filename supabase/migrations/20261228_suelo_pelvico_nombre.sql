-- Suelo pélvico (b7): el servicio pasa de llamarse "Suelo Pélvico Saludable" a "Fortalecimiento del Suelo Pélvico".
-- Idempotente.
update treatments set name = 'Fortalecimiento del Suelo Pélvico' where id = 'b7';

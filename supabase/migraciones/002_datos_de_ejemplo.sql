-- Datos de EJEMPLO para que el sitio no se vea vacío mientras se cargan los reales desde el panel.
-- Se pueden borrar desde el panel en cualquier momento.
insert into public.servicios (nombre, dia, hora, duracion_minutos) values
  ('Servicio dominical', 0, '09:00', 150),
  ('Escuela dominical', 0, '08:00', 60),
  ('Servicio de oración', 3, '19:00', 120),
  ('Reunión de jóvenes', 6, '17:00', 120);

insert into public.eventos (titulo, fecha, hora, lugar, descripcion) values
  ('Culto de Navidad', '2026-12-24', '19:00', 'Templo principal', 'Celebramos juntos el nacimiento de Jesús con alabanza y obra de teatro.'),
  ('Vigilia de fin de año', '2026-12-31', '21:00', 'Templo principal', 'Despedimos el año en oración y gratitud.'),
  ('Ayuno congregacional', '2027-01-10', '06:00', 'Templo principal', 'Iniciamos el año buscando el rostro de Dios.'),
  ('Campamento de jóvenes', '2027-01-23', '07:00', 'Por confirmar', 'Tres días de comunión, palabra y aventura.');

insert into public.predicas (titulo, predicador, serie, fecha, enlace) values
  ('La roca que no se mueve', 'Pastor José Sarmiento', 'Firmes en la fe', '2026-11-29', 'https://www.facebook.com/share/1E6vE7GaKm/'),
  ('Mujeres de oración', 'Pastora Sandra Martínez', 'Firmes en la fe', '2026-11-22', 'https://www.facebook.com/share/1E6vE7GaKm/'),
  ('Fe en medio de la tormenta', 'Pastor José Sarmiento', 'Firmes en la fe', '2026-11-15', 'https://www.facebook.com/share/1E6vE7GaKm/'),
  ('Una familia edificada', 'Pastora Sandra Martínez', 'Hogar sobre la roca', '2026-11-08', 'https://www.facebook.com/share/1E6vE7GaKm/');

insert into public.testimonios (nombre, ministerio, cita, aprobado) values
  ('Hermana María', 'Ministerio de damas', 'Los médicos no daban esperanza, pero la iglesia oró y hoy estoy sana. ¡Dios es fiel!', true),
  ('Hermano Carlos', 'Ministerio de caballeros', 'Llegué sin trabajo y sin fe. En esta casa encontré a Jesús y una familia que me levantó.', true),
  ('Andrea', 'Jóvenes', 'Dios restauró la relación con mis padres. Lo que parecía imposible, Él lo hizo.', true);

insert into public.cumpleanos (nombre, dia, mes, consentimiento) values
  ('Luz Marina', 5, 12, true), ('Jorge Andrés', 12, 12, true), ('Valentina', 18, 12, true),
  ('Rafael', 27, 12, true), ('Yesenia', 9, 1, true);

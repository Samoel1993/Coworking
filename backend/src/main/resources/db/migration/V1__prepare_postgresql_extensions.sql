-- Extensões utilizadas pela modelagem relacional nas próximas etapas.
-- btree_gist permitirá criar a constraint de exclusão para impedir
-- sobreposição de reservas de uma mesma unidade.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- The first tables were made when every table gave visitors all rights. Reading
-- and writing goes through row level security; emptying a table does not, and
-- neither triggers nor foreign keys are for a visitor to make. The API offers
-- none of the three, so nothing in the app changes.
-- Changes no rows. Going back: grant the same three rights again.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

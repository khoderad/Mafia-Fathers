-- Nexora City is an authenticated-player game; anonymous clients must not access public tables/sequences.
revoke all privileges on all tables in schema public from anon;
revoke all privileges on all sequences in schema public from anon;

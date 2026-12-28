-- Run once, after rolds.sql
alter table public.avatars add column hat_pos real[]
  check (hat_pos is null or (cardinality(hat_pos) = 3 and hat_pos[1]^2 + hat_pos[2]^2 + hat_pos[3]^2 <= 6.26));

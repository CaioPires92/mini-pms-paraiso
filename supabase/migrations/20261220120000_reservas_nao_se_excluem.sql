-- Reserva não se exclui: cancela (status 'Cancelada') e fica no histórico.
-- Pedido do dono em 20/12/2026: a equipe cancelava apagando a reserva, e a reserva sumia
-- das listas (só sobrava no pms_audit_log). Tira a permissão de DELETE de quem usa o app.
-- Para apagar algo de verdade (teste, duplicada), só pelo painel/SQL do Supabase.

drop policy if exists "members delete reservations" on public.pms_reservations;
revoke delete on public.pms_reservations from authenticated;

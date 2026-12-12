alter table public.bank_accounts
  alter column balance type numeric(15, 2) using balance::numeric(15, 2),
  alter column monthly_admin_fee type numeric(15, 2) using monthly_admin_fee::numeric(15, 2);

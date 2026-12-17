alter table public.wallet_transactions drop constraint if exists wallet_transactions_type_check;
alter table public.wallet_transactions add constraint wallet_transactions_type_check check (
  transaction_type = any (array[
    'opening_balance','property_purchase','property_sale','residential_rent','salary','career_salary',
    'business_income','passive_income','job_reward','job_task_reward','part_time_job_reward',
    'crime_reward','fine','police_fine','construction','upgrade','business_purchase','recruitment',
    'training','territory_operation','territory_reward','family_operation','family_battle_reward',
    'adjustment','refund','municipal_fee','taxi_expense','taxi_fare','legal_award','bank_loan_disbursement',
    'bank_debt_settlement','bank_loan_repayment','bank_debt_payment','car_dealer_stock_purchase','car_dealer_sale'
  ]::text[])
);
alter table public.wallet_transactions drop constraint if exists wallet_transactions_amount_sign_check;
alter table public.wallet_transactions add constraint wallet_transactions_amount_sign_check check (
  (transaction_type = any (array[
    'opening_balance','residential_rent','property_sale','salary','career_salary','business_income',
    'passive_income','job_reward','job_task_reward','part_time_job_reward','crime_reward','territory_reward',
    'family_battle_reward','refund','bank_loan_disbursement','car_dealer_sale'
  ]::text[]) and amount > 0)
  or
  (transaction_type = any (array[
    'property_purchase','business_purchase','fine','police_fine','construction','upgrade','recruitment',
    'training','territory_operation','family_operation','municipal_fee','taxi_expense','taxi_fare',
    'legal_award','bank_debt_settlement','bank_loan_repayment','bank_debt_payment','car_dealer_stock_purchase'
  ]::text[]) and amount < 0)
  or (transaction_type = 'adjustment' and amount <> 0)
);
alter table public.wallet_economy_requests drop constraint if exists wallet_economy_requests_operation_check;
alter table public.wallet_economy_requests add constraint wallet_economy_requests_operation_check check (
  operation = any (array[
    'property_purchase','property_sale','residential_rent','career_salary','passive_income','career_confirm',
    'complete_job_task','property_mutation','start_crime_operation','resolve_crime_operation','mutate_family_crew',
    'start_regular_job','resolve_regular_job','territory_action','family_battle_action','car_dealer_purchase',
    'car_dealer_sale','part_time_job_action'
  ]::text[])
);

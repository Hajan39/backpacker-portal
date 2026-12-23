-- Adzuna fills in 5000 or 6240 a year when an advert states an hourly rate it
-- could not read. Shown per hour that is about 2.40, which misleads people.
update public.jobs
set salary = 0, salary_amount = null, salary_currency = null, salary_frequency = null
where source is not null and salary_frequency = 'yearly' and salary_amount < 15000;

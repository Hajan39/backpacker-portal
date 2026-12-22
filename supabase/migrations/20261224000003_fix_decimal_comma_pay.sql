-- "$23,95" was read as 2395 an hour: the comma was taken for a thousands mark.
update public.jobs
set salary_amount = salary_amount / 100, salary = salary_amount / 100
where source is not null and salary_frequency = 'hourly'
  and salary_amount between 1000 and 9999
  and description ~ '\$\s*\d{2},\d{2}(\D|$)';

-- Any other hourly rate this high is a misread weekly or yearly figure.
update public.jobs
set salary = 0, salary_amount = null, salary_currency = null, salary_frequency = null
where source is not null and salary_frequency = 'hourly' and salary_amount > 200;

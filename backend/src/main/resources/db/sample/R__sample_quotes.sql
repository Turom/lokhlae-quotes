-- Made-up quotes for development. Only the `local` profile loads this folder.
insert into quotes (content, author, posted_at)
select content, author, posted_at::timestamptz
from (values
    ('Je ne suis pas en retard, c''est l''heure qui est en avance.', null, '2019-03-04 08:12+00'),
    ('On n''a jamais dit que le plan devait fonctionner.', 'Camille', '2019-11-21 19:45+00'),
    ('C''est pas moi, c''est la chaise.', 'Le voisin du dessus', '2020-02-14 12:30+00'),
    ('Être ou ne pas être à l''heure, telle est la question.', null, '2020-06-02 23:07+00'),
    ('J''ai mis le fromage dans le tiroir, comme convenu.', null, '2021-01-09 10:00+00'),
    ('Techniquement, une soupe est une boisson.', 'Camille', '2021-08-17 15:26+00'),
    ('Personne ne m''avait prévenu pour le canard.', null, '2022-04-01 09:41+00'),
    ('Attends, on était censés garder le ticket ?', 'Une dame dans le train', '2022-12-24 21:15+00'),
    ('Je l''ai rangé tellement bien que je ne le retrouverai jamais.', null, '2023-05-30 07:58+00'),
    ('Ce n''est pas un problème, c''est une ambiance.', null, '2024-02-29 13:37+00'),
    ('Il manque une chaussure, mais pas la mienne.', 'Sacha', '2025-07-14 18:20+00'),
    ('J''ai dit « peut-être », ce qui veut dire non avec le sourire.', null, '2026-10-03 11:11+00')
) as sample (content, author, posted_at)
where not exists (select from quotes);

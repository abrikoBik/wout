-- Migration 002: Seed muscle groups, exercises, food presets, and base recipes

INSERT INTO muscle_groups (id, label, label_en, view_side) VALUES
    ('chest', 'Грудь', 'CHEST', 'front'),
    ('shoulders', 'Плечи', 'SHOULDERS', 'front'),
    ('biceps', 'Бицепс', 'BICEPS', 'front'),
    ('triceps', 'Трицепс', 'TRICEPS', 'front'),
    ('core', 'Кор', 'CORE', 'front'),
    ('lats', 'Спина', 'LATS', 'back')
ON CONFLICT (id) DO NOTHING;

INSERT INTO exercises (id, muscle_group_id, name, default_sets, technique, is_custom) VALUES
    (
        'bench-press',
        'chest',
        'ЖИМ ЛЕЖА',
        '[{"reps":10,"weight":100},{"reps":10,"weight":100},{"reps":12,"weight":100},{"reps":12,"weight":100}]'::jsonb,
        '[{"title":"Зафиксируйте 5 точек опоры","description":"Голова, верхняя часть спины, ягодицы и обе ступни должны плотно прилегать к опоре на протяжении всего движения."},{"title":"Хват и снятие снаряда","description":"Возьмите гриф закрытым хватом чуть шире плеч и снимите штангу со стоек."},{"title":"Опускание и жим","description":"Плавно опустите штангу к нижней части груди, удерживая локти под углом 45–75°, затем выжмите вверх."}]'::jsonb,
        FALSE
    ),
    (
        'incline-press',
        'chest',
        'ЖИМ НА НАКЛОННОЙ СКАМЬЕ',
        '[{"reps":10,"weight":80},{"reps":10,"weight":80},{"reps":12,"weight":75},{"reps":12,"weight":75}]'::jsonb,
        '[{"title":"Настройка угла скамьи","description":"Установите спинку под углом 30–45 градусов."},{"title":"Опускание и жим","description":"Опустите гриф к верхней части груди и на выдохе выжмите вверх."}]'::jsonb,
        FALSE
    ),
    (
        'cable-fly',
        'chest',
        'СВЕДЕНИЯ В КРОССОВЕРЕ',
        '[{"reps":12,"weight":15},{"reps":12,"weight":15},{"reps":15,"weight":12}]'::jsonb,
        '[{"title":"Исходное положение","description":"Установите блоки на уровне плеч и сделайте небольшой шаг вперед."},{"title":"Движение сведения","description":"Сведите рукояти перед грудью по дуге, акцентируя пиковое сокращение."}]'::jsonb,
        FALSE
    ),
    (
        'dips',
        'chest',
        'ОТЖИМАНИЯ НА БРУСЬЯХ',
        '[{"reps":10,"weight":0},{"reps":10,"weight":0},{"reps":8,"weight":0}]'::jsonb,
        '[{"title":"Исходная позиция","description":"Займите упор на брусьях на прямых руках, слегка наклонив корпус вперед."},{"title":"Опускание и подъем","description":"Опуститесь до угла 90° в локтях и мощно отожмитесь вверх."}]'::jsonb,
        FALSE
    ),
    (
        'pec-deck',
        'chest',
        'БАТТЕРФЛЯЙ В ТРЕНАЖЕРЕ',
        '[{"reps":12,"weight":50},{"reps":12,"weight":50},{"reps":15,"weight":45}]'::jsonb,
        '[{"title":"Настройка сиденья","description":"Рукояти должны находиться на уровне середины груди."},{"title":"Сведение рук","description":"Сведите рукояти перед собой и задержитесь на 1 секунду."}]'::jsonb,
        FALSE
    ),
    (
        'push-ups',
        'chest',
        'ОТЖИМАНИЯ ОТ ПОЛА',
        '[{"reps":20,"weight":0},{"reps":20,"weight":0},{"reps":15,"weight":0}]'::jsonb,
        '[{"title":"Упор лежа","description":"Поставьте ладони чуть шире плеч, тело образует прямую линию."}]'::jsonb,
        FALSE
    ),
    (
        'overhead-press',
        'shoulders',
        'АРМЕЙСКИЙ ЖИМ',
        '[{"reps":8,"weight":60},{"reps":8,"weight":60},{"reps":10,"weight":55}]'::jsonb,
        '[{"title":"Жим над головой","description":"Выжмите штангу строго вверх, не прогибаясь в пояснице."}]'::jsonb,
        FALSE
    ),
    (
        'lateral-raise',
        'shoulders',
        'МАХИ ГАНТЕЛЯМИ В СТОРОНЫ',
        '[{"reps":12,"weight":12},{"reps":12,"weight":12},{"reps":15,"weight":10}]'::jsonb,
        '[{"title":"Подъем в стороны","description":"Поднимите гантели через стороны до параллели с полом."}]'::jsonb,
        FALSE
    ),
    (
        'barbell-curl',
        'biceps',
        'ПОДЪЕМ ШТАНГИ НА БИЦЕПС',
        '[{"reps":10,"weight":40},{"reps":10,"weight":40},{"reps":12,"weight":35}]'::jsonb,
        '[{"title":"Сгибание рук","description":"Согните руки в локтях, поднимая штангу к плечам, локти прижаты к бокам."}]'::jsonb,
        FALSE
    ),
    (
        'hammer-curl',
        'biceps',
        'СГИБАНИЯ «МОЛОТ»',
        '[{"reps":10,"weight":16},{"reps":10,"weight":16},{"reps":12,"weight":14}]'::jsonb,
        '[{"title":"Нейтральный хват","description":"Держите гантели ладонями друг к другу на протяжении всей амплитуды."}]'::jsonb,
        FALSE
    ),
    (
        'tricep-pushdown',
        'triceps',
        'РАЗГИБАНИЯ НА ТРИЦЕПС В БЛОКЕ',
        '[{"reps":12,"weight":30},{"reps":12,"weight":30},{"reps":15,"weight":25}]'::jsonb,
        '[{"title":"Разгибание","description":"Зафиксируйте локти по бокам и разогните руки вниз до полного выпрямления."}]'::jsonb,
        FALSE
    ),
    (
        'skull-crushers',
        'triceps',
        'ФРАНЦУЗСКИЙ ЖИМ',
        '[{"reps":10,"weight":30},{"reps":10,"weight":30},{"reps":12,"weight":25}]'::jsonb,
        '[{"title":"Сгибание в локтях","description":"Опустите EZ-гриф ко лбу, оставляя плечи неподвижными."}]'::jsonb,
        FALSE
    ),
    (
        'plank',
        'core',
        'ПЛАНКА',
        '[{"reps":60,"weight":0},{"reps":60,"weight":0},{"reps":45,"weight":0}]'::jsonb,
        '[{"title":"Удержание","description":"Встаньте в упор на предплечья, напрягите пресс и ягодицы."}]'::jsonb,
        FALSE
    ),
    (
        'russian-twist',
        'core',
        'РУССКИЙ ТВИСТ',
        '[{"reps":20,"weight":10},{"reps":20,"weight":10},{"reps":15,"weight":10}]'::jsonb,
        '[{"title":"Скручивания","description":"Отклоните корпус на 45° и поворачивайте его из стороны в сторону."}]'::jsonb,
        FALSE
    ),
    (
        'pull-ups',
        'lats',
        'ПОДТЯГИВАНИЯ',
        '[{"reps":8,"weight":0},{"reps":8,"weight":0},{"reps":6,"weight":0}]'::jsonb,
        '[{"title":"Тяга вверх","description":"За счет широчайших мышц подтяните себя вверх до уровня подбородка над перекладиной."}]'::jsonb,
        FALSE
    ),
    (
        'lat-pulldown',
        'lats',
        'ТЯГА ВЕРХНЕГО БЛОКА',
        '[{"reps":10,"weight":60},{"reps":10,"weight":60},{"reps":12,"weight":55}]'::jsonb,
        '[{"title":"Тяга к груди","description":"Потяните рукоять к верхней части груди, сводя лопатки."}]'::jsonb,
        FALSE
    ),
    (
        'barbell-row',
        'lats',
        'ТЯГА ШТАНГИ В НАКЛОНЕ',
        '[{"reps":8,"weight":80},{"reps":8,"weight":80},{"reps":10,"weight":70}]'::jsonb,
        '[{"title":"Тяга к поясу","description":"Наклонитесь с прямой спиной под углом 45° и тяните штангу к низу живота."}]'::jsonb,
        FALSE
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO food_presets (id, name, proteins_g, fats_g, carbs_g, calories, is_system) VALUES
    ('11111111-1111-1111-1111-111111111101', 'Гречневая каша', 2.0, 1.0, 7.0, 45, TRUE),
    ('11111111-1111-1111-1111-111111111102', 'Куриная грудка (отварная)', 31.0, 3.6, 0.0, 165, TRUE),
    ('11111111-1111-1111-1111-111111111103', 'Овсяная каша на воде', 3.5, 1.5, 15.0, 88, TRUE),
    ('11111111-1111-1111-1111-111111111104', 'Яйцо куриное вареное', 12.7, 11.5, 0.7, 157, TRUE),
    ('11111111-1111-1111-1111-111111111105', 'Творог 5%', 16.0, 5.0, 3.0, 121, TRUE),
    ('11111111-1111-1111-1111-111111111106', 'Рис басмати', 2.8, 0.4, 28.0, 130, TRUE),
    ('11111111-1111-1111-1111-111111111107', 'Банан', 1.5, 0.2, 21.8, 96, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO recipes (id, author_name, title, category, difficulty, prep_time, servings, image_url, description, calories, proteins_g, fats_g, carbs_g, base_rating, is_system) VALUES
    (
        'brownie-pudding',
        'CHEF_WOUT',
        'Брауни пуддинг',
        'Десерты',
        1,
        '70 мин',
        6,
        '/recipes/brownie-pudding.jpg',
        'Нежный шоколадный десерт на водяной бане: хрустящая карамелизированная корочка сверху и бархатная кремовая текстура горячего пуддинга внутри.',
        466, 5.7, 30.4, 42.4, 4.85, TRUE
    ),
    (
        'chicken-quinoa-avocado',
        'ALEX_FIT',
        'Курица с киноа и авокадо',
        'Боулы',
        1,
        '25 мин',
        2,
        '/recipes/chicken-quinoa.jpg',
        'Сбалансированный высокобелковый обед для восстановления мышц.',
        412, 38.5, 14.2, 31.0, 4.92, TRUE
    ),
    (
        'protein-oat-pancakes',
        'MARIA_NUTRI',
        'Протеиновые овсяные панкейки',
        'Завтраки',
        1,
        '15 мин',
        2,
        '/recipes/protein-pancakes.jpg',
        'Воздушные панкейки на основе овсяных хлопьев и сывороточного протеина без добавленного сахара.',
        345, 24.0, 8.5, 41.2, 4.78, TRUE
    ),
    (
        'teriyaki-salmon-asparagus',
        'DENIS_PRO',
        'Лосось терияки со спаржей',
        'Основные',
        2,
        '30 мин',
        2,
        '/recipes/salmon-teriyaki.jpg',
        'Нежное филе лосося в карамельной глазури терияки со спаржей и рисом жасмин.',
        520, 34.2, 21.6, 44.8, 4.95, TRUE
    ),
    (
        'greek-turkey-bowl',
        'OLGA_KCAL',
        'Греческий боул с индейкой',
        'Боулы',
        1,
        '20 мин',
        2,
        '/recipes/turkey-bowl.jpg',
        'Средиземноморский легкий боул с пряной запеченной индейкой, огурцами, оливками и сыром фета.',
        390, 35.0, 15.4, 26.5, 4.81, TRUE
    ),
    (
        'beef-broccoli-stirfry',
        'CHEF_WOUT',
        'Говядина стир-фрай с брокколи',
        'Основные',
        3,
        '35 мин',
        3,
        '/recipes/beef-stirfry.jpg',
        'Классическое азиатское блюдо на воке с мраморной говядиной и брокколи в имбирно-чесночном соусе.',
        485, 39.4, 18.2, 38.0, 4.89, TRUE
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO recipe_ingredients (id, recipe_id, sort_order, ingredient_text) VALUES
    ('22222222-2222-2222-2222-222222222201', 'chicken-quinoa-avocado', 1, '300 г филе куриной грудки'),
    ('22222222-2222-2222-2222-222222222202', 'chicken-quinoa-avocado', 2, '120 г сухого киноа'),
    ('22222222-2222-2222-2222-222222222203', 'chicken-quinoa-avocado', 3, '1 спелый авокадо'),
    ('22222222-2222-2222-2222-222222222204', 'chicken-quinoa-avocado', 4, '150 г томатов черри'),
    ('22222222-2222-2222-2222-222222222205', 'protein-oat-pancakes', 1, '80 г овсяных хлопьев мелкого помола'),
    ('22222222-2222-2222-2222-222222222206', 'protein-oat-pancakes', 2, '30 г ванильного сывороточного протеина'),
    ('22222222-2222-2222-2222-222222222207', 'protein-oat-pancakes', 3, '1 спелый банан'),
    ('22222222-2222-2222-2222-222222222208', 'protein-oat-pancakes', 4, '2 куриных яйца')
ON CONFLICT (id) DO NOTHING;

INSERT INTO recipe_steps (id, recipe_id, step_order, instruction) VALUES
    ('33333333-3333-3333-3333-333333333301', 'chicken-quinoa-avocado', 1, 'Промойте киноа и отварите в подсоленной воде 15 минут.'),
    ('33333333-3333-3333-3333-333333333302', 'chicken-quinoa-avocado', 2, 'Обжарьте куриную грудку на сковороде-гриль по 5–6 минут с каждой стороны.'),
    ('33333333-3333-3333-3333-333333333303', 'chicken-quinoa-avocado', 3, 'Соберите боул с зеленью, авокадо, черри и сбрызните лимонным соком.'),
    ('33333333-3333-3333-3333-333333333304', 'protein-oat-pancakes', 1, 'Взбейте все ингредиенты в блендере до однородного теста.'),
    ('33333333-3333-3333-3333-333333333305', 'protein-oat-pancakes', 2, 'Выпекайте на антипригарной сковороде по 1.5–2 минуты с каждой стороны.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO recipe_comments (id, recipe_id, author_name, username, rating, comment_text, is_seed) VALUES
    ('44444444-4444-4444-4444-444444444401', 'brownie-pudding', 'Мария К.', 'maria_nutri', 5, 'Готовила на выходных после дня ног — текстура внутри реально как горячий шоколадный мусс!', TRUE),
    ('44444444-4444-4444-4444-444444444402', 'chicken-quinoa-avocado', 'Ольга С.', 'olga_kcal', 5, 'Мой любимый обед на работу. Киноа отлично сочетается с лимонным соком и спелым авокадо.', TRUE),
    ('44444444-4444-4444-4444-444444444403', 'protein-oat-pancakes', 'Артем В.', 'artem_run', 5, 'За 15 минут отличный завтрак перед утренней пробежкой.', TRUE)
ON CONFLICT (id) DO NOTHING;

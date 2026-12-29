export type OntClass = { id: string; label: string; lane: number; std: string; attrs: string; note: string };
export type OntRel = { s: string; t: string; rel: string; card: string; std: string };
export type OntStandard = { id: string; what: string; scope: string; ours: string; url: string };

export const LANES = [
  'Верхний уровень',
  'Разведка и геология',
  'Горные работы (ОГР)',
  'БВР и взрывы',
  'Транспорт и рудопоток',
  'Дробление (ККД · КСМД)',
  'Измельчение и обогащение',
  'Качество и продукция',
  'Надёжность и ТОиР',
  'Планирование и диспетчеризация',
  'Данные, KPI и учёт',
  'Люди и документы',
];

type CRow = [string, string, string, string, string];
const C: CRow[] = [
  // 0 Верхний уровень
  ['entity', 'Сущность', 'BFO / IOF', 'id, тип', 'верхний класс модели'],
  ['enterprise', 'Предприятие', 'ISA-95', 'код, название', 'горно-обогатительный комбинат'],
  ['site', 'Площадка', 'ISA-95', 'код, тип', 'карьер + дробильно-обогатительный контур'],
  ['area', 'Участок / передел', 'ISA-95', 'код, передел', 'обособленный передел цепочки'],
  ['stage', 'Стадия цепочки', 'IOF', 'код, порядок', 'разведка → добыча → дробление → обогащение → продукция'],
  ['kpi_target', 'Целевой показатель', 'ISO 22400', 'значение, единица', 'плановое значение KPI'],
  // 1 Разведка и геология
  ['deposit', 'Месторождение', 'JORC', 'название, участок', 'железорудное месторождение'],
  ['ore_body', 'Рудное тело', 'JORC', 'код, тип руды', 'геологическое тело с балансовыми запасами'],
  ['strat_layer', 'Стратиграфия / слой', 'GeoSciML', 'слой, возраст', 'горизонт осадочной толщи'],
  ['lithology', 'Литология', 'GeoSciML', 'код породы', 'песчаник, глина, кварцит, скала'],
  ['geol_surface', 'Геологическая поверхность', 'GeoSciML', 'горизонт, отметка', 'кровля/подошва рудного тела'],
  ['fault', 'Разлом', 'GeoSciML', 'азимут, смещение', 'тектоническое нарушение'],
  ['block_model_geo', 'Блочная модель (гео)', 'JORC', 'сетка, версия', 'геологическая блочная модель (импортируется из Micromine)'],
  ['geo_block', 'Блок геомодели', 'JORC', 'x, y, z, Fe', 'ячейка блочной модели с содержанием'],
  ['grade_attr', 'Содержание Fe', 'JORC', 'Fe, %', 'атрибут качества геоблока (Fe общ / Fe маг)'],
  ['drill_hole', 'Скважина геологоразведки', 'ISO 3082', 'id, глубина', 'геологоразведочная скважина'],
  ['core', 'Керн', 'ISO 3082', 'интервал, выход', 'грунтовый материал из скважины'],
  ['sample', 'Проба', 'ISO 3082', 'id, масса, Fe', 'проба руды для анализа'],
  ['resource', 'Запасы / ресурсы', 'JORC / ГКЗ', 'тонны, категория', 'запасы месторождения'],
  ['reserve_class', 'Класс запасов', 'ГКЗ', 'A/B/C1/C2', 'классификация запасов'],
  ['exploration_program', 'Программа разведки', 'JORC', 'год, объём', 'план геологоразведочных работ'],
  // 2 Горные работы (ОГР)
  ['mine_pit', 'Карьер', 'JORC', 'контур, глубина', 'открытый карьер, борта и горизонты'],
  ['bench', 'Уступ / горизонт', 'JORC', 'отметка, высота', 'горизонт карьера (шаг 15 м)'],
  ['mining_block', 'Выемочный блок', 'внутр.', 'x, y, z0, z1, v, Fe', 'блок 10×10×15 м плана МВ_1308'],
  ['face', 'Забой', 'внутр.', 'координаты, тип', 'рабочая зона экскаватора'],
  ['excavator', 'Экскаватор ЭКГ', 'EN 13306', 'модель, ковш, часы', 'ЭКГ-8 / ЭКГ-10 — 7 машин в плане'],
  ['excavator_cycle', 'Цикл экскаватора', 'ISO 22400', 'время, м³/цикл', 'черпание и разгрузка ковша'],
  ['shovel_shift', 'Смена экскаватора', 'ISO 22400', 'часы, план/факт', 'смена ЭКГ на рабочем горизонте'],
  ['sequence', 'Секвенция отработки', 'внутр.', 'порядок, заходки', 'порядок отработки блоков по дням'],
  ['zakhodka', 'Заходка', 'внутр.', 'id, длина, блоки', 'группа блоков одного прохода экскаватора'],
  ['waste_dump', 'Отвал', 'JORC', 'вместимость, занято', 'отвал вскрыши и пустой породы'],
  ['ore_stock', 'Склад руды', 'JORC', 'вместимость, Fe', 'усреднительный склад руды'],
  ['haul_road', 'Технологическая дорога', 'внутр.', 'id, тип, длина', 'съезды и магистрали карьера'],
  ['survey_mine', 'Маркшейдерская съёмка', 'внутр.', 'дата, поверхность', 'месячная съёмка горизонта'],
  ['stripping', 'Вскрыша', 'JORC', 'объём, тыс. м³', 'объём пустой породы к выемке'],
  // 3 БВР
  ['bvr_block', 'Блок БВР', 'внутр.', 'id, объём ВВ', 'блок буровзрывных работ'],
  ['blast_hole', 'Взрывная скважина', 'внутр.', 'id, глубина, заряд', 'скважина на блоке БВР'],
  ['charge', 'Заряд ВВ', 'внутр.', 'масса, тип', 'заряд взрывчатого вещества в скважине'],
  ['blast_window', 'Окно взрыва', 'внутр.', 'дата, ~7 ч', 'технологическое окно остановки работ'],
  ['blast_event', 'Взрыв', 'внутр.', 'дата, объём', 'взрыв блока БВР'],
  ['bvr_volume', 'Объём БВР', 'внутр.', 'млн т', 'кварцит (руда) из взрывов'],
  ['drilling_rig', 'Буровой станок', 'EN 13306', 'модель, часы', 'буровой станок на уступе'],
  // 4 Транспорт и рудопоток
  ['dump_truck', 'Автосамосвал', 'EN 13306', 'модель, г/п', 'автосамосвал (АТЦ)'],
  ['truck_trip', 'Рейс', 'ISO 22400', 'время, маршрут', 'цикл самосвала: погрузка → разгрузка → возврат'],
  ['loading', 'Погрузка', 'внутр.', 'ковшей, тонн', 'погрузка руды экскаватором'],
  ['haulage', 'Перевозка', 'внутр.', 'расстояние, тонн', 'перемещение горной массы'],
  ['atc', 'АТЦ', 'внутр.', 'парк, смены', 'автотранспортный цех'],
  ['transfer_point', 'Перегрузочный пункт', 'внутр.', 'площадка, объём', 'перегрузка руды на ЖД / конвейер'],
  ['zhd', 'ЖД транспорт', 'внутр.', 'плечо, парк', 'перевозка руды вагонами'],
  ['rail_wagon', 'Вагон', 'внутр.', 'номер, г/п', 'вагон-думпкар'],
  ['ore_flow', 'Рудопоток', 'внутр.', 'млн т', 'поток руды между переделами'],
  ['crusher_feed', 'Питание ККД', 'внутр.', 'млн т', 'руда, поступающая на первую стадию дробления'],
  ['rubble', 'Щебень', 'внутр.', 'млн т', 'побочный продукт дробления'],
  // 5 Дробление
  ['kkd', 'ККД', 'EN 13306', 'тип, щель, т/ч', 'конусная дробилка крупного дробления'],
  ['feed_hopper', 'Приёмный бункер', 'внутр.', 'объём, загрузка', 'приёмный бункер ККД'],
  ['kkd_product', 'Выход ККД', 'ISO 22400', 'млн т', 'продукт ККД по весам ЦД (1ПС)'],
  ['ksmd', 'КСМД', 'EN 13306', 'тип, щель, т/ч', 'среднее и мелкое дробление'],
  ['screen', 'Грохот', 'EN 13306', 'щель, амплитуда', 'грохот в замкнутом цикле КСМД'],
  ['conveyor', 'Конвейер', 'EN 13306', 'длина, т/ч', 'транспорт руды между стадиями'],
  ['return_loop', 'Петля возврата', 'внутр.', 'млн т', 'возврат надрешётного в дробление'],
  ['circulating_load', 'Циркулирующая нагрузка', 'внутр.', '×, млн т', 'отношение возврата к питанию (≈1,19×)'],
  ['crushed_ore', 'Дроблёная руда', 'ISO 22400', 'млн т, Fe', 'продукт ЦД по весам (2ПС)'],
  ['crushing_cycle', 'Цикл дробления', 'внутр.', 'стадии', 'ККД → КСМД + грохот → ЦД'],
  // 6 Измельчение и обогащение
  ['mshtsu', 'МШЦУ', 'EN 13306', 'тип, т/ч', 'мельница шарового измельчения (МШЦУ)'],
  ['mill_feed', 'Питание мельниц', 'ISO 22400', 'млн т, т/ч', 'питание мельниц по 8 точкам М весов'],
  ['grinding', 'Измельчение', 'внутр.', 'крупность, т/ч', 'помол руды до раскрытия зёрен'],
  ['classifier', 'Классификация', 'внутр.', 'крупность, доля', 'гидроциклон / спиральный классификатор'],
  ['pulp', 'Пульпа', 'внутр.', 'плотность, т/ч', 'руда + вода в цикле измельчения'],
  ['slurry_density', 'Плотность пульпы', 'внутр.', '% твёрдого', 'режимный параметр измельчения'],
  ['enrichment', 'Обогащение', 'внутр.', 'извлечение, %', 'магнитная сепарация / обогатительные переделы'],
  ['concentrate', 'Концентрат', 'ISO 22400', 'млн т, Fe', 'товарный концентрат'],
  ['tailings', 'Хвосты', 'внутр.', 'млн т, Fe', 'отходы обогащения'],
  ['concentrate_grade', 'Качество концентрата', 'ISO 22400', 'Fe, %', 'содержание железа в концентрате'],
  ['mill_cycle', 'Цикл измельчения', 'внутр.', 'стадии', 'мельница → классификация → возврат'],
  // 7 Качество и продукция
  ['fe_total', 'Fe общ', 'ISO 3082', '%', 'общее содержание железа'],
  ['fe_mag', 'Fe маг', 'ISO 3082', '%', 'магнетитовое железо'],
  ['fe_corridor', 'Коридор Fe', 'внутр.', 'нижн./верхн., %', 'допустимый коридор качества шихты'],
  ['ore_grade', 'Сорт руды', 'JORC', 'богатая/бедная/кварцит', 'технологический сорт'],
  ['moisture', 'Влажность', 'ISO 3082', '%', 'влажность руды и концентрата'],
  ['product_spec', 'Спецификация продукции', 'ISO 9001', 'Fe, влага, примеси', 'требования к товарному продукту'],
  ['product', 'Продукция', 'ISO 22400', 'вид, тонны', 'концентрат / щебень на выходе из фабрики'],
  ['shipment', 'Отгрузка продукции', 'внутр.', 'дата, тонны', 'отгрузка потребителю / на склад'],
  ['quality_cert', 'Паспорт качества', 'ISO 9001', 'id, партия', 'сертификат партии продукции'],
  ['blend_recipe', 'Рецепт шихтовки', 'внутр.', 'блоки, Fe', 'подбор блоков для коридора Fe'],
  // 8 Надёжность и ТОиР
  ['equipment', 'Оборудование', 'ISO 14224', 'id, тип, модель', 'единица оборудования (ЭКГ, дробилка, конвейер)'],
  ['equipment_node', 'Узел / агрегат', 'ISO 14224', 'id, наработка', 'узел оборудования (редуктор, двигатель, ковш)'],
  ['failure', 'Отказ', 'ISO 14224', 'дата, вид', 'событие потери работоспособности'],
  ['failure_mode', 'Режим отказа', 'ISO 14224', 'код, описание', 'механизм отказа узла'],
  ['downtime', 'Простой', 'EN 13306', 'часы, причина', 'потеря времени работы'],
  ['downtime_event', 'Событие простоя', 'ISO 14224', 'интервал, причина', 'запись в журнале простоев'],
  ['time_category', 'Категория времени', 'внутр.', 'код, часы', 'фонд / ожидания / тех / ППР / отказы / не размечено'],
  ['operating_hours', 'Наработка', 'ISO 14224', 'ч', 'накопленные часы работы'],
  ['ktg', 'КТГ', 'ISO 22400', '0..1', 'коэффициент технической готовности'],
  ['kio', 'КИО', 'ISO 22400', '0..1', 'коэффициент использования оборудования'],
  ['ppr', 'ППР / ТО', 'EN 13306', 'вид, дата', 'планово-предупредительный ремонт'],
  ['work_order', 'Наряд / заявка', 'MIMOSA CCOM', 'id, статус', 'задание на ремонт'],
  ['spare_part', 'ЗИП', 'MIMOSA CCOM', 'артикул, остаток', 'запасная часть'],
  ['telemetry_signal', 'Сигнал телеметрии', 'ISO 13374', 'канал, значение', 'ток, вибрация, температура узла'],
  ['wear_part', 'Износ узла', 'ISO 14224', '% ресурса', 'выработка ресурса узла'],
  ['reliability_kpi', 'Показатель надёжности', 'ISO 14224', 'MTBF, MTTR', 'метрики надёжности парка'],
  // 9 Планирование и диспетчеризация
  ['plan_month', 'План месяца', 'внутр.', 'МВ_1308, сутки', 'месячный план горных работ (28 суток)'],
  ['plan_day', 'Суточный план', 'внутр.', 'сутки, блоки', 'детализация месяца по суткам'],
  ['shift_plan', 'Сменный наряд', 'внутр.', 'смена, ЭКГ', 'задание на смену по экскаваторам'],
  ['schedule', 'Недельно-суточный график', 'внутр.', 'неделя, сутки', 'разузлование месячного плана'],
  ['dispatch', 'Диспетчеризация', 'ISA-95', 'смена, статус', 'оперативное управление в реальном времени'],
  ['dispatch_task', 'Задание диспетчера', 'ISA-95', 'id, приоритет', 'конкретное указание технике'],
  ['actual_fact', 'Факт', 'ISO 22400', 'объём, Fe, часы', 'фактические показатели за период'],
  ['reconciliation', 'Реконсиляция', 'внутр.', 'план/факт, Δ', 'сверка плана и факта'],
  ['scenario', 'Сценарий', 'внутр.', 'КТГ, КИО, ЭКГ', 'что-если расчёт плана'],
  ['constraint', 'Ограничение', 'внутр.', 'тип, лимит', 'взрывы, ремонты, приём фабрики, транспорт'],
  ['capacity_balance', 'Баланс мощностей', 'ISO 22400', 'фонд, потери, часы', 'баланс времени парка и переделов'],
  ['limit_factory', 'Приём фабрики', 'внутр.', 'т/сут, т/мес', 'ограничение по приёму руды фабрикой'],
  // 10 Данные, KPI и учёт
  ['kpi', 'Показатель KPI', 'ISO 22400', 'код, значение', 'измеримый показатель процесса'],
  ['measurement', 'Измерение', 'ISO 8000', 'дата, значение', 'зафиксированное значение показателя'],
  ['report', 'Отчёт', 'ISO 22400', 'период, форма', 'сводка показателей за период'],
  ['source_data', 'Источник данных', 'ISO 8000', 'система, формат', 'выгрузка Micromine (STR/DAT), 1С, весы'],
  ['data_quality', 'Качество данных', 'ISO 8000', '% заполнено', 'полнота и достоверность'],
  ['time_period', 'Период', 'ISO 8601', 'сутки/месяц', 'временной интервал учёта'],
  ['sensor', 'Датчик', 'ISA-95', 'тип, тег', 'источник сигнала телеметрии'],
  ['scada', 'АСУ ТП / SCADA', 'ISA-95', 'контур, теги', 'система сбора телеметрии'],
  ['data_contract', 'Контракт данных', 'ISA-95', 'стороны, формат', 'соглашение об обмене с геологией / весами'],
  ['unit', 'Единица измерения', 'ISO 8000', 'м³, т, %, ч', 'единица измерения показателя'],
  // 11 Люди и документы
  ['role', 'Роль', 'ISO 55001', 'код, зона ответственности', 'роль в процессе'],
  ['employee', 'Сотрудник', 'ISO 45001', 'id, подразделение', 'работник предприятия'],
  ['operator', 'Машинист экскаватора', 'ISO 45001', 'смена, ЭКГ', 'оператор ЭКГ'],
  ['dispatcher', 'Диспетчер', 'ISO 45001', 'смена, зона', 'диспетчер карьера'],
  ['geologist', 'Геолог', 'JORC', 'участок', 'геолог по блочной модели'],
  ['standard', 'Стандарт', 'ISO 9001', 'код, год', 'внешний стандарт / норматив'],
  ['regulation', 'Регламент / инструкция', 'ISO 9001', 'код, версия', 'внутренний документ процесса'],
  ['shift', 'Смена', 'ISO 22400', 'номер, дата', 'рабочая смена (1 / 2)'],
  ['competence', 'Компетенция', 'ISO 45001', 'код, уровень', 'допуск и квалификация сотрудника'],
];

export const CLASSES: OntClass[] = C.map(([id, label, std, attrs, note], i) => ({ id, label, lane: i < 6 ? 0 : i < 21 ? 1 : i < 35 ? 2 : i < 42 ? 3 : i < 53 ? 4 : i < 63 ? 5 : i < 74 ? 6 : i < 84 ? 7 : i < 100 ? 8 : i < 112 ? 9 : i < 122 ? 10 : 11, std, attrs, note }));

type RRow = [string, string, string];
const R: RRow[] = [
  ['enterprise', 'site', 'имеет площадку'], ['site', 'area', 'включает участок'], ['stage', 'kpi_target', 'имеет целевой показатель'],
  ['deposit', 'ore_body', 'содержит рудное тело'], ['deposit', 'block_model_geo', 'описывается блочной моделью'],
  ['block_model_geo', 'geo_block', 'состоит из блоков'], ['geo_block', 'grade_attr', 'имеет содержание Fe'],
  ['geo_block', 'lithology', 'имеет литологию'], ['ore_body', 'strat_layer', 'приурочено к слою'], ['ore_body', 'fault', 'ограничено разломом'],
  ['geol_surface', 'ore_body', 'ограничивает рудное тело'], ['ore_body', 'resource', 'содержит запасы'], ['resource', 'reserve_class', 'классифицируется по классу'],
  ['exploration_program', 'drill_hole', 'включает скважины'], ['drill_hole', 'core', 'даёт керн'], ['core', 'sample', 'отбирается проба'],
  ['sample', 'grade_attr', 'определяет содержание'], ['survey_mine', 'block_model_geo', 'обновляет поверхность'], ['source_data', 'block_model_geo', 'импортирует геомодель'],
  ['mine_pit', 'bench', 'включает уступы'], ['bench', 'mining_block', 'содержит выемочные блоки'], ['mining_block', 'bench', 'принадлежит уступу'],
  ['mining_block', 'face', 'отрабатывается забоем'], ['face', 'excavator', 'обслуживается экскаватором'], ['excavator', 'loading', 'выполняет погрузку'],
  ['mining_block', 'sequence', 'включается в секвенцию'], ['sequence', 'zakhodka', 'разбита на заходки'], ['mining_block', 'bvr_block', 'взрывается блоком БВР'],
  ['bvr_block', 'blast_hole', 'включает скважины'], ['blast_hole', 'charge', 'содержит заряд'], ['blast_event', 'blast_window', 'проводится в окно'],
  ['bvr_block', 'blast_event', 'инициируется взрывом'], ['blast_event', 'bvr_volume', 'даёт объём БВР'], ['drilling_rig', 'blast_hole', 'бурит скважины'],
  ['mining_block', 'waste_dump', 'вскрыша идёт на отвал'], ['stripping', 'waste_dump', 'размещается на отвале'], ['mining_block', 'ore_stock', 'руда идёт на склад'],
  ['excavator', 'dump_truck', 'грузит самосвал'], ['loading', 'dump_truck', 'загружает самосвал'], ['dump_truck', 'truck_trip', 'выполняет рейс'],
  ['truck_trip', 'haulage', 'перевозит руду'], ['haulage', 'haul_road', 'идёт по дороге'], ['truck_trip', 'transfer_point', 'разгружается на перегрузке'],
  ['truck_trip', 'crusher_feed', 'доставляет руду на ККД'], ['transfer_point', 'zhd', 'передаёт на ЖД'], ['zhd', 'rail_wagon', 'перевозит вагонами'],
  ['rail_wagon', 'crusher_feed', 'доставляет на ККД'], ['ore_flow', 'crusher_feed', 'входит в питание ККД'], ['rubble', 'shipment', 'отгружается как щебень'],
  ['crusher_feed', 'feed_hopper', 'поступает в бункер'], ['feed_hopper', 'kkd', 'питает ККД'], ['kkd', 'kkd_product', 'даёт выход ККД'],
  ['kkd_product', 'conveyor', 'идёт конвейером'], ['conveyor', 'ksmd', 'подаёт на КСМД'], ['ksmd', 'screen', 'работает в цикле с грохотом'],
  ['screen', 'return_loop', 'возвращает надрешётное'], ['return_loop', 'ksmd', 'возвращается на дробление'], ['return_loop', 'circulating_load', 'создаёт циркулирующую нагрузку'],
  ['screen', 'crushed_ore', 'даёт дроблёную руду'], ['crushing_cycle', 'ksmd', 'описывает цикл'], ['crushing_cycle', 'kkd', 'включает ККД'],
  ['crushed_ore', 'mill_feed', 'поступает на питание мельниц'], ['mill_feed', 'mshtsu', 'загружается в мельницу'], ['mshtsu', 'grinding', 'выполняет измельчение'],
  ['grinding', 'classifier', 'классифицирует'], ['classifier', 'mshtsu', 'возвращает пески'], ['grinding', 'pulp', 'образует пульпу'],
  ['pulp', 'slurry_density', 'имеет плотность'], ['pulp', 'enrichment', 'поступает на обогащение'], ['enrichment', 'concentrate', 'даёт концентрат'],
  ['enrichment', 'tailings', 'даёт хвосты'], ['concentrate', 'concentrate_grade', 'имеет качество'], ['concentrate_grade', 'fe_total', 'измеряет Fe общ'],
  ['concentrate', 'product', 'является продукцией'], ['mill_cycle', 'mshtsu', 'описывает цикл'], ['mill_cycle', 'classifier', 'включает классификацию'],
  ['product', 'product_spec', 'соответствует спецификации'], ['product', 'moisture', 'имеет влажность'], ['product', 'quality_cert', 'удостоверяется паспортом'],
  ['product', 'shipment', 'отгружается'], ['blend_recipe', 'fe_corridor', 'задаёт коридор Fe'], ['blend_recipe', 'ore_grade', 'подбирает сорта'],
  ['fe_corridor', 'fe_total', 'ограничивает'], ['fe_corridor', 'fe_mag', 'ограничивает'], ['ore_grade', 'fe_total', 'определяется'],
  ['equipment', 'equipment_node', 'состоит из узлов'], ['equipment_node', 'failure', 'может отказать'], ['failure', 'failure_mode', 'классифицируется'],
  ['failure', 'downtime', 'вызывает простой'], ['downtime', 'downtime_event', 'фиксируется событием'], ['downtime_event', 'time_category', 'относится к категории'],
  ['equipment', 'operating_hours', 'накапливает наработку'], ['operating_hours', 'wear_part', 'определяет износ'], ['telemetry_signal', 'equipment_node', 'измеряет узел'],
  ['equipment', 'ktg', 'характеризуется КТГ'], ['equipment', 'kio', 'характеризуется КИО'], ['equipment', 'ppr', 'проходит ППР'],
  ['ppr', 'work_order', 'оформляется нарядом'], ['work_order', 'spare_part', 'требует ЗИП'], ['failure', 'reliability_kpi', 'учитывается в показателе'],
  ['downtime', 'capacity_balance', 'снижает баланс мощностей'], ['wear_part', 'failure', 'повышает риск'], ['ktg', 'kpi', 'является KPI'],
  ['kio', 'kpi', 'является KPI'], ['fe_total', 'kpi', 'является KPI'],
  ['plan_month', 'sequence', 'задаёт секвенцию'], ['plan_month', 'mining_block', 'назначает блоки'], ['plan_month', 'plan_day', 'детализируется по суткам'],
  ['plan_day', 'shift_plan', 'разбивается на смены'], ['schedule', 'plan_month', 'детализирует месяц'], ['plan_month', 'constraint', 'учитывает ограничения'],
  ['constraint', 'blast_window', 'включает окна взрывов'], ['constraint', 'ppr', 'включает ремонты'], ['constraint', 'limit_factory', 'включает приём фабрики'],
  ['limit_factory', 'crushed_ore', 'ограничивает'], ['dispatch', 'dispatch_task', 'выдаёт задания'], ['dispatch_task', 'shift_plan', 'исполняет наряд'],
  ['shift_plan', 'excavator', 'закрепляет экскаватор'], ['actual_fact', 'dispatch', 'отражается в диспетчеризации'], ['reconciliation', 'actual_fact', 'сравнивает с планом'],
  ['reconciliation', 'plan_month', 'сверяет план'], ['scenario', 'ktg', 'изменяет'], ['scenario', 'kio', 'изменяет'], ['scenario', 'capacity_balance', 'пересчитывает'],
  ['capacity_balance', 'time_category', 'строится на категориях'], ['capacity_balance', 'bvr_volume', 'учитывает переделы'], ['plan_month', 'source_data', 'опирается на данные'],
  ['kpi', 'measurement', 'измеряется'], ['measurement', 'sensor', 'получает данные'], ['sensor', 'telemetry_signal', 'выдаёт сигнал'],
  ['scada', 'sensor', 'собирает'], ['report', 'kpi', 'включает показатели'], ['actual_fact', 'report', 'фиксируется в отчёте'],
  ['data_contract', 'source_data', 'описывает источник'], ['data_quality', 'source_data', 'характеризует'], ['measurement', 'time_period', 'привязано к периоду'],
  ['measurement', 'unit', 'имеет единицу'], ['capacity_balance', 'report', 'отражается в отчёте'], ['kpi', 'kpi_target', 'сравнивается с целью'],
  ['employee', 'role', 'имеет роль'], ['employee', 'competence', 'обладает компетенцией'], ['operator', 'excavator', 'управляет'],
  ['dispatcher', 'dispatch', 'управляет'], ['geologist', 'block_model_geo', 'ведёт модель'], ['role', 'regulation', 'регламентируется'],
  ['regulation', 'standard', 'опирается на стандарт'], ['employee', 'shift', 'работает в смене'], ['shift', 'shift_plan', 'соответствует наряду'],
  ['standard', 'regulation', 'задаёт требования'], ['ktg', 'plan_month', 'используется в плане'], ['kio', 'plan_month', 'используется в плане'],
  ['mining_block', 'fe_corridor', 'входит в шихтовку'], ['plan_month', 'limit_factory', 'учитывает приём'],
];

export const RELS: OntRel[] = R.map(([s, t, rel]) => ({ s, t, rel, card: '0..n', std: '' }));

export const STANDARDS: OntStandard[] = [
  { id: 'ISO 9001', what: 'Система менеджмента качества', scope: 'качество', ours: 'спецификация продукции, паспорт партии, регламенты', url: 'https://www.iso.org/standard/62085.html' },
  { id: 'ISO 14001 / ISO 45001', what: 'Экология и охрана труда', scope: 'ЭХЗ и ОТ', ours: 'роли, сотрудники, компетенции, смены', url: 'https://www.iso.org/standard/60857.html' },
  { id: 'ISO 55001', what: 'Управление активами', scope: 'активы', ours: 'оборудование, жизненный цикл, роли', url: 'https://www.iso.org/standard/83054.html' },
  { id: 'ISO 14224', what: 'Сбор и обмен данными по надёжности — таксономия оборудования и отказов', scope: 'надёжность', ours: 'equipment, equipment_node, failure, failure_mode, downtime_event', url: 'https://www.iso.org/standard/64076.html' },
  { id: 'EN 13306', what: 'Термины и определения ТОиР', scope: 'ТОиР', ours: 'отказ, простой, ППР, оборудование', url: 'https://standards.cencenelec.eu/' },
  { id: 'ISO 13374', what: 'Мониторинг состояния и диагностика машин', scope: 'предиктивная диагностика', ours: 'telemetry_signal, wear_part, risk-модель', url: 'https://www.iso.org/standard/36738.html' },
  { id: 'ISO 10816-3 / ISO 17359', what: 'Вибрация машин и общие руководства по диагностике', scope: 'диагностика', ours: 'сигнал вибрации, факторы риска', url: 'https://www.iso.org/standard/70128.html' },
  { id: 'ISO 22400', what: 'Производственные KPI и интеграция MES', scope: 'KPI', ours: 'ktg, kio, actual_fact, report, capacity_balance', url: 'https://www.iso.org/standard/54497.html' },
  { id: 'ISA-95 / IEC 62264', what: 'Интеграция корпоративных систем и АСУ ТП (уровни 0–4)', scope: 'АСУ ТП и MES', ours: 'scada, sensor, dispatch, dispatch_task, data_contract', url: 'https://www.isa.org/standards-and-publications/isa-standards/isa-95' },
  { id: 'MIMOSA CCOM', what: 'Модель открытого обмена данными ТОиР (CMMS/EAM)', scope: 'CMMS/EAM', ours: 'work_order, spare_part, failure', url: 'https://www.mimosa.org/mimosa-ccom/' },
  { id: 'JORC / CRIRSCO', what: 'Кодекс отчётности по запасам и ресурсам', scope: 'геологоразведка и недропользование', ours: 'deposit, ore_body, resource, reserve_class, block_model_geo', url: 'https://www.jorc.org/' },
  { id: 'ГКЗ · классификация запасов', what: 'Классификация запасов и ресурсов РФ', scope: 'недропользование РФ', ours: 'reserve_class (A/B/C1/C2)', url: 'https://gkz.ru/' },
  { id: 'GeoSciML / CGI vocabularies', what: 'Словари геологических объектов', scope: 'геология', ours: 'lithology, strat_layer, fault, geol_surface', url: 'https://www.geosciml.org/' },
  { id: 'ISO 3082 / ISO 3084', what: 'Опробование и методы определения качества руды', scope: 'опробование', ours: 'sample, grade_attr, fe_total, fe_mag, moisture', url: 'https://www.iso.org/standard/73675.html' },
  { id: 'ISO 8000', what: 'Качество данных', scope: 'данные', ours: 'data_quality, source_data, data_contract, unit', url: 'https://www.iso.org/standard/50931.html' },
  { id: 'IOF / BFO', what: 'Базовые онтологии (верхний уровень, процессы)', scope: 'онтологии', ours: 'entity, stage, area', url: 'https://industrialontologies.org/' },
];

export const COVERAGE: { lane: number; state: 'real' | 'plan' | 'model'; note: string }[] = [
  { lane: 0, state: 'model', note: 'схема' },
  { lane: 1, state: 'model', note: 'классы есть, данных в прототипе нет (кроме выгрузки Micromine)' },
  { lane: 2, state: 'real', note: 'МВ_1308: 1090 блоков, 7 ЭКГ, 28 суток' },
  { lane: 3, state: 'model', note: 'классы; в прототипе объём БВР есть в балансе мощностей' },
  { lane: 4, state: 'plan', note: 'маршруты и экскаваторы из плана; ЖД/АТЦ — модель' },
  { lane: 5, state: 'real', note: 'факт v75: ККД 72,9 · КСМД 73,1 млн т' },
  { lane: 6, state: 'real', note: 'факт v75: МШЦУ 73,0 млн т; качество — модель' },
  { lane: 7, state: 'plan', note: 'Fe 33,59% по блокам, коридор шихтовки' },
  { lane: 8, state: 'real', note: 'v75: фонд, ремонты, отказы; по машинам — демо' },
  { lane: 9, state: 'real', note: 'план МВ_1308 + факт по переделам' },
  { lane: 10, state: 'real', note: 'выгрузки Micromine, весы, отчёты' },
  { lane: 11, state: 'model', note: 'роли и регламенты' },
];

// ─── Таксономия классов (is-a) по верхним онтологиям: BFO / IOF, ISA-95, ISO 14224, IEC 81346 ───
export type TaxGroup = { id: string; label: string; parent: string | null; std: string; note: string };
export const GROUPS: TaxGroup[] = [
  { id: 'g_material', label: 'Материальный объект', parent: 'entity', std: 'BFO · независимая сущность', note: 'Всё, что существует само по себе: недра, материалы, техника, сооружения.' },
  { id: 'g_natural', label: 'Природный объект', parent: 'g_material', std: 'JORC · GeoSciML', note: 'Участки недр, геологические тела, свойства массива.' },
  { id: 'g_substance', label: 'Вещество и материал', parent: 'g_material', std: 'ISO 22400', note: 'Руда, порода, пульпа, концентрат, продукция — то, что перемещается и превращается.' },
  { id: 'g_asset', label: 'Инженерный объект', parent: 'g_material', std: 'BFO · артефакт', note: 'Созданные человеком объекты: предприятие, подразделения, оборудование, сооружения.' },
  { id: 'g_org_unit', label: 'Предприятие и подразделения', parent: 'g_asset', std: 'ISA-95 L3–L4 · IEC 81346 =', note: 'Уровни организации по ISA-95: предприятие → площадка → участок → цех.' },
  { id: 'g_equip', label: 'Оборудование и узлы', parent: 'g_asset', std: 'ISA-95 L1–L2 · ISO 14224 · IEC 81346 −', note: 'Машины и агрегаты: ЭКГ, дробилки, мельницы, конвейеры, их узлы и ЗИП.' },
  { id: 'g_structure', label: 'Сооружение и выработка', parent: 'g_material', std: 'IEC 81346 +', note: 'Карьер, уступы, склады, отвалы, дороги, бункеры, скважины.' },
  { id: 'g_mining_unit', label: 'Единица горных работ', parent: 'g_structure', std: 'внутр.', note: 'Блоки, заходки, забои — единица отработки и БВР.' },
  { id: 'g_quality', label: 'Качество и состояние', parent: 'entity', std: 'BFO · зависимая сущность', note: 'Свойства и состояние: Fe, влажность, плотность пульпы, износ, наработка.' },
  { id: 'g_process', label: 'Процесс и деятельность', parent: 'entity', std: 'BFO occurrent · IOF Planned Process', note: 'Деятельность: добыча, транспорт, дробление, обогащение, ремонт, диспетчеризация.' },
  { id: 'g_event', label: 'Событие', parent: 'entity', std: 'BFO occurrent', note: 'То, что случилось: отказ, простой, взрыв, рейс, отгрузка.' },
  { id: 'g_cycle', label: 'Цикл и технологическая схема', parent: 'entity', std: 'IOF Process', note: 'Схема передела: цикл дробления, цикл измельчения, петля возврата.' },
  { id: 'g_stream', label: 'Материальный поток', parent: 'entity', std: 'ISO 22400', note: 'Потоки и объёмы между переделами: рудопоток, питание, выход.' },
  { id: 'g_info', label: 'Информация и данные', parent: 'entity', std: 'BFO · generically dependent', note: 'Данные, модели, планы, показатели, документы, справочники.' },
  { id: 'g_plan', label: 'План и задание', parent: 'g_info', std: 'ISA-95 Part 3 · IO / PO', note: 'План месяца, суток, смены, секвенция, рецепт шихтовки.' },
  { id: 'g_model', label: 'Модель и оценка', parent: 'g_info', std: 'JORC · IOF', note: 'Блочная модель, сценарий, оценка запасов.' },
  { id: 'g_indicator', label: 'Показатель и измерение', parent: 'g_info', std: 'ISO 22400 · SOSA', note: 'KPI, измерения, КТГ/КИО, факт, реконсиляция, баланс, телеметрия.' },
  { id: 'g_requirement', label: 'Требование и ограничение', parent: 'g_info', std: 'ISO 9001 · внутр.', note: 'Нормативы и лимиты: спецификация, коридор Fe, ограничения, приём фабрики.' },
  { id: 'g_document', label: 'Документ', parent: 'g_info', std: 'ISO 9001 · MIMOSA', note: 'Стандарты, регламенты, паспорта качества.' },
  { id: 'g_source', label: 'Система и источник данных', parent: 'g_info', std: 'ISA-95 L3 · ISO 8000', note: 'Системы-источники: SCADA, выгрузки, контракты данных.' },
  { id: 'g_reference', label: 'Справочник и классификатор', parent: 'g_info', std: 'ISO 8000 · ISO 14224', note: 'Классификаторы: категории времени, классы запасов, режимы отказов, единицы.' },
  { id: 'g_org', label: 'Люди и организация', parent: 'entity', std: 'ISA-95 personnel · ISO 45001', note: 'Роли, сотрудники, компетенции.' },
  { id: 'g_spacetime', label: 'Время и период', parent: 'entity', std: 'ISO 8601', note: 'Периоды, смены, окна взрывов.' },
];

export const IS_A: Record<string, string> = {
  // Материальный объект — природный
  deposit: 'g_natural', ore_body: 'g_natural', strat_layer: 'g_natural', lithology: 'g_natural',
  geol_surface: 'g_natural', fault: 'g_natural', geo_block: 'g_natural',
  // Вещество
  pulp: 'g_substance', concentrate: 'g_substance', tailings: 'g_substance', product: 'g_substance',
  crushed_ore: 'g_substance', rubble: 'g_substance', core: 'g_substance', sample: 'g_substance', charge: 'g_substance',
  // Актив
  enterprise: 'g_org_unit', site: 'g_org_unit', area: 'g_org_unit', atc: 'g_org_unit', zhd: 'g_org_unit',
  equipment: 'g_equip', equipment_node: 'g_equip', spare_part: 'g_equip', sensor: 'g_equip', rail_wagon: 'g_equip',
  excavator: 'g_equip', drilling_rig: 'g_equip', dump_truck: 'g_equip', kkd: 'g_equip', ksmd: 'g_equip',
  screen: 'g_equip', conveyor: 'g_equip', mshtsu: 'g_equip',
  // Сооружение
  mine_pit: 'g_structure', bench: 'g_structure', waste_dump: 'g_structure', ore_stock: 'g_structure',
  haul_road: 'g_structure', transfer_point: 'g_structure', feed_hopper: 'g_structure', drill_hole: 'g_structure',
  blast_hole: 'g_structure',
  // Единица горных работ
  mining_block: 'g_mining_unit', bvr_block: 'g_mining_unit', zakhodka: 'g_mining_unit', face: 'g_mining_unit',
  // Качество и состояние
  grade_attr: 'g_quality', fe_total: 'g_quality', fe_mag: 'g_quality', ore_grade: 'g_quality',
  moisture: 'g_quality', slurry_density: 'g_quality', concentrate_grade: 'g_quality', wear_part: 'g_quality',
  operating_hours: 'g_quality',
  // Процесс
  stage: 'g_process', exploration_program: 'g_process', survey_mine: 'g_process', stripping: 'g_process',
  loading: 'g_process', haulage: 'g_process', grinding: 'g_process', classifier: 'g_process',
  enrichment: 'g_process', shovel_shift: 'g_process', ppr: 'g_process', work_order: 'g_process',
  dispatch: 'g_process', dispatch_task: 'g_process',
  // Событие
  failure: 'g_event', downtime: 'g_event', downtime_event: 'g_event', blast_event: 'g_event',
  truck_trip: 'g_event', shipment: 'g_event',
  // Цикл
  crushing_cycle: 'g_cycle', mill_cycle: 'g_cycle', excavator_cycle: 'g_cycle', return_loop: 'g_cycle',
  // Поток
  ore_flow: 'g_stream', crusher_feed: 'g_stream', mill_feed: 'g_stream', kkd_product: 'g_stream',
  bvr_volume: 'g_stream', circulating_load: 'g_stream',
  // План
  plan_month: 'g_plan', plan_day: 'g_plan', shift_plan: 'g_plan', schedule: 'g_plan',
  blend_recipe: 'g_plan', sequence: 'g_plan',
  // Модель
  block_model_geo: 'g_model', scenario: 'g_model', resource: 'g_model',
  // Показатель
  kpi: 'g_indicator', ktg: 'g_indicator', kio: 'g_indicator', reliability_kpi: 'g_indicator',
  actual_fact: 'g_indicator', reconciliation: 'g_indicator', capacity_balance: 'g_indicator',
  measurement: 'g_indicator', telemetry_signal: 'g_indicator', report: 'g_indicator', data_quality: 'g_indicator',
  // Требование
  kpi_target: 'g_requirement', product_spec: 'g_requirement', fe_corridor: 'g_requirement',
  constraint: 'g_requirement', limit_factory: 'g_requirement',
  // Документ
  quality_cert: 'g_document', regulation: 'g_document', standard: 'g_document',
  // Источник данных
  source_data: 'g_source', scada: 'g_source', data_contract: 'g_source',
  // Справочник
  time_category: 'g_reference', reserve_class: 'g_reference', failure_mode: 'g_reference', unit: 'g_reference',
  // Люди
  role: 'g_org', employee: 'g_org', operator: 'g_org', dispatcher: 'g_org', geologist: 'g_org', competence: 'g_org',
  // Время
  time_period: 'g_spacetime', shift: 'g_spacetime', blast_window: 'g_spacetime',
};


// ─── Типы связей для фильтра ────────────────────────────────────────────────
export type RelKind = 'struct' | 'flow' | 'control' | 'prop' | 'risk';
export const REL_KINDS: { id: RelKind; label: string }[] = [
  { id: 'struct', label: 'состав' },
  { id: 'flow', label: 'поток' },
  { id: 'control', label: 'управление' },
  { id: 'prop', label: 'свойство' },
  { id: 'risk', label: 'отказ' },
];

const KIND_OVERRIDE: Record<string, RelKind> = {
  'исполняет наряд': 'control',
  'соответствует наряду': 'control',
  'оформляется нарядом': 'control',
  'ограничивает рудное тело': 'struct',
  'включает ремонты': 'control',
  'импортирует геомодель': 'control',
  'учитывается в показателе': 'prop',
};

export function relKind(rel: string): RelKind {
  const o = KIND_OVERRIDE[rel];
  if (o) return o;
  const s = rel.toLowerCase();
  if (/отказ|простой|риск|зип|ппр|износ|наработк|событием|категории/.test(s)) return 'risk';
  if (/даёт|поступ|достав|перевоз|подаёт|идёт|входит в|образует|возвращ|загруж|питает|разгруж|передаёт|грузит|отгруж|рейс|шихтовк|импортир|выдаёт сигнал|собирает/.test(s)) return 'flow';
  if (/задаёт|назначает|учитывает|выдаёт|исполняет|опирается|изменяет|пересчитывает|строится|используется|сравнива|сверяет|ограничивает|детализир|разбива|закрепляет|опира/.test(s)) return 'control';
  if (/имеет площадку|включает участок/.test(s)) return 'struct';
  if (/измеря|характериз|определя|имеет|накапливает|описыва|обновляет|содержание|классифицир|является|соответству|удостоверя|обладает|привязано|ведёт модель|регламентир|требования/.test(s)) return 'prop';
  return 'struct';
}


const words = {
  home:['Главная','Overview'], circuit:['Трасса','Circuit'], teams:['Команды','Teams'], schedule:['Расписание','Schedule'],
  buy:['Купить билеты','Get tickets'], gp:['Гран-при Италии','Italian Grand Prix'], date:['03 – 05 сентября 2027','03 – 05 September 2027'],
  until:['До старта гонки','Lights out in'], days:['Дней','Days'], hours:['Часов','Hours'], minutes:['Минут','Minutes'], seconds:['Секунд','Seconds'],
  place:['Монца, Италия','Monza, Italy'], scroll:['Листайте вниз','Scroll to explore'], kmh:['км/ч','km/h'],
  temple:['Autodromo Nazionale Monza','Autodromo Nazionale Monza'], circuitTitle:['Трасса','Circuit'],
  length:['Длина, км','Lap, km'],laps:['Круга','Laps'],distance:['Дистанция, км','Race, km'],
  grid:['Команды / Сезон 2026','The grid / 2026 season'], inspect:['Осмотреть болид в 3D','Explore car in 3D'],
  overview:['Обзор','Overview'], cockpit:['Кокпит','Cockpit'], wheel:['Колесо','Wheel'], rear:['Сзади','Rear'],
  drag:['Вращайте болид мышью или пальцем','Drag to rotate the car'],
  trackTime:['Время Монцы','Track time'], localTime:['Моё время','My time'],
  credit:['Независимый концепт • Монца 2027','Independent concept • Monza 2027'], sources:['Источники','Sources'], top:['Наверх','Back to top'],
  soundOn:['Включить звук','Enable sound'],soundOff:['Выключить звук','Mute sound'],close:['Закрыть','Close'],
  next:['Вперёд','Next'],prev:['Назад','Previous'],car:['Шасси','Chassis'],power:['Двигатель','Power unit'],drivers:['Пилоты','Drivers'],
  weekend:['Весь уик-энд','Full weekend'],sunday:['Воскресенье','Sunday'],pass:['Билеты','Tickets'],amount:['Количество билетов','Tickets'],total:['Итого','Total'],
  proceed:['Продолжить','Continue'],confirm:['Получить демобилет','Get demo ticket'],demo:['Деморежим • Без оплаты','Demo • No payment'],
  demoNote:['Демонстрационная покупка. Деньги не списываются. Билет не даёт права прохода на автодром.','Demo purchase only. No charges will be made. This ticket is not valid for entry.'],
  stand:['Трибуна','Grandstand'],check:['Ваш выбор','Your order'],success:['Билет готов','Ticket ready'],save:['Скачать билет','Download ticket'],
  priceNote:['Цены по прайсу автодрома за взрослый билет. Наличие мест условное.','Adult prices from the circuit’s price list. Availability is simulated.'],
  invalid:['ДЕМОБИЛЕТ • НЕ ДЛЯ ВХОДА','DEMO TICKET • NOT VALID FOR ENTRY'],
  shopDate:['05 сентября 2027','05 September 2027'],sourceNote:['Даты и время сессий указаны по календарю 2027 года. Дистанция, составы и шасси приведены по данным сезона 2026. Модель и раскраски болидов художественные.','Sessions follow the 2027 calendar. Race distance, line-ups and chassis refer to the 2026 season. The 3D car and liveries are artistic interpretations.'],
  back:['Изменить выбор','Edit selection'],zone:['Зона','Zone'],add:['Добавить билет','Add ticket'],remove:['Убрать билет','Remove ticket'],menu:['Меню','Menu'],
  finished:['Гонка завершена','Race finished'],live:['Гонка идёт','Race in progress']
};
const sectors = [
  ['01 / Rettifilo','На прямой длиной 1,1 км болиды набирают максимальную скорость. У первой шиканы пилоты резко тормозят и борются за позицию.','Cars hit top speed along the 1.1 km main straight. Watch the drivers brake hard and fight for position at the first chicane.'],
  ['02 / Lesmo','Два правых поворота среди деревьев. От выхода из второго зависит скорость на прямой Серральо перед шиканой Аскари.','Two right-handers cut through the trees. The exit from the second sets up the run down the Serraglio straight towards Ascari.'],
  ['03 / Parabolica','В длинном повороте имени Микеле Альборето пилоты уходят к внешнему краю трассы и разгоняются к финишу.','Through the long Curva Alboreto, also known as Parabolica, drivers drift out to the edge of the track and accelerate towards the line.']
];
const teams = [
  // Name, chassis, power unit, drivers, body paint, accent, F1 profile
  ['Ferrari','SF-26','Ferrari','Charles Leclerc','Lewis Hamilton','#ed0916','#ffce21','ferrari'],
  ['Mercedes','W17','Mercedes','George Russell','Kimi Antonelli','#9faeb3','#03efca','mercedes'],
  ['McLaren','MCL40','Mercedes','Lando Norris','Oscar Piastri','#ff7900','#101318','mclaren'],
  ['Red Bull Racing','RB22','Red Bull Ford','Max Verstappen','Isack Hadjar','#263b8c','#ffc300','red-bull-racing'],
  ['Aston Martin','AMR26','Honda','Fernando Alonso','Lance Stroll','#007d6c','#c3ff33','aston-martin'],
  ['Williams','FW48','Mercedes','Carlos Sainz','Alexander Albon','#1271df','#f7f9ff','williams'],
  ['Alpine','A526','Mercedes','Pierre Gasly','Franco Colapinto','#f49ec8','#185eff','alpine'],
  ['Haas','VF-26','Ferrari','Oliver Bearman','Rafael Camara','#eeeeee','#d00016','haas'],
  ['Audi','R26','Audi','Nico Hulkenberg','Gabriel Bortoleto','#dd4932','#cbd1d7','audi'],
  ['Racing Bulls','VCARB 03','Red Bull Ford','Liam Lawson','Arvid Lindblad','#b3ccf8','#1939ce','racing-bulls'],
  ['Cadillac','MAC-26','Ferrari','Sergio Perez','Valtteri Bottas','#535357','#fff','cadillac']
];
const sessions = [
  ['2027-09-03T10:30Z','Практика','Practice'],
  ['2027-09-03T14:30Z','Спринт-квалификация','Sprint qualifying'],
  ['2027-09-04T10:00Z','Спринт','Sprint'],
  ['2027-09-04T14:00Z','Квалификация','Qualifying'],
  ['2027-09-05T13:00Z','Гонка','Race']
];
const tickets = [
  ['General Admission','P',126,100,'Травяные зоны вдоль трассы, без закреплённого места.','Trackside lawns with open seating.'],
  ['Uscita Parabolica','25',219,140,'Выход из последнего поворота на финишную прямую.','The final corner exit onto the pit straight.'],
  ['Lesmo 2 Interno','10 BIS',351,254,'Внутренняя сторона второго поворота Лесмо.','Inside the second Lesmo turn.'],
  ['Serraglio','11',489,369,'Прямая между Лесмо и шиканой Аскари.','The straight between Lesmo and Ascari.'],
  ['Ascari','16',888,599,'Быстрая смена направления в шикане Аскари.','Rapid changes of direction at the Ascari chicane.'],
  ['Centrale','1',1614,1033,'Крытая трибуна напротив стартовой решётки.','Covered grandstand facing the starting grid.']
];

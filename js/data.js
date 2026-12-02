// Shop data. Loaded first (with defer) on every page.
//
// 1. product — a single product object (practice 15): strings, numbers, booleans.
// 2. PRODUCTS — array of all products. The same array lives in data/products.json:
//    the catalog loads it via fetch(), and this array is the fallback
//    when the site is opened by double-click (file://) and fetch is unavailable.
//    After editing products, update both files: node scripts/export-products.js

// Product of the week — a demo object for the "JavaScript check" block on the home page
const product = {
  id: 'pulse-2',
  title: 'Умные часы Pulse 2',
  category: 'Аксессуары',
  price: 8990,
  discountPercent: 15,
  rating: 4.8,
  isAvailable: true,
};

const CATEGORIES = ['Смартфоны', 'Ноутбуки', 'Планшеты', 'Наушники', 'Аксессуары'];

const PRODUCTS = [
  {
    id: 'nova-x5', title: 'Смартфон Nova X5', category: 'Смартфоны',
    price: 29990, discountPercent: 0, rating: 4.7, isAvailable: true, badge: 'hit',
    short: 'Экран AMOLED 6,7", 128 ГБ памяти, тройная камера 50 Мп.',
    description: 'Универсальный смартфон с ярким AMOLED-экраном и тройной камерой. Хватает на день активной работы, быстро заряжается и не греется в играх.',
    specs: [['Экран', 'AMOLED 6,7", 120 Гц'], ['Память', '8 ГБ ОЗУ + 128 ГБ'], ['Камера', '50 + 8 + 2 Мп'], ['Аккумулятор', '5000 мА·ч, зарядка 67 Вт'], ['Вес', '189 г']],
  },
  {
    id: 'aura-buds', title: 'Наушники Aura Buds', category: 'Наушники',
    price: 5490, discountPercent: 0, rating: 4.6, isAvailable: true, badge: 'new',
    short: 'Беспроводные, шумоподавление, до 30 часов работы с кейсом.',
    description: 'Беспроводные вкладыши с активным шумоподавлением. Кейс даёт ещё три полных заряда, а режим прозрачности помогает слышать окружающих.',
    specs: [['Тип', 'Вкладыши, TWS'], ['Подключение', 'Bluetooth 5.3'], ['Шумоподавление', 'Активное, до 35 дБ'], ['Время работы', '8 ч, с кейсом до 30 ч'], ['Защита', 'IPX4']],
  },
  {
    id: 'vector-14', title: 'Ноутбук Vector 14', category: 'Ноутбуки',
    price: 54990, discountPercent: 10, rating: 4.5, isAvailable: true, badge: 'sale',
    short: '14" IPS, 16 ГБ памяти, SSD 512 ГБ, вес 1,4 кг.',
    description: 'Ноутбук для учёбы и работы: быстрый SSD, матовый IPS-экран и лёгкий корпус. Подходит для офисных программ, интернета и программирования.',
    specs: [['Экран', '14" IPS, 1920×1080'], ['Процессор', '8 ядер, до 4,4 ГГц'], ['Память', '16 ГБ ОЗУ, SSD 512 ГБ'], ['Аккумулятор', 'до 12 часов'], ['Вес', '1,4 кг']],
  },
  {
    id: 'nova-lite', title: 'Смартфон Nova Lite', category: 'Смартфоны',
    price: 12990, discountPercent: 0, rating: 4.3, isAvailable: true, badge: '',
    short: 'IPS 6,5", 64 ГБ памяти, аккумулятор 5000 мА·ч.',
    description: 'Доступный смартфон для звонков, мессенджеров и видео. Большой аккумулятор и чистая система без лишних приложений.',
    specs: [['Экран', 'IPS 6,5", 90 Гц'], ['Память', '4 ГБ ОЗУ + 64 ГБ'], ['Камера', '13 + 2 Мп'], ['Аккумулятор', '5000 мА·ч, зарядка 18 Вт'], ['Вес', '196 г']],
  },
  {
    id: 'forge-16', title: 'Игровой ноутбук Forge 16', category: 'Ноутбуки',
    price: 89990, discountPercent: 0, rating: 4.8, isAvailable: true, badge: 'hit',
    short: '16" 165 Гц, 32 ГБ памяти, дискретная видеокарта.',
    description: 'Мощный ноутбук для игр и монтажа видео. Экран с высокой частотой обновления, продуманное охлаждение и подсветка клавиатуры.',
    specs: [['Экран', '16" IPS, 165 Гц'], ['Процессор', '12 ядер, до 5,0 ГГц'], ['Видеокарта', 'Дискретная, 8 ГБ'], ['Память', '32 ГБ ОЗУ, SSD 1 ТБ'], ['Вес', '2,3 кг']],
  },
  {
    id: 'studio-pro', title: 'Наушники Studio Pro', category: 'Наушники',
    price: 7990, discountPercent: 0, rating: 4.4, isAvailable: false, badge: '',
    short: 'Накладные, глубокий бас, до 40 часов работы.',
    description: 'Накладные закрытые наушники с глубоким басом и мягкими амбушюрами. Складная конструкция удобна в дороге.',
    specs: [['Тип', 'Накладные, закрытые'], ['Подключение', 'Bluetooth 5.2 и кабель 3,5 мм'], ['Время работы', 'до 40 часов'], ['Вес', '260 г']],
  },
  {
    id: 'boom-mini', title: 'Колонка Boom Mini', category: 'Аксессуары',
    price: 3990, discountPercent: 0, rating: 4.5, isAvailable: true, badge: '',
    short: 'Портативная, 10 Вт, защита от воды IP67.',
    description: 'Компактная портативная колонка с чистым звуком. Не боится воды и пыли, её удобно брать на пикник и в поездки.',
    specs: [['Мощность', '10 Вт'], ['Подключение', 'Bluetooth 5.0'], ['Время работы', 'до 12 часов'], ['Защита', 'IP67'], ['Вес', '420 г']],
  },
  {
    id: 'pulse-2', title: 'Умные часы Pulse 2', category: 'Аксессуары',
    price: 8990, discountPercent: 15, rating: 4.8, isAvailable: true, badge: 'new',
    short: 'AMOLED-экран, GPS, пульс и до 14 дней без зарядки.',
    description: 'Умные часы с ярким экраном, GPS и датчиком пульса. Следят за сном и тренировками, показывают уведомления с телефона.',
    specs: [['Экран', 'AMOLED 1,43"'], ['Датчики', 'Пульс, кислород в крови, GPS'], ['Время работы', 'до 14 дней'], ['Защита', '5 АТМ'], ['Совместимость', 'Android и iOS']],
  },
  {
    id: 'charge-20000', title: 'Power Bank Charge 20000', category: 'Аксессуары',
    price: 2990, discountPercent: 20, rating: 4.6, isAvailable: true, badge: 'sale',
    short: '20 000 мА·ч, до 65 Вт, заряжает даже ноутбук.',
    description: 'Внешний аккумулятор для смартфона, планшета и даже ноутбука. Два порта USB-C и индикатор оставшегося заряда.',
    specs: [['Ёмкость', '20 000 мА·ч'], ['Мощность', 'до 65 Вт'], ['Порты', '2 × USB-C, 1 × USB-A'], ['Вес', '430 г']],
  },
  {
    id: 'nova-pro-max', title: 'Смартфон Nova Pro Max', category: 'Смартфоны',
    price: 59990, discountPercent: 0, rating: 4.9, isAvailable: true, badge: 'hit',
    short: 'AMOLED 6,9", 256 ГБ памяти, камера 200 Мп.',
    description: 'Флагманский смартфон с большим экраном и мощной камерой. Отлично снимает в темноте и справляется с самыми тяжёлыми играми.',
    specs: [['Экран', 'AMOLED 6,9", 120 Гц'], ['Память', '12 ГБ ОЗУ + 256 ГБ'], ['Камера', '200 + 50 + 12 Мп'], ['Аккумулятор', '5500 мА·ч, зарядка 100 Вт'], ['Вес', '218 г']],
  },
  {
    id: 'slim-air-13', title: 'Ноутбук Slim Air 13', category: 'Ноутбуки',
    price: 64990, discountPercent: 0, rating: 4.7, isAvailable: true, badge: '',
    short: '13,3" OLED, 16 ГБ памяти, до 18 часов без розетки.',
    description: 'Тонкий и лёгкий ноутбук для поездок. Работает без розетки целый день и помещается в любую сумку.',
    specs: [['Экран', '13,3" OLED, 2560×1600'], ['Процессор', '8 ядер, энергоэффективный'], ['Память', '16 ГБ ОЗУ, SSD 512 ГБ'], ['Аккумулятор', 'до 18 часов'], ['Вес', '1,1 кг']],
  },
  {
    id: 'tiny-buds', title: 'Наушники Tiny Buds', category: 'Наушники',
    price: 2990, discountPercent: 0, rating: 4.1, isAvailable: false, badge: '',
    short: 'Компактные вкладыши, до 24 часов с кейсом.',
    description: 'Маленькие беспроводные вкладыши в компактном кейсе. Удобно носить в кармане, хватает на день прогулок и звонков.',
    specs: [['Тип', 'Вкладыши, TWS'], ['Подключение', 'Bluetooth 5.1'], ['Время работы', '6 ч, с кейсом до 24 ч'], ['Защита', 'IPX5']],
  },
  {
    id: 'case-nova-x5', title: 'Чехол-книжка для Nova X5', category: 'Аксессуары',
    price: 990, discountPercent: 0, rating: 4.2, isAvailable: true, badge: '',
    short: 'Экокожа, кармашек для карты, подставка.',
    description: 'Чехол из экокожи защищает экран и корпус. Внутри есть кармашек для карты, а подставка помогает смотреть видео.',
    specs: [['Совместимость', 'Смартфон Nova X5'], ['Материал', 'Экокожа, поликарбонат'], ['Особенности', 'Кармашек для карты, подставка']],
  },
  {
    id: 'glide-mouse', title: 'Мышь Glide', category: 'Аксессуары',
    price: 1490, discountPercent: 0, rating: 4.4, isAvailable: true, badge: 'new',
    short: 'Тихая беспроводная мышь, радиоканал и Bluetooth.',
    description: 'Тихая беспроводная мышь, которая подключается по радиоканалу или Bluetooth. Удобно лежит в руке и работает от одной батарейки несколько месяцев.',
    specs: [['Подключение', '2,4 ГГц и Bluetooth'], ['Разрешение', 'до 3200 DPI'], ['Питание', '1 × AA, до 9 месяцев'], ['Вес', '82 г']],
  },
  {
    id: 'tab-10', title: 'Планшет Tab 10', category: 'Планшеты',
    price: 17990, discountPercent: 0, rating: 4.6, isAvailable: true, badge: 'hit',
    short: 'IPS 10,4", четыре динамика, 7500 мА·ч.',
    description: 'Планшет для чтения, видео и учёбы. Яркий экран, четыре динамика и аккумулятор, которого хватает на целый день.',
    specs: [['Экран', 'IPS 10,4", 2000×1200'], ['Память', '4 ГБ ОЗУ + 64 ГБ'], ['Аккумулятор', '7500 мА·ч'], ['Звук', '4 динамика'], ['Вес', '465 г']],
  },
];

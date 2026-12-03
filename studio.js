// Edit the identity, contact channels and project order here. The first work is featured.
globalThis.NORTHLINE = {
  name: 'Northline Design',
  palette: { ink: '#111B24', ivory: '#F5F2EA', champagne: '#D8BC89', jade: '#82AA9D' },
  logo: {
    viewBox: '0 0 100 100',
    // Two closed contours share a vertical optical axis at x = 50.
    contours: [
      [[6,83],[6,17],[25,17],[48,41],[48,66],[25,42],[25,83]],
      [[52,34],[75,58],[75,17],[94,17],[94,83],[75,83],[52,59]]
    ]
  },
  contact: { channel: 'WhatsApp', url: 'https://wa.me/79069437839', email: 'eswayzer1345@gmail.com', telegram: 'northline_design' },
  phrases: [
    'Создаём сайты и пространства в 3D.',
    'От эскиза к свету и фактуре.',
    'Ваш продукт можно рассмотреть в деталях.'
  ],
  projects: [
    {
      slug: 'forma-privee', name: 'Forma Privée', category: 'Цифровой лукбук',
      caption: 'Двенадцать силуэтов от эскиза до примерки.',
      task: 'Показать коллекцию ателье так, чтобы посетитель мог рассмотреть ткань и посадку, а затем выбрать модель для примерки.',
      role: 'Дизайн и разработка цифрового лукбука.',
      solution: 'Мы собрали женскую и мужскую линии в одной коллекции. В каждой карточке эскиз соседствует с готовым образом. Фотолента и подборки показывают, как вещи сочетаются между собой.',
      result: 'В лукбуке двенадцать силуэтов. Из карточки можно открыть демозапрос в WhatsApp с названием выбранной модели.',
      url: 'https://eswayzer1345-stack.github.io/northline-digital/projects/forma-privee/index.html',
      linkLabel: 'Открыть лукбук',
      images: [
        ['assets/forma-cover.webp','Винное атласное платье в свете ателье'],
        ['assets/forma-sketch.jpg','Эскиз атласного платья'],
        ['assets/forma-wool.webp','Шерстяной жакет из коллекции']
      ]
    },
    {
      slug: 'maison-moka', name: 'Maison Moka', category: 'Сайт кофейни',
      caption: 'Кофейная карта и выбор столика для визита.',
      task: 'Передать атмосферу камерного кофейного салона и соединить выбор напитка с планированием визита.',
      role: 'Дизайн и разработка сайта кофейного салона.',
      solution: 'Тонкий фарфор, тёмное дерево и крупные планы задают характер сайта. Кофейная карта разбита на шесть категорий, а зерно на первом экране можно повернуть.',
      result: 'Посетитель может изучить меню, выбрать дату, время и число гостей и посмотреть образец заявки в демонстрационной форме.',
      url: 'https://eswayzer1345-stack.github.io/northline-digital/projects/maison-moka/index.html',
      linkLabel: 'Открыть сайт кофейни',
      images: [
        ['assets/moka-salon.jpg','Эспрессо в фарфоре с монограммой Maison Moka'],
        ['assets/moka-bean.png','Кофейное зерно с первого экрана сайта']
      ]
    },
    {
      slug: 'boutique', name: 'Бутик 62 м²', category: '3D-визуализация',
      caption: 'Пространство бутика в камне, ткани и тёплом свете.',
      task: 'Показать планировку камерного бутика, расстановку мебели и отделку с точки зрения посетителя.',
      role: 'Концепция интерьера, планировка и 3D-визуализация.',
      solution: 'От входа взгляд идёт к торговому острову из травертина. За открытой коллекцией расположены примерочные. Серию общих ракурсов дополняют крупные планы отделки и подсветки.',
      result: 'Страница объединяет планировку 62 м², галерею ракурсов и отдельную презентацию одного комплекта мебели в интерьере.',
      url: 'https://eswayzer1345-stack.github.io/northline-digital/projects/boutique-interior/index.html',
      linkLabel: 'Посмотреть визуализацию',
      images: [
        ['assets/boutique-entrance.jpg','Вид от входа на остров из травертина'],
        ['assets/boutique-hall.jpg','Обратный ракурс торгового зала'],
        ['assets/boutique-stone.jpg','Фактура камня на торговом острове']
      ]
    }
  ]
};

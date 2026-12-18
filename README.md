# КАНАТ · Biamino Lab

[**Открыть станцию**](https://amanboronbaev.github.io/LLMfight/)　[Кинопролёт](https://amanboronbaev.github.io/LLMfight/#tour)　[Видео · 38 с](https://amanboronbaev.github.io/LLMfight/media/KANAT.mp4)　[Сравнить 22 моста](https://amanboronbaev.github.io/LLMfight/research/)

[![Деревянная станция на скальном уступе в Тянь-Шане](assets/kanat.jpg)](https://amanboronbaev.github.io/LLMfight/)

**One benchmark, one collaboration.** First we gave 21 Devin runs and an independent Codex run the same architectural brief. Then six models shared a coordinate system and built one working 3D scene. [Explore the station](https://amanboronbaev.github.io/LLMfight/) or [inspect the experiment](research/README.md). All geometry is generated locally in the browser.

## Сначала собери станцию. Потом садись в кабину.

Верхняя станция стоит на краю скалы. От перрона до долины по канату 313,64 м. На маршруте три промежуточные опоры, перепад высот 108 м. Внизу за стеклом открывается озеро.

| Режим | Что попробовать |
| --- | --- |
| [Сборка](https://amanboronbaev.github.io/LLMfight/#build) | Разнеси слои, выбери фундамент и запусти монтаж. Выноски показывают расстояния между крайними осями пилонов и размеры подиума. |
| [Перрон](https://amanboronbaev.github.io/LLMfight/#walk) | Пройди до посадки с помощью WASD, стрелок или джойстика. Кнопка «Пройти в кабину» или клавиша E проведёт через ворота. |
| [Поездка](https://amanboronbaev.github.io/LLMfight/#ride) | Переключайся между кабиной и наружными камерами, меняй направление. Пробел ставит движение на паузу. |
| [Вечер](https://amanboronbaev.github.io/LLMfight/?light=night) | Рассмотри свет в галереях, подсветку ограждений и привода. Звук включается отдельно. |

**Детали конструкции.** Открой [вращающийся привод](https://amanboronbaev.github.io/LLMfight/?detail=4#build) и переключай этапы монтажа. Для каждого подготовлен свой ракурс. На линии нажми номер кабины над высотой. Положение на трассе и выбранная камера сохранятся при смене салона.

Вращай сцену зажатой кнопкой мыши, приближай колёсиком. Правая кнопка мыши или два пальца сдвигают кадр. Перетаскивай изображение из кабины, чтобы осмотреться. В «О проекте» можно изменить скорость в расчёте времени в пути. На большом экране значок камеры сохраняет PNG без интерфейса.

| Монтаж | Перрон |
| --- | --- |
| [![Слои станции](assets/layers.jpg)](https://amanboronbaev.github.io/LLMfight/#build) | [![Посадка](assets/platform.jpg)](https://amanboronbaev.github.io/LLMfight/#walk) |
| **Долина** | **Синий час** |
| [![Поездка над долиной](assets/flight.jpg)](https://amanboronbaev.github.io/LLMfight/#ride) | [![Освещение станции](assets/evening.jpg)](https://amanboronbaev.github.io/LLMfight/?light=night) |

## Как разделили работу

| Участник | Вклад |
| --- | --- |
| GPT-6.3 Astra · Codex | [Верхняя станция](src/station.js), [нижняя станция](src/lodge.js), [ландшафт](src/terrain.js), [кабины 02 и 03](src/cabin2.js), камеры, интерфейс, звук, интеграция и проверка |
| Claude Opus 5.5 Max · Devin | [Кабина 01, двери и подвес](src/cabin.js) |
| Gemini 4 Neon XHigh · Devin | [Фундамент, подиум, перрон и ограждения](src/deck.js) |
| Gemini 4 Hydrogen XHigh · Devin | [Опоры, ролики и площадки обслуживания](src/tower.js) |
| Claude Fable 5.2 High · Devin | [Возвратное колесо и механика верхней станции](src/drive.js) |
| Kimi K3.1 Pro Max · Devin | [Профиль каната и вычисление длины](src/travel.js) |

Работали с нуля для [Biamino](https://biamino.tech/). У каждой части был свой исполнитель. После сборки мы согласовали зазоры, радиус троса, движение дверей, камеры и маркировку. В [описании сцены](docs/scene.md) есть система координат, соглашения и формулы. [Исходные задания](docs/briefs.md) показывают, что видели исполнители в Devin.

## АРКА 48 · открытый эксперимент

[Галерея](https://amanboronbaev.github.io/LLMfight/research/) позволяет поставить рядом две сцены, скрыть имена и одновременно разобрать мосты по стадиям. В [архиве](research/) собраны 22 самостоятельных реализации, 286 снимков, [единое задание](research/prompt.txt), [измерения и оценки](research/results.json), дополнительные задания и [методика](research/README.md). В двух запусках участвовала одна и та же Astra на разных платформах. Оценки относятся к конкретным работам и включают субъективное суждение.

## Локальный запуск

Открой файл `index.html` в современном браузере с WebGL 2. Библиотеки, шрифт, звук и материалы доступны локально. При отсутствии WebGL можно листать шесть видов проекта. Также можно раздать весь каталог через статический сервер.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Открой [localhost:8080](http://localhost:8080/). Параметр `?quality=low` включает облегчённый рельеф и снижает разрешение теней. Для автономной копии станции в одном файле используй `python3 tools/pack.py KANAT.html`.

### Проверки

```sh
node tests/route.cjs
node research/verify.cjs
```

Для проверки режимов, посадки и сенсорного управления пригодятся Chrome и Playwright. Если Chrome установлен в другую папку, укажи путь в переменной окружения `CHROME_PATH`. Для аппаратного OpenGL под Linux с X11 можно задать `ANGLE_GL=1`.

```sh
npm ci --prefix research
node tests/geometry.cjs
node tests/viewer.cjs
```

Сцена вымышленная. Размеры, свет, высоты и ускоренный проезд нужны для архитектурной демонстрации. Для строительства потребуются изыскания, расчёты конструкций, динамики, эвакуации и проверка специалистами.

## Лицензии

Оригинальный код проекта распространяется на условиях [MIT](LICENSE). В репозитории включены условия [Three.js и OrbitControls](assets/LICENSE-Three.txt) и [Onest](assets/OFL-Onest.txt). Лицензия IBM Plex встроена в галерею. Права на названия и знаки сохраняются у их владельцев.

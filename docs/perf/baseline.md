# GoChess — perf-замеры (VISUAL_PERF_AUDIT.md)

## До (волна 0, 2026-12-18)

Сборка: `npm run build` на `master` (`e311605a`) + незакоммиченная шлифовка визуала.

### JS-чанки (dist/assets)

| Чанк | Размер | gzip |
|---|---|---|
| `vendor` (весь `node_modules`) | 752,65 КБ | 195,38 КБ |
| `index` | 51,56 КБ | 17,14 КБ |
| `GamePage` | 49,85 КБ | 15,88 КБ |
| `SpellLocalPage` | 18,30 КБ | 6,19 КБ |
| `engine` | 17,46 КБ | 5,48 КБ |
| `spell` | 19,29 КБ | 5,46 КБ |

Предупреждение Vite: чанк `vendor` больше 500 КБ.

### `public/` — папки и файлы больше 50 КБ

| Путь | Размер |
|---|---|
| `public/` всего по папкам: `engine` 556 КБ, `sounds` 828 КБ, `logo` 144 КБ, `pieces` 300 КБ, `emojis` 288 КБ, `icons` 212 КБ, `effects` 24 КБ | — |
| `public/engine/fog.svg` | 554 КБ (567 733 байт) |
| `public/logo/gochess_wordmark_dark.svg` | 112 КБ (115 030 байт) |
| `public/sounds/hegrenade-1.wav` | 70 КБ (72 2xx байта, 22050 Гц 8-бит, 3,26 с) |
| `public/sounds/queen-first-move-2.mp3` | 169 КБ — не используется в `src/` |
| `public/sounds/defeat-1.mp3` | 72 КБ — не используется в `src/` |
| `public/icons/icon-512.png` | 185 КБ (PWA-иконка, нужна `manifest.json`) |

Аудио при старте (`soundManager`, `preload='auto'`): select, modal, move×4,
capture×2, check×3, checkmate, promote×2, blast — суммарно ≈ 330 КБ.

Прочее из аудита подтверждено по коду: туман — `background-size: 1200%` +
CSS-`filter` в каждой клетке (`CustomSquare`) и в `BoardPreview`; в
`SpellLocalPage` hover уходит в стейт страницы всегда, а в `GamePage` —
только при выбранном заклинании; шрифт `Press Start 2P` — Google Fonts;
`'#accent-brand'` в `MagicVFX.COLORS.confetti` невалиден, а кейс `confetti`
в `spawnParticles` отсутствует (тип объявлен, частицы не создаются).
Глобальный `prefers-reduced-motion` в `index.css` уже есть (правило на все
анимации/переходы), но анимации `animate-pulse`/`animate-bounce*` явно не
отключены.

## После (волны 1–4, 2026-12-18)

### JS-чанки (dist/assets)

| Чанк | До | После | gzip |
|---|---|---|---|
| `firebase` | — (внутри общего `vendor`) | 480,70 КБ | 112,16 КБ |
| `react` (+ react-dom, router, zustand, scheduler, use-sync-external-store) | — | 170,93 КБ | 55,68 КБ |
| `chessboard` (react-chessboard + react-dnd) | — | 96,99 КБ | 26,49 КБ |
| `vendor` (остаток: idb и мелочи) | 752,65 КБ (весь `node_modules`) | 3,05 КБ | 1,23 КБ |
| `index` | 51,56 КБ | ≈53 КБ | ≈17 КБ |
| `GamePage` | 49,85 КБ | ≈52 КБ | ≈16 КБ |
| `SpellLocalPage` | 18,30 КБ | ≈19 КБ | ≈6 КБ |

Circular-chunk предупреждений нет, предупреждения Vite «чанок больше 500 КБ»
нет. Единый лимит ~450 КБ не выдержан только у `firebase` (480 КБ): попытка
разделить `@firebase/auth`/`@firebase/firestore` дала circular warnings
между чанками (`firebase-auth <-> firebase`, `firebase <-> firebase-firestore`) —
откачено сознательно, риск инициализации SDK дороже выигрыша.

**Firebase по-прежнему грузится синхронно с лобби:** `App.tsx` статически
импортирует `LobbyPage`, а та и `useAuth` импортируют `lib/firebase`.
Разбивка чанков улучшает только кэширование между деплоями. Отложить загрузку
Firebase можно отдельной задачей (ленивый импорт в хуках авторизации /
ленивый `LobbyPage`), в этом аудите по ТЗ не трогали.

### Ассеты

| Метрика | До | После |
|---|---|---|
| Туман | `fog.svg` 567 733 байт + CSS-`filter` на 64 клетках | `fog.png` 2 281 байт (400×400, grayscale/contrast/brightness запечены), без фильтра; слой в DOM только при `visibleSquares !== null` |
| Логотип | `gochess_wordmark_dark.svg` 115 030 байт (1904 rect) | 1 049 байт (44 пути, слияние rect по строкам/столбцам; растеризация пиксель-в-пиксель совпадает с оригиналом) |
| Взрыв | `hegrenade-1.wav` ≈72 КБ при старте | `hegrenade-1.mp3` 16 837 байт (40 кбит/с) |
| Аудио на первой загрузке | ≈330 КБ (`preload='auto'` всех вариантов) | 0 КБ: элементы создаются при первом `play()` события |
| `public/sounds/` | 828 КБ | 300 КБ |
| Внешние запросы шрифтов | 2 домена Google | 0: `Press Start 2P` локально, latin 4 704 + cyrillic 2 656 байт woff2 |
| Рендеры `SpellLocalPage` при наведении без заклинания | на каждую клетку | 0 (hover-пропы только при `activeSpell`, как в `GamePage`) |

Удалены из `public/sounds/` как неиспользуемые (grep по `src/` — ни одного
ссылки, пути строит только `soundManager`): `1move.mp3.wav`, `buttonclick.wav`,
`buttonclickrelease.wav`, `buttonrollover.wav`, `capture-ranged-1.mp3`,
`capture-ranged-2.mp3`, `defeat-1.mp3`, `queen-first-move-1.mp3`,
`queen-first-move-2.mp3`, `win-black-1.mp3`, `win-white-1.mp3`, `README.md`,
старый `hegrenade-1.wav` (заменён mp3). Остались ровно 15 файлов из
`SOUND_FILES`. Флагшток: `gameStart`/`gameEnd`/`promote` в менеджере есть,
но `play()` для `promote` сейчас никто не вызывает — с ленивой загрузкой это
бесплатно.

### VFX и движение

- `MagicVFX`: невалидный `'#accent-brand'` заменён на значение CSS-переменной
  `--accent-brand` через `getComputedStyle` (один раз, с кэшем); кейс
  `confetti` в `spawnParticles` теперь существует (раньше тип был объявлен,
  но частиц не создавал); потолок живых частиц — 400.
- `PixelConfetti`: отрисовка без `save/translate/rotate/restore` — `fillRect`
  по целым координатам, группировка по цвету; число частиц прежнее
  (350 desktop / 150 mobile).
- `prefers-reduced-motion`: существовавшее правило «всё в 0.01 мс» +
  явное отключение `.animate-pulse` / `.animate-bounce` / `.animate-bounce-subtle`.
- Тень фигур: одна CSS-переменная `--piece-shadow`; при перетаскивании фигуры
  и на время анимации хода (`animationDuration` после смены позиции) тень
  отключается, в покое — без изменений. Полное удаление тени не делалось —
  это часть стиля, нужно решение владельца.
- `<img>` лобби и хабов (Arcade/Ichi/Offline/Online): `decoding="async"`
  везде, `loading="lazy"` у карточек ниже шапки. Фигуры на доске не тронуты.

### Тени и блюр — список для решения владельца (L3, НЕ меняли)

Сейчас 20 мест по `src/` (`shadow-xl`, `shadow-2xl`, `shadow-[…]`, `backdrop-blur`):

- `src/components/Modal.tsx:33` — `backdrop-blur-[2px]`, `:39` — `shadow-[0_20px_50px_rgba(0,0,0,0.5)]`
- `src/components/board/SpellInfoPanel.tsx:84` — `shadow-xl`
- `src/components/UserMenu.tsx:39` — `shadow-2xl`
- `src/components/PromotionPicker.tsx:25` — `shadow-2xl shadow-black/80`
- `src/pages/SpellLocalPage.tsx:585`, `src/pages/GamePage.tsx:818` — `shadow-2xl shadow-black/80` (пикер берсерка)
- `src/pages/GamePage.tsx:893` — `shadow-xl` (плашка конца игры), `:920` — `shadow-[0_0_20px_…]`
- `src/pages/SettingsPage.tsx:189,224` — `hover:shadow-[0_8px_16px_…]`
- `src/components/board/ChessTimer.tsx:93` — `shadow-[0_0_15px_…]` (подсветка активного цвета)
- Остальное — точечные свечения (`LoadingScreen`, `ColorPickerModal`, бейдж в `LobbyPage` и т.п.)

По аудиту эти места не правили: сначала решение владельца, какие тени
оставляем как акценты, а какие убираем ради плоского пиксельного стиля.

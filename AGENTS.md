# Правила проекта: кабинет покупателя

Краткий свод для агента. Подробности: `.cursor/rules/`.

## Контекст

- Фронтенд-прототип кабинета покупателя: дашборд заявок и карточка заявки. Демо публикуется на GitHub Pages, шаги — в `README.md`.
- `materials/` — исходник задания. Приложение читает `public/orders.json` и `public/invoices/`. Отдельного генератора учебного JSON нет.
- Обработка: `received` → `matching` → `offer_ready` → `shipping` → `completed`. Если не найдена ни одна позиция — `cancelled` (`nothing_found`). Покупатель может отказаться от неоплаченной заявки в `received` / `matching` / `offer_ready`: `cancelled` (`buyer_rejection`). Оплата: `unpaid` | `paid`.
- Статус позиции: `awaiting` | `pending` | `matched` | `unavailable` | `clarification`. Замечание к подобранной позиции неоплаченного `offer_ready` ставит `clarification` и возвращает заявку в `matching`. Пока есть `clarification`, заявка остаётся в `matching`. `unavailable` — исход поставщика, не замечание.
- Учебные номера и суммы: `.cursor/rules/context.mdc`.

## Workflow

- SOLID, DRY, KISS. Менять только то, что нужно для задачи.
- Коммит и merge — после явного одобрения пользователя.
- `README.md`, `AGENTS.md`, `.cursor/rules/` и `materials/brief.md` менять после одобрения пользователя.
- После цепочки изменений дать: архитектурные решения, примеры как это работает, что проверить.
- Windows PowerShell: разделять команды через `;`. Пример: `npm test; npm run build`.
- Перед коммитом и проверкой репозитория смотреть дубли констант через `npm run check:constants`.
- Тип `any` запрещён, кроме особого случая с комментарием `allow-any:`. Проверка: `npm run check:types`.

## Архитектура

- Страницы и компоненты получают данные через `OrderRepository`. Загрузка дашборда и карточки — `useDashboardOrders` и `useOrderCard`. Прямой `fetch` в UI запрещён. Pinia не нужен.
- `listOrders({ page, pageSize, sort, dir })` возвращает страницу списка. `PAGE_SIZE = 5`. `getOrderStats()` считает KPI и первую неоплаченную готовую заявку по всем заявкам. `getInvoiceFile(orderNumber)` отдаёт PDF. `rejectOrder(number)` и `remarkItems(number, itemIds)` меняют заявку через репозиторий.
- `createOrderRepository()`: без `VITE_API_BASE_URL` — `MockOrderAdapter` (`public/orders.json`, правки в памяти); с URL — `HttpOrderAdapter`.
- Статусы: `src/domain/statusSets.ts`. История и шкала: `statusHistory.ts`. Отказ и замечания: `orderActions.ts`. `status.ts` реэкспортирует публичный набор. Подписи статусов остаются в домене; остальные фразы кабинета — в `src/constants/` и `src/ui/`.
- Домен (`src/domain`) не зависит от Vue и не собирает предложения кабинета. Поток: JSON → Zod → `mapOrder.ts` → домен → `src/ui/orderView.ts` → страница.
- Транспортные DTO: `src/data/dto/`, Zod-схемы рядом с DTO. Внешний JSON сначала `unknown`, затем Zod; без `as OrderDto` / `as T`. Инварианты: неотрицательные копейки, положительное целое количество, сумма строки, ISO-дата, `cancelReason` у `cancelled`.
- Доменные `Order` и `OrderItem` — discriminated unions с `readonly` полями. Деньги — бренд `Kopecks`. `statusHistory` хранится в модели и в UI не показывается.
- Устаревший ответ загрузки, отказа и замечания отбрасывается. Ошибка страницы или действия не снимает уже показанные данные. Clamp страницы сам догружает допустимый список.
- `remarkItems` принимает `readonly number[]`. `check:types` ищет `any` через AST. `check:constants` смотрит и `.vue`.
- Стили: общий `src/style.css` и `scoped` + `:deep()` в компонентах. Глобальный CSS Vuetify оптом не переписывать.
- Query списка: `page`, `sort`, `dir`. Возврат с карточки читает `sessionStorage` `product-cabinet.listQuery`. Неизвестный путь — маршрут 404.
- Если функция принимает много параметров, передавать их объектом. Исключения: пропсы Vue, методы репозитория с доменным объектом или одним идентификатором, функции с одним-двумя аргументами.
- Пользовательские строки интерфейса хранятся в `src/constants/` по блокам экрана. Подписи статусов остаются в домене.
- Функции отображения делятся по смыслу в `src/ui/`.
- Исчерпывающий `switch` закрывать через `assertNever`.
- `npm run check:constants` и `npm run check:types` входят в `npm test` и `npm run build`.
- Strict: `strict`, `noImplicitAny`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. `check:types` также смотрит `verbatimModuleSyntax` и `isolatedModules`, если флаги есть в resolved-конфиге.
- Export: в TS-модуле один `export { }`. `.vue` и тесты из этого правила исключены.
- Vue 3 + Vuetify 4. Hash-роутер (`createWebHashHistory`), Vite `base: './'`. Цвета — из темы / CSS-переменных. Сценарные хуки тестов — `data-testid`.
- Тесты: Vitest + Vue Test Utils + плагин `vuetify`. Команда: `npm test`.

## Бизнес и отображение

- Обработка и оплата — разные статусы.
- Деньги хранятся в копейках как `Kopecks` и показываются через `formatRubFromKopecks`.
- Итог заявки включает только позиции с ценой. Если подбор ещё идёт, итог предварительный.
- Позиция без подбора, `unavailable` и `clarification` показываются без цены, не бесплатны и не входят в итог.
- Частичное предложение допустимо: `offer_ready` при хотя бы одной найденной позиции, даже если остальные `unavailable`.
- Неоплаченное `offer_ready` имеет `paymentDueAt`. Покупатель видит срок оплаты; после него цены могут измениться.
- Счёт скачивается, когда у заявки задан `invoice`. В счёт входят только найденные позиции.
- Отказ от заявки подтверждается диалогом. Позиции на карточке — компактные панели раскрытия.
- После замечания заявка возвращается в `matching`, счёт снимается. Автоотмена `nothing_found` после замечаний не выполняется.

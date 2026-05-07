# Команды

## 🛠️ Конструктор сервера

| Команда | Описание |
|---|---|
| `/setup wizard` | Интерактивный мастер настройки |
| `/setup apply <preset> [wipe]` | Применить пресет |
| `/setup preview <preset>` | Превью того, что будет создано |
| `/setup status` | Активный пресет на сервере |
| `/setup undo` | Подсказка по откату через `/backup` |

## 🎨 Пресеты

| Команда | Описание |
|---|---|
| `/preset list` | Все пресеты (встроенные + кастомные) |
| `/preset info <name>` | Детали пресета |
| `/preset save <name> <description>` | Сохранить текущий сервер как пресет |
| `/preset export <name>` | Выгрузить JSON |
| `/preset import <file>` | Загрузить из аттача |
| `/preset delete <name>` | Удалить кастомный пресет |

## 💾 Бэкапы

| Команда | Описание |
|---|---|
| `/backup create [name]` | Snapshot структуры |
| `/backup list` | Список snapshot'ов |
| `/backup restore <id>` | Просмотр snapshot для ручного восстановления |
| `/backup delete <id>` | Удалить |

## 🛡️ Внутренние гильдии

| Команда | Описание |
|---|---|
| `/guild create <name> <color> <emoji>` | Создать гильдию (5000 💰) |
| `/guild invite <user>` | Пригласить (только лидер) |
| `/guild kick <user>` | Исключить (только лидер) |
| `/guild leave` | Покинуть гильдию |
| `/guild info [name]` | Информация |
| `/guild list` | Все гильдии |
| `/guild deposit <amount>` | Внести в казну |
| `/guild upgrade` | Прокачать уровень |
| `/guild disband` | Распустить (только лидер) |

## 👮 Модерация

| Команда | Описание |
|---|---|
| `/mod ban <user> [reason] [delete_days]` | Бан |
| `/mod kick <user> [reason]` | Кик |
| `/mod timeout <user> <duration> [reason]` | Тайм-аут |
| `/mod warn <user> [reason]` | Варн (3 = автобан) |
| `/mod warns <user>` | Список варнов |
| `/mod unwarn <user> <id>` | Снять варн |
| `/mod purge <count> [user]` | Удалить N сообщений |
| `/mod lock` / `/mod unlock` | Блокировка канала |
| `/mod slowmode <seconds>` | Slowmode |
| `/mod nick <user> <nickname>` | Сменить ник |

## 🔐 Автомод

| Команда | Описание |
|---|---|
| `/automod antispam <enabled> [threshold]` | Антиспам |
| `/automod antiinvite <enabled>` | Anti-invite |
| `/automod antilink <enabled>` | Anti-link |
| `/automod blockword add <word>` | Добавить запрещённое слово |
| `/automod blockword remove <word>` | Удалить |
| `/automod blockword list` | Показать список |

## 💰 Экономика

| Команда | Описание |
|---|---|
| `/eco balance [user]` | Баланс |
| `/eco daily` | Ежедневная награда |
| `/eco weekly` | Еженедельная |
| `/eco work` | Работа |
| `/eco rob <user>` | Ограбление (50/50) |
| `/eco gamble <amount>` | Рулетка (45% win) |
| `/eco transfer <user> <amount>` | Перевод |
| `/eco leaderboard` | Топ |

## 📈 Уровни

| Команда | Описание |
|---|---|
| `/level rank [user]` | Карточка уровня |
| `/level leaderboard` | Топ |
| `/level rewards` | Роли-награды |
| `/level addreward <level> <role>` | (admin) Привязать роль |
| `/level setxp <user> <xp>` | (admin) Установить XP |

## 🎭 Роли

| Команда | Описание |
|---|---|
| `/role create <name> [color]` | Создать роль |
| `/role delete <role>` | Удалить |
| `/role rename <role> <name>` | Переименовать |
| `/role color <role> <hex>` | Сменить цвет |
| `/role add <user> <role>` | Выдать |
| `/role remove <user> <role>` | Снять |
| `/role autorole [role]` | Роль при входе |

## 🔊 Voice

| Команда | Описание |
|---|---|
| `/voice tempvoice setup <category> <trigger>` | Настройка tempvoice |
| `/voice limit <count>` | Лимит своей tempvoice |
| `/voice rename <name>` | Переименовать |
| `/voice lock` | Закрыть свой канал |
| `/voice claim` | Забрать пустой |

## 🎉 Прочее

| Команда | Описание |
|---|---|
| `/giveaway start <prize> <duration> [winners]` | Розыгрыш |
| `/giveaway list` | Активные |
| `/event create <name> <date> <description> <location>` | Discord Scheduled Event |
| `/event list` | События |
| `/ticket setup <category>` | Панель тикетов |
| `/ticket close` | Закрыть тикет |
| `/embed send ...` | Отправить кастомный embed |

## 🛠️ Утилиты

| Команда | Описание |
|---|---|
| `/util userinfo [user]` | Инфо о пользователе |
| `/util serverinfo` | Инфо о сервере |
| `/util roleinfo <role>` | Инфо о роли |
| `/util avatar [user]` | Аватарка |
| `/util poll <question> <options>` | Опрос (`;` между вариантами) |
| `/util remind <duration> <message>` | Напоминание |
| `/stats server` | Сводка |
| `/stats user [user]` | Личная статистика |
| `/stats top messages\|channels` | Топы |

## 🎲 Fun

| Команда | Описание |
|---|---|
| `/fun 8ball <question>` | Магический шар |
| `/fun roll <NdM>` | Бросок кубиков |
| `/fun coinflip` | Монетка |
| `/fun quote` | Цитата |
| `/fun ship <user1> <user2>` | % совместимости |
| `/game rps <choice>` | RPS против бота |
| `/game tictactoe <opponent>` | Крестики-нолики |

## 🌟 Уникальные фичи

| Команда | Описание |
|---|---|
| `/quests today` | Дневные квесты |
| `/garden view` / `water` / `me` | Сад сервера |
| `/predict create / list / bet / resolve` | Predictions Market |
| `/birthday set / remove / list` | Дни рождения |
| `/wiki create / edit / view / list / search` | Серверная вики |
| `/quiet schedule / view` | Тихий час |
| `/masquerade enable / disable` | Маскарад (заготовка) |
| `/soundboard upload / list / remove` | Soundboard каталог |
| `/federation create / link / list` | Cross-server федерация |
| `/constitution propose / view / proposals` | Конституция |
| `/movie month` | Месячный отчёт-фильм |
| `/mirror me` | Зеркальный портрет |

## ⚙️ Конфиг

| Команда | Описание |
|---|---|
| `/config language <ru\|en>` | Сменить язык |
| `/config welcome channel/message/toggle` | Приветствие |
| `/config logs <channel>` | Канал логов |
| `/config view` | Текущие настройки |
| `/help [command]` | Справка |

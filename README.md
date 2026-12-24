# itstep-pb

Публичный репозиторий курса IT Step — Python Bootcamp. Материалы помогают
преподавателю проводить занятия, а студенту — изучать Python и практиковаться.

## Структура

- `AGENTS.md` — описание проекта и правила работы AI-агента.
- [Золотой стандарт страницы теории](design-prototype/gold-standard.html) — примеры оформления
  и интерактивных элементов. Сравните с [исходным Markdown](design-prototype/gold-standard.md).
  Для сборки HTML по меткам преподавателя используйте [ze-theory-html](.agents/skills/ze-theory-html/SKILL.md).
- `runtime/` — папка для общих стилей и скриптов HTML-материалов.
- [`lessons/`](lessons/README.md) — публичные репозитории уроков, подключаемые как Git-сабмодули.
  Папки уроков и вложенных сабмодулей сохраняют полные имена репозиториев.
  Например, в `itstep-pb-lesson-01-02` материалы и практика находятся в
  `itstep-pb-main-01-02`, а домашние задания — в `itstep-pb-hw-02`.
- [`groups/`](groups/README.md) — приватные репозитории групп, подключаемые как Git-сабмодули.
  Работы студентов, оценки и история обучения хранятся только в них.
- `docs/` — [план курса](docs/current-roadmap.md) и [схема репозитория](docs/excalidraw-scheme/pb-scheme.png).
  Зашифрованный `docs/syllabus.rar` предназначен только для преподавателей.

## Начало работы

```sh
git clone https://github.com/Zeyafix/itstep-pb.git
cd itstep-pb
git submodule update --init --recursive -- lessons
```

## Разработка

Задачи и решения по изменениям курса ведём в [GitHub Issues](https://github.com/Zeyafix/itstep-pb/issues).
Перед началом работы найдите подходящую задачу или создайте новую.

## License

This work is licensed under
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) — free for
non-commercial use, with adaptations distributed under the same license.
For commercial licensing, contact the author.

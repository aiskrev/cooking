# Връщане назад на 011_sync.sql

Обикновено не е нужно: предишната версия на сайта работи с базата и след миграцията. Ако все пак трябва, първо `node cms/cli.mjs backup`, после при спряна услуга:

```sql
DROP VIEW sync_touch;
DROP TRIGGER sync_fav_add; DROP TRIGGER sync_fav_del;
DROP TRIGGER sync_cook_add; DROP TRIGGER sync_cook_edit; DROP TRIGGER sync_note_edit; DROP TRIGGER sync_cook_del;
DROP TRIGGER sync_photo_add; DROP TRIGGER sync_photo_del;
DROP TRIGGER sync_list_add; DROP TRIGGER sync_list_edit;
DROP TABLE sync_devices; DROP TABLE sync_ops; DROP TABLE sync_objects; DROP TABLE sync_state;
DELETE FROM schema_migrations WHERE version = 11;
```

Любимите, дневникът, снимките и списъкът остават. Губят се само данните, които са единствено в новите таблици: менюто и последните стъпки в профила, колекциите от приложението, вторите версии на бележки и входовете на телефоните. Копията в браузърите и телефоните не се пипат.

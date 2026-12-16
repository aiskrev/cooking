// Изтрива записи от предишни версии на сайта, които вече не са нужни (виж `retired` в src/lib/consent/inventory.ts).
import { RETIRED_LOCAL_KEYS } from '../lib/consent/state';
try { for (const k of RETIRED_LOCAL_KEYS) localStorage.removeItem(k); } catch { /* без съхранение */ }

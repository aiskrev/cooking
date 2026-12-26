// Общи типове за съгласието и съхранението в браузъра. Виж docs/COOKIE-CONSENT-ARCHITECTURE.md.
export type CategoryId = 'necessary' | 'functional' | 'analytics' | 'marketing' | 'external-media';
export type OptionalCategoryId = Exclude<CategoryId, 'necessary'>;
/** Текст на двата езика */
export interface Text { bg: string; en: string }

/** Един запис в браузъра на посетителя (бисквитка или localStorage/sessionStorage/IndexedDB). */
export interface StorageItem {
  name: string;
  kind: 'cookie' | 'localStorage' | 'sessionStorage' | 'indexedDB';
  category: CategoryId;
  /** public – всички посетители; account – само с профил; admin – само за администраторите; infra – може да се зададе от Cloudflare пред сайта */
  scope: 'public' | 'account' | 'admin' | 'infra';
  provider: Text;
  purpose: Text;
  duration: Text;
  /** Кога се записва */
  when: Text;
  /** Записва се само при включена функция (src/lib/features.ts) и тогава се показва в политиката */
  feature?: 'ebag';
  /** Изпраща ли се към сървър */
  sent: boolean;
}

/** Услуга, която НЕ е необходима за работата на сайта и затова чака съгласие. */
export interface OptionalService {
  id: string;
  category: OptionalCategoryId;
  name: Text;
  provider: Text;
  purpose: Text;
  /** Достъп на трети лица и предаване извън ЕС/ЕИП */
  thirdParty: Text;
  privacyUrl?: string;
  /** Какво записва услугата в браузъра */
  storage: StorageItem[];
  /** Адреси на скриптовете, които се зареждат след съгласие (https:// или /път на същия сайт) */
  scripts: string[];
}

/** Услугата във вида, в който стига до браузъра */
export interface ClientService { id: string; category: OptionalCategoryId; scripts: string[]; cookies: string[]; local: string[]; session: string[] }

export interface ConsentRules {
  /** Версия на политиката: съществена промяна → ново питане */
  policy: string;
  /** Отпечатък на настроените услуги: нова или променена услуга → ново питане */
  services: string;
  categories: OptionalCategoryId[];
  maxAgeDays: number;
}
export interface ClientConfig extends ConsentRules { list: ClientService[] }

import type { ConfigContext, ExpoConfig } from 'expo/config';
import { AndroidConfig, withAndroidColors, withAndroidColorsNight, withAndroidStyles, withEntitlementsPlist } from 'expo/config-plugins';

const HOST = 'recipes.ai-commercestudio.com';
const VARIANTS = { development: { id: '.dev', name: ' (dev)' }, preview: { id: '.preview', name: ' (тест)' }, production: { id: '', name: '' } } as const;
const variant = (process.env.APP_VARIANT ?? 'development') as keyof typeof VARIANTS;
if (!VARIANTS[variant]) throw new Error(`APP_VARIANT: непознато „${variant}“`);
const v = VARIANTS[variant];
// Работно предложение; преди регистрация собственикът потвърждава идентификатора.
const id = `com.aicommercestudio.recipes${v.id}`;
const contentBase = process.env.CONTENT_BASE ?? `https://${HOST}`;
if (variant !== 'development' && !/^https:\/\//.test(contentBase) && process.env.ALLOW_TEST_CONTENT !== '1') throw new Error('Само https извън development.');
// Изданието за магазина чете само живия сайт: без локален адрес и без тестови данни, дори при изрично разрешение за проба.
if (variant === 'production' && (contentBase !== `https://${HOST}` || process.env.ALLOW_TEST_CONTENT)) throw new Error('production: само живият сайт, без тестово съдържание.');
const local = contentBase.startsWith('http://');
// Безплатният личен екип на Apple (Xcode Personal Team) не поддържа Associated Domains. Само за проба на собствен iPhone, само в development:
// всичко друго остава същото, а връзките от сайта към приложението в този вариант НЕ са проверими.
const personalTeam = process.env.IOS_PERSONAL_TEAM === '1';
if (personalTeam && variant !== 'development') throw new Error('IOS_PERSONAL_TEAM е само за development.');

// Известията са само местни: правото за отдалечени известия, което expo-notifications добавя, не се иска от Apple.
const withoutPush = (c: ExpoConfig): ExpoConfig => withEntitlementsPlist(c, (x) => { delete x.modResults['aps-environment']; return x; });

// Бутоните в системните въпроси на Android са в цвета на приложението, а не в зеленото по подразбиране.
const withAccent = (c: ExpoConfig): ExpoConfig => {
  const set = (value: string) => (x: any) => { x.modResults = AndroidConfig.Colors.assignColorValue(x.modResults, { name: 'accent', value }); return x; };
  const styled = withAndroidStyles(c, (x) => { x.modResults = AndroidConfig.Styles.assignStylesValue(x.modResults, { add: true, parent: AndroidConfig.Styles.getAppThemeGroup(), name: 'colorAccent', value: '@color/accent' }); return x; });
  return withAndroidColorsNight(withAndroidColors(styled, set('#772e38')), set('#d9aa79'));
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: `Модерна кухня${v.name}`, slug: 'cooking', version: '1.0.0', orientation: 'default', scheme: `modernkitchen${v.id.replace('.', '')}`,
  userInterfaceStyle: 'automatic', primaryColor: '#772e38', icon: './assets/icon.png', platforms: ['ios', 'android'],
  ios: {
    bundleIdentifier: id, buildNumber: '3', supportsTablet: false, associatedDomains: personalTeam ? [] : [`applinks:${HOST}`],
    infoPlist: { NSAppTransportSecurity: { NSAllowsArbitraryLoads: false, NSAllowsLocalNetworking: variant === 'development' }, ITSAppUsesNonExemptEncryption: false, CFBundleDevelopmentRegion: 'bg', CFBundleLocalizations: ['bg', 'en'], UISupportedInterfaceOrientations: ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'] },
    privacyManifests: {
      NSPrivacyTracking: false, NSPrivacyTrackingDomains: [],
      // Само при вход в профила: имейлът, номерът на профила и записите, които човекът е избрал да синхронизира.
      NSPrivacyCollectedDataTypes: ['EmailAddress', 'UserID', 'OtherUserContent'].map((x) => ({ NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${x}`, NSPrivacyCollectedDataTypeLinked: true, NSPrivacyCollectedDataTypeTracking: false, NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'] })),
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace', NSPrivacyAccessedAPITypeReasons: ['E174.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
      ],
    },
  },
  android: {
    package: id, versionCode: 3, allowBackup: false, predictiveBackGestureEnabled: false,
    adaptiveIcon: { foregroundImage: './assets/icon-foreground.png', monochromeImage: './assets/icon-monochrome.png', backgroundColor: '#150809' },
    permissions: ['android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS', 'android.permission.VIBRATE', 'android.permission.SCHEDULE_EXACT_ALARM'],
    blockedPermissions: ['android.permission.READ_EXTERNAL_STORAGE', 'android.permission.WRITE_EXTERNAL_STORAGE', 'android.permission.READ_MEDIA_IMAGES', 'android.permission.SYSTEM_ALERT_WINDOW', 'android.permission.USE_EXACT_ALARM', 'android.permission.RECORD_AUDIO', 'android.permission.CAMERA', 'com.google.android.gms.permission.AD_ID', 'com.google.android.c2dm.permission.RECEIVE',
      // expo-secure-store ги добавя за заключване с пръст или лице – не се ползва
      'android.permission.USE_BIOMETRIC', 'android.permission.USE_FINGERPRINT',
      // библиотеки ги добавят сами: броячи върху иконата и източник на инсталацията – не се ползват
      'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE', 'com.sec.android.provider.badge.permission.READ', 'com.sec.android.provider.badge.permission.WRITE', 'com.htc.launcher.permission.READ_SETTINGS', 'com.htc.launcher.permission.UPDATE_SHORTCUT', 'com.sonyericsson.home.permission.BROADCAST_BADGE', 'com.sonymobile.home.permission.PROVIDER_INSERT_BADGE', 'com.anddoes.launcher.permission.UPDATE_COUNT', 'com.majeur.launcher.permission.UPDATE_BADGE', 'com.huawei.android.launcher.permission.CHANGE_BADGE', 'com.huawei.android.launcher.permission.READ_SETTINGS', 'com.huawei.android.launcher.permission.WRITE_SETTINGS', 'android.permission.READ_APP_BADGE', 'com.oppo.launcher.permission.READ_SETTINGS', 'com.oppo.launcher.permission.WRITE_SETTINGS', 'me.everything.badger.permission.BADGE_COUNT_READ', 'me.everything.badger.permission.BADGE_COUNT_WRITE'],
    intentFilters: [{ action: 'VIEW', autoVerify: variant === 'production', data: [{ scheme: 'https', host: HOST, pathPrefix: '/bg/recepti/' }, { scheme: 'https', host: HOST, pathPrefix: '/en/recipes/' }], category: ['BROWSABLE', 'DEFAULT'] }],
  },
  plugins: [
    withoutPush as never, // първи в списъка = изпълнява се последен
    withAccent as never,
    'expo-router', 'expo-localization', 'expo-image', 'expo-status-bar', ['expo-sqlite', { enableFTS: true }],
    // Кодът за вход в профила: без биометрия (затова и без въпрос за Face ID) и извън резервните копия на Android.
    ['expo-secure-store', { faceIDPermission: false, configureAndroidBackup: true }],
    ['expo-splash-screen', { image: './assets/splash.png', imageWidth: 180, backgroundColor: '#f6f1e7', dark: { image: './assets/splash.png', backgroundColor: '#171614' } }],
    ['expo-notifications', { icon: './assets/icon-notification.png', color: '#772e38', enableBackgroundRemoteNotifications: false }],
    ['expo-build-properties', { android: { usesCleartextTraffic: local, enableMinifyInReleaseBuilds: false } }],
  ],
  // Преведено име под иконата; пробните варианти остават с отличителното си име.
  ...(variant === 'production' ? { locales: { bg: './locales/bg.json', en: './locales/en.json' } } : {}),
  extra: { contentBase, linkHosts: [HOST], variant, measure: local && variant !== 'production' },
  experiments: { typedRoutes: false },
});

import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform } from 'react-native';

/** Назад; екран, отворен направо от връзка, няма към какво да се върне и води към началото. */
export const goBack = (): void => { if (router.canGoBack()) router.back(); else router.replace('/'); };

/**
 * Страница на сайта, винаги в браузъра. На Android връзките към рецепти принадлежат на самото приложение и обикновеното отваряне
 * би върнало човека на същия екран, затова браузърът се посочва изрично. iOS сам праща такива връзки в Safari.
 */
export async function openOnSite(url: string): Promise<void> {
  if (Platform.OS === 'android') {
    const b = await WebBrowser.getCustomTabsSupportingBrowsersAsync().catch(() => null);
    const browserPackage = b?.preferredBrowserPackage ?? b?.defaultBrowserPackage ?? b?.browserPackages[0];
    if (browserPackage) { await WebBrowser.openBrowserAsync(url, { browserPackage, showTitle: true }); return; }
  }
  await Linking.openURL(url);
}

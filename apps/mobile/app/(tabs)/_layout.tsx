import { Tabs } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResumeBar } from '../../src/features/resume';
import { Icon, type IconName } from '../../src/ui/kit';
import { useUi } from '../../src/ui/theme';

export default function TabsLayout() {
  const { c, t } = useUi();
  const { top } = useSafeAreaInsets();
  const tab = (name: string, title: string, icon: IconName) => (
    // Лентата е с постоянна височина: етикетът расте до 125 % и се събира в мястото си, а четецът винаги чете целия.
    <Tabs.Screen name={name} options={{ title, tabBarAccessibilityLabel: title, tabBarLabel: ({ color }) => <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.25} style={{ fontSize: 12.5, color }}>{title}</Text>, tabBarButtonTestID: `tab-${name}`, tabBarIcon: ({ color, focused }) => <Icon name={icon} color={color as string} fill={focused && icon === 'heart'} /> }} />
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line }, sceneStyle: { backgroundColor: c.bg } }}
        screenLayout={({ children }) => <View style={{ flex: 1 }}><View style={{ flex: 1 }}>{children}</View>{/* превъртаното не минава под часовника */}<View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: c.bg }} /><ResumeBar /></View>}>
        {tab('index', t('tab.home'), 'home')}
        {tab('discover', t('tab.discover'), 'search')}
        {tab('kitchen', t('tab.kitchen'), 'heart')}
        {tab('list', t('tab.list'), 'list')}
      </Tabs>
    </View>
  );
}

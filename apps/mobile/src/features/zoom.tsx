import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { runOnJS } from 'react-native-worklets';

/** Увеличаване с два пръста или двойно докосване. Прелистването работи само при неувеличена снимка. */
export function Zoom({ children, width, height, onSwipe, reduceMotion, resetKey }: { children: ReactNode; width: number; height: number; onSwipe: (by: number) => void; reduceMotion: boolean; resetKey: string }) {
  const scale = useSharedValue(1), base = useSharedValue(1), x = useSharedValue(0), y = useSharedValue(0), bx = useSharedValue(0), by = useSharedValue(0);
  const ms = reduceMotion ? 0 : 200;
  useEffect(() => { scale.value = 1; base.value = 1; x.value = 0; y.value = 0; bx.value = 0; by.value = 0; }, [resetKey, width]); // eslint-disable-line react-hooks/exhaustive-deps
  const clamp = (v: number, size: number, s: number) => { 'worklet'; const m = (size * (s - 1)) / 2; return Math.min(m, Math.max(-m, v)); };
  const settle = () => { 'worklet'; if (scale.value < 1.05) { scale.value = withTiming(1, { duration: ms }); x.value = withTiming(0, { duration: ms }); y.value = withTiming(0, { duration: ms }); base.value = 1; bx.value = 0; by.value = 0; } else { base.value = scale.value; x.value = clamp(x.value, width, scale.value); y.value = clamp(y.value, height, scale.value); bx.value = x.value; by.value = y.value; } };
  const pinch = Gesture.Pinch().onUpdate((e) => { 'worklet'; scale.value = Math.min(5, Math.max(1, base.value * e.scale)); }).onEnd(settle);
  const pan = Gesture.Pan().minDistance(12).onUpdate((e) => { 'worklet'; if (scale.value > 1) { x.value = clamp(bx.value + e.translationX, width, scale.value); y.value = clamp(by.value + e.translationY, height, scale.value); } })
    .onEnd((e) => { 'worklet'; if (scale.value > 1) { bx.value = x.value; by.value = y.value; } else if (Math.abs(e.translationX) > 60) runOnJS(onSwipe)(e.translationX < 0 ? 1 : -1); });
  const twice = Gesture.Tap().numberOfTaps(2).maxDelay(450).onEnd(() => { 'worklet'; if (scale.value > 1) { scale.value = 1; settle(); } else { scale.value = withTiming(2.5, { duration: ms }); base.value = 2.5; } });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }] }));
  return <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, twice)}><Animated.View style={[{ width, height }, style]}>{children}</Animated.View></GestureDetector>;
}

// Кои разпознати фрази изобщо стигат до командите. Чиста логика с подаден часовник.
// 1) Докато сайтът чете на глас и кратко след това – нищо (собственият глас да не командва).
// 2) Същата фраза, чута пак веднага след първата, е повторен резултат на разпознаването – изпълнява се веднъж.

export const AFTER_SPEECH_MS = 800;
export const REPEAT_MS = 2000;

export function createGate(afterSpeech = AFTER_SPEECH_MS, repeat = REPEAT_MS) {
  let speaking = false, mutedUntil = 0, last = '', lastAt = -Infinity;
  return {
    speaking(on: boolean, now: number): void {
      if (speaking && !on) mutedUntil = now + afterSpeech;
      speaking = on;
    },
    accept(text: string, now: number): boolean {
      if (speaking || now < mutedUntil) return false;
      const key = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      if (!key) return false;
      const again = key === last && now - lastAt < repeat;
      last = key; lastAt = now;
      return !again;
    },
    /** Ново слушане: повторенията от предишното не важат */
    reset(): void { last = ''; lastAt = -Infinity; },
  };
}

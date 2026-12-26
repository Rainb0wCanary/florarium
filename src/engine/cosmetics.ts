import {
  FRAME_STYLES,
  SPARKLE_STYLES,
  THEMES,
} from '../config/themes';
import type {
  EngineResult,
  FrameStyleId,
  GameState,
  SparkleStyleId,
  ThemeId,
} from '../types/game';

export function selectOrBuyTheme(
  state: GameState,
  themeId: ThemeId,
): EngineResult<{ themeId: ThemeId; bought: boolean; cost: number }> {
  const def = THEMES.find((t) => t.id === themeId);
  if (!def) return { ok: false, reason: 'NOT_FOUND', state };

  if (state.cosmetics.unlockedThemes.includes(themeId)) {
    return {
      ok: true,
      state: {
        ...state,
        cosmetics: { ...state.cosmetics, activeThemeId: themeId },
      },
      event: { themeId, bought: false, cost: 0 },
    };
  }

  if (state.diamonds < def.diamondCost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds - def.diamondCost,
      cosmetics: {
        ...state.cosmetics,
        activeThemeId: themeId,
        unlockedThemes: [...state.cosmetics.unlockedThemes, themeId],
      },
    },
    event: { themeId, bought: true, cost: def.diamondCost },
  };
}

export function selectOrBuyFrame(
  state: GameState,
  frameId: FrameStyleId,
): EngineResult<{ frameId: FrameStyleId; bought: boolean; cost: number }> {
  const def = FRAME_STYLES.find((f) => f.id === frameId);
  if (!def) return { ok: false, reason: 'NOT_FOUND', state };

  if (state.cosmetics.unlockedFrames.includes(frameId)) {
    return {
      ok: true,
      state: {
        ...state,
        cosmetics: { ...state.cosmetics, activeFrameId: frameId },
      },
      event: { frameId, bought: false, cost: 0 },
    };
  }

  if (state.diamonds < def.diamondCost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds - def.diamondCost,
      cosmetics: {
        ...state.cosmetics,
        activeFrameId: frameId,
        unlockedFrames: [...state.cosmetics.unlockedFrames, frameId],
      },
    },
    event: { frameId, bought: true, cost: def.diamondCost },
  };
}

export function selectOrBuySparkle(
  state: GameState,
  sparkleId: SparkleStyleId,
): EngineResult<{ sparkleId: SparkleStyleId; bought: boolean; cost: number }> {
  const def = SPARKLE_STYLES.find((s) => s.id === sparkleId);
  if (!def) return { ok: false, reason: 'NOT_FOUND', state };

  if (state.cosmetics.unlockedSparkles.includes(sparkleId)) {
    return {
      ok: true,
      state: {
        ...state,
        cosmetics: { ...state.cosmetics, activeSparkleId: sparkleId },
      },
      event: { sparkleId, bought: false, cost: 0 },
    };
  }

  if (state.diamonds < def.diamondCost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds - def.diamondCost,
      cosmetics: {
        ...state.cosmetics,
        activeSparkleId: sparkleId,
        unlockedSparkles: [...state.cosmetics.unlockedSparkles, sparkleId],
      },
    },
    event: { sparkleId, bought: true, cost: def.diamondCost },
  };
}

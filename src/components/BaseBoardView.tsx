import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  Line,
  LinearGradient,
  Path,
  Pattern,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { AppTheme, LOGICAL_WIDTH, PLAYFIELD_BOTTOM, PLAYFIELD_TOP } from '../constants/theme';
import { BoardShapeId } from '../types/game';

interface BaseBoardViewProps {
  shape: BoardShapeId;
  theme: AppTheme;
  progressRatio?: number;
}

const BOARD_HEIGHT = PLAYFIELD_BOTTOM - PLAYFIELD_TOP; // 400

/**
 * SVG path definitions in a 360x400 playfield coordinate space,
 * giving each level a recognizable sculpted puzzle board silhouette.
 */
const SHAPE_PATHS: Record<BoardShapeId, string> = {
  hand:
    'M 132 380 L 132 316 C 110 302 96 284 86 266 L 40 206 C 28 190 48 168 68 182 L 106 218 ' +
    'L 76 92 C 72 68 106 64 112 88 L 128 182 ' +
    'L 134 46 C 136 22 170 22 170 46 L 172 182 ' +
    'L 192 60 C 196 36 230 42 226 66 L 214 192 ' +
    'L 254 112 C 264 90 294 104 284 126 L 248 256 ' +
    'C 242 288 232 306 228 316 L 228 380 Z',
  robot:
    'M 132 42 H 228 A 18 18 0 0 1 246 60 V 118 H 268 A 18 18 0 0 1 286 136 V 248 H 254 V 366 A 14 14 0 0 1 240 380 H 196 V 284 H 164 V 380 H 120 A 14 14 0 0 1 106 366 V 248 H 74 V 136 A 18 18 0 0 1 92 118 H 114 V 60 A 18 18 0 0 1 132 42 Z',
  rocket:
    'M 180 28 C 228 74 248 144 248 232 L 296 294 L 296 352 L 236 322 L 224 366 H 136 L 124 322 L 64 352 L 64 294 L 112 232 C 112 144 132 74 180 28 Z',
  shield:
    'M 64 56 Q 180 34 296 56 V 196 C 296 286 238 346 180 374 C 122 346 64 286 64 196 Z',
  butterfly:
    'M 180 120 C 144 52 54 44 44 118 C 36 174 88 206 124 214 C 76 230 56 292 84 338 C 112 378 164 352 174 292 L 180 344 L 186 292 C 196 352 248 378 276 338 C 304 292 284 230 236 214 C 272 206 324 174 316 118 C 306 44 216 52 180 120 Z',
  car:
    'M 108 112 H 252 L 284 184 H 316 A 18 18 0 0 1 334 202 V 294 A 18 18 0 0 1 316 312 H 44 A 18 18 0 0 1 26 294 V 202 A 18 18 0 0 1 44 184 H 76 Z',
  house:
    'M 180 36 L 322 154 H 286 V 358 A 14 14 0 0 1 272 372 H 88 A 14 14 0 0 1 74 358 V 154 H 38 Z',
  crown:
    'M 48 112 L 112 198 L 180 76 L 248 198 L 312 112 L 290 338 A 16 16 0 0 1 274 354 H 86 A 16 16 0 0 1 70 338 Z',
};

export const BaseBoardView: React.FC<BaseBoardViewProps> = ({
  shape,
  theme,
  progressRatio = 0,
}) => {
  const pathData = SHAPE_PATHS[shape];
  const patternId = `woodgrain-${shape}`;
  const boardGradId = `boardGrad-${shape}`;
  const auraGradId = `auraGrad-${shape}`;
  const isCleared = progressRatio >= 1;
  const glowOpacity = 0.22 + progressRatio * 0.38;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.container,
        {
          top: PLAYFIELD_TOP,
          width: LOGICAL_WIDTH,
          height: BOARD_HEIGHT,
        },
      ]}
    >
      <Svg width={LOGICAL_WIDTH} height={BOARD_HEIGHT} viewBox={`0 0 ${LOGICAL_WIDTH} ${BOARD_HEIGHT}`}>
        <Defs>
          {/* Ambient radial aura behind the board silhouette */}
          <RadialGradient id={auraGradId} cx="50%" cy="50%" r="52%">
            <Stop
              offset="0%"
              stopColor={isCleared ? '#60A5FA' : theme.accentPrimary}
              stopOpacity={glowOpacity}
            />
            <Stop offset="70%" stopColor={theme.accentPrimary} stopOpacity={glowOpacity * 0.3} />
            <Stop offset="100%" stopColor={theme.accentPrimary} stopOpacity={0} />
          </RadialGradient>

          {/* Rich sculpted warm copper/wood gradient */}
          <LinearGradient id={boardGradId} x1="0.15" y1="0" x2="0.85" y2="1">
            <Stop offset="0%" stopColor={theme.boardHighlight} />
            <Stop offset="48%" stopColor={theme.boardFill} />
            <Stop offset="100%" stopColor="#5E3A24" />
          </LinearGradient>

          {/* Fine diagonal brushed woodgrain texture */}
          <Pattern id={patternId} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
            <Line x1="0" y1="0" x2="0" y2="12" stroke={theme.boardHighlight} strokeWidth="2" opacity={0.22} />
            <Line x1="6" y1="0" x2="6" y2="12" stroke="#29150A" strokeWidth="1" opacity={0.14} />
          </Pattern>
        </Defs>

        {/* Soft ambient glow behind silhouette */}
        <Path
          d={pathData}
          fill={`url(#${auraGradId})`}
          transform="translate(-10, -8) scale(1.055)"
        />

        {/* Deep cast shadow */}
        <Path
          d={pathData}
          fill="rgba(2, 6, 23, 0.48)"
          transform="translate(0, 8)"
        />

        {/* Warm sculpted base board */}
        <Path
          d={pathData}
          fill={`url(#${boardGradId})`}
          stroke={isCleared ? '#93C5FD' : theme.boardStroke}
          strokeWidth={isCleared ? '3.5' : '3.5'}
          strokeLinejoin="round"
        />

        {/* Brushed woodgrain texture overlay */}
        <Path d={pathData} fill={`url(#${patternId})`} />

        {/* Subtle inner bevel highlight around silhouette edge */}
        <Path
          d={pathData}
          fill="none"
          stroke={isCleared ? 'rgba(147, 197, 253, 0.7)' : 'rgba(255, 237, 213, 0.25)'}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    zIndex: 0,
  },
});

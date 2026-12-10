import React from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { AppTheme, SCREW_COLORS, SCREW_RADIUS } from '../constants/theme';
import { ScrewColorId } from '../types/game';

interface ScrewViewProps {
  color: ScrewColorId;
  covered?: boolean;
  theme: AppTheme;
  size?: number;
}

export const ScrewView: React.FC<ScrewViewProps> = ({
  color,
  covered = false,
  theme,
  size = SCREW_RADIUS * 2,
}) => {
  const palette = SCREW_COLORS[color];
  const ringTop = covered ? theme.coveredScrewMetal : palette.highlight;
  const ringMid = covered ? theme.coveredScrewRing : palette.ring;
  const ringDark = covered ? theme.metalDark : palette.ringDark;

  const metalTop = covered ? theme.coveredScrewMetal : '#FFFFFF';
  const metalMid = covered ? theme.coveredScrewRing : theme.metalLight;
  const metalEdge = covered ? theme.metalDark : theme.metalMid;
  const metalRim = covered ? '#1E293B' : theme.metalDark;

  const suffix = `${color}-${covered ? 'cov' : 'free'}`;
  const ringGradId = `ringGrad-${suffix}`;
  const headGradId = `headGrad-${suffix}`;
  const bevelGradId = `bevelGrad-${suffix}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        {/* Anodized colored flange gradient */}
        <LinearGradient id={ringGradId} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <Stop offset="0%" stopColor={ringTop} />
          <Stop offset="45%" stopColor={ringMid} />
          <Stop offset="100%" stopColor={ringDark} />
        </LinearGradient>

        {/* Domed brushed-steel bolt head gradient */}
        <RadialGradient id={headGradId} cx="36%" cy="32%" r="68%">
          <Stop offset="0%" stopColor={metalTop} />
          <Stop offset="40%" stopColor={metalMid} />
          <Stop offset="82%" stopColor={metalEdge} />
          <Stop offset="100%" stopColor={metalRim} />
        </RadialGradient>

        {/* Subtle metallic collar bevel */}
        <LinearGradient id={bevelGradId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <Stop offset="100%" stopColor="rgba(15,23,42,0.45)" />
        </LinearGradient>
      </Defs>

      {/* Cast drop shadow onto plate */}
      <Circle cx="18" cy="20.2" r="15.4" fill="rgba(2, 6, 23, 0.36)" />
      <Circle cx="18" cy="19.2" r="15.4" fill="rgba(2, 6, 23, 0.22)" />

      {/* Colored anodized outer washer / flange */}
      <Circle
        cx="18"
        cy="18"
        r="15.5"
        fill={`url(#${ringGradId})`}
        stroke={ringDark}
        strokeWidth="1.6"
      />

      {/* Chamfered inner ring highlight */}
      <Circle
        cx="18"
        cy="18"
        r="13.2"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="0.9"
      />

      {/* Recessed seating groove around bolt head */}
      <Circle
        cx="18"
        cy="18"
        r="11.4"
        fill="rgba(15, 23, 42, 0.38)"
      />

      {/* Domed metallic bolt head */}
      <Circle
        cx="18"
        cy="17.8"
        r="10.6"
        fill={`url(#${headGradId})`}
        stroke={`url(#${bevelGradId})`}
        strokeWidth="1.1"
      />

      {/* Recessed Phillips cross-slot (+) with tapered center */}
      <Path
        d="M16.1 11.4 H19.9 L20.2 15.6 L24.4 15.9 V19.7 L20.2 20 L19.9 24.2 H16.1 L15.8 20 L11.6 19.7 V15.9 L15.8 15.6 Z"
        fill={theme.slotCross}
        opacity={covered ? 0.72 : 0.94}
      />

      {/* Inner slot highlight on bottom-right walls to give carved 3D depth */}
      <Path
        d="M16.4 23.8 H19.6 M24 16.4 V19.4"
        stroke="rgba(255,255,255,0.32)"
        strokeWidth="0.85"
        strokeLinecap="round"
        fill="none"
      />

      {/* Crisp top-left specular glint on active bolts */}
      {!covered ? (
        <Path
          d="M9.6 10.6 A11.6 11.6 0 0 1 19.8 6.4"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
          opacity={0.65}
        />
      ) : (
        <Circle cx="18" cy="18" r="15.5" fill="rgba(15, 23, 42, 0.34)" />
      )}
    </Svg>
  );
};

interface ScrewHoleViewProps {
  theme: AppTheme;
  size?: number;
}

export const ScrewHoleView: React.FC<ScrewHoleViewProps> = ({
  theme,
  size = SCREW_RADIUS * 2,
}) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      {/* Countersunk outer bevel */}
      <Circle
        cx="18"
        cy="18"
        r="10.6"
        fill={theme.holeStroke}
        opacity={0.65}
      />
      {/* Deep hole interior */}
      <Circle
        cx="18"
        cy="18"
        r="9.2"
        fill={theme.holeFill}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="0.8"
      />
      {/* Machined thread rings */}
      <Circle
        cx="18"
        cy="18"
        r="6.8"
        fill="none"
        stroke="rgba(148, 163, 184, 0.22)"
        strokeWidth="0.9"
      />
      <Circle cx="18" cy="18" r="4.5" fill="rgba(0,0,0,0.55)" />
    </Svg>
  );
};

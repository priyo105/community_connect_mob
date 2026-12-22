import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface AvatarProps {
  size?: number;
}

export function MaleAvatar({ size = 68 }: AvatarProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      {/* Shoulders / Panjabi */}
      <Path
        d="M14 74C14 58 25 50 40 50C55 50 66 58 66 74"
        fill="#E9DEC8"
        stroke="#1F3A2E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <Path d="M40 50V66" stroke="#1F3A2E" strokeWidth="2" strokeLinecap="round" />
      {/* Neck */}
      <Rect
        x="34"
        y="42"
        width="12"
        height="10"
        rx="4"
        fill="#E3B98F"
        stroke="#1F3A2E"
        strokeWidth="2"
      />
      {/* Head */}
      <Circle
        cx="40"
        cy="30"
        r="14"
        fill="#E8C39E"
        stroke="#1F3A2E"
        strokeWidth="2.5"
      />
      {/* Beard */}
      <Path
        d="M27 32C27 40 32.5 45 40 45C47.5 45 53 40 53 32C50 35 46 37 40 37C34 37 30 35 27 32Z"
        fill="#2B3A33"
      />
      {/* Kufi / Topi */}
      <Path
        d="M26 24C26 16 32 12 40 12C48 12 54 16 54 24H26Z"
        fill="#FAF8F3"
        stroke="#1F3A2E"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Path d="M27 21H53" stroke="#0F5132" strokeWidth="1.5" strokeDasharray="3 2" />
    </Svg>
  );
}

export function FemaleAvatar({ size = 68 }: AvatarProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      {/* Hijab outer drape */}
      <Path
        d="M15 74C15 56 23 48 40 48C57 48 65 56 65 74"
        fill="#E9DEC8"
        stroke="#1F3A2E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <Path
        d="M22 33C22 19 30 11 40 11C50 11 58 19 58 33C58 46 53 56 40 56C27 56 22 46 22 33Z"
        fill="#EFE6D5"
        stroke="#1F3A2E"
        strokeWidth="2.5"
      />
      {/* Face */}
      <Path
        d="M28 31C28 24 33 20 40 20C47 20 52 24 52 31C52 38.5 46.8 44 40 44C33.2 44 28 38.5 28 31Z"
        fill="#E8C39E"
        stroke="#1F3A2E"
        strokeWidth="2"
      />
      {/* Subtle hijab fold */}
      <Path
        d="M26 49C31 53 49 53 54 49"
        stroke="#B8A98E"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}
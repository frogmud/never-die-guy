import tokenSvg from '../assets/token.svg';

interface TokenIconProps {
  size?: number;
  style?: React.CSSProperties;
}

/** Decorative: it always sits beside the number or name it marks, so it has no text of its own. */
export function TokenIcon({ size = 24, style }: TokenIconProps) {
  return (
    <img
      src={tokenSvg}
      alt=""
      width={size}
      height={size}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        ...style,
      }}
    />
  );
}

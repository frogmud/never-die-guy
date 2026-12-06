import { Box } from '@mui/material';
import { tokens } from '../theme';

interface DiceShapeProps {
  sides: 4 | 6 | 8 | 10 | 12 | 20;
  size?: number;
  color: string;
  value?: number | string;
  onClick?: () => void;
  disabled?: boolean;
  fontFamily?: string;
  fontScale?: number;
}

// SVG polygon points for each dice shape (the shapes the deleted run's CombatTerminal drew)
const DICE_POINTS: Record<number, string> = {
  4:  '50,15 85,80 15,80',                                    // Triangle (d4)
  6:  '50,10 90,50 50,90 10,50',                              // Diamond (d6)
  8:  '50,10 87,30 87,70 50,90 13,70 13,30',                  // Hexagon (d8)
  10: '50,10 95,40 80,90 20,90 5,40',                         // Pentagon (d10)
  12: '50,5 75,15 90,35 90,65 75,85 50,95 25,85 10,65 10,35 25,15', // Decagon (d12)
  20: '50,8 82,18 92,50 82,82 50,92 18,82 8,50 18,18',        // Octagon (d20)
};

export function DiceShape({ sides, size = 48, color, value, onClick, disabled, fontFamily, fontScale = 0.4 }: DiceShapeProps) {
  const points = DICE_POINTS[sides];

  // Adjust text position for triangle (d4) - needs to be lower
  const textY = sides === 4 ? '58%' : '54%';
  const fontSize = size * fontScale;

  return (
    <Box
      onClick={disabled ? undefined : onClick}
      sx={{
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        maxWidth: size,
        maxHeight: size,
        overflow: 'hidden',
        flexShrink: 0,
        cursor: onClick && !disabled ? 'pointer' : 'default',
        opacity: disabled ? 0.5 : 1,
        // A clickable die changes nothing on hover but the cursor.
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        style={{ display: 'block', maxWidth: size, maxHeight: size }}
      >
        <polygon
          points={points}
          fill={color}
          style={{
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
          }}
        />
        {value !== undefined && (
          <text
            x="50%"
            y={textY}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#fff"
            fontSize={fontSize}
            fontWeight="700"
            fontFamily={fontFamily || tokens.fonts.primary}
          >
            {value}
          </text>
        )}
      </svg>
    </Box>
  );
}

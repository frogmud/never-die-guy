/**
 * A clip in Help: a short recording of a machine, looped and muted. With
 * Reduced motion on it waits on its poster until played, and the button in
 * its corner stops or starts it either way, since a clip runs past five
 * seconds. The dice table's plays through this.
 *
 * NEVER DIE GUY
 */
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import PauseSharp from '@mui/icons-material/PauseSharp';
import PlayArrowSharp from '@mui/icons-material/PlayArrowSharp';
import { tokens } from '../../theme';
import { useSettings } from '../../contexts/SettingsContext';

export interface HelpClipProps {
  src: string;
  poster: string;
  /** The recording's own pixels: they reserve the clip's space before it loads. */
  width: number;
  height: number;
  /** What happens in the clip, for a reader who cannot see it. */
  label: string;
  /** The widest the clip draws, in CSS pixels; the column's width without it. */
  maxWidth?: number;
}

export function HelpClip({ src, poster, width, height, label, maxWidth }: HelpClipProps) {
  const { reducedMotion } = useSettings();
  const video = useRef<HTMLVideoElement>(null);
  // The button says what the clip is doing, not what it was asked to do: a
  // browser holds a muted clip until it is on screen, and stops it when it
  // leaves, so the state follows the element's own play and pause.
  const [playing, setPlaying] = useState(false);
  // Reduced motion turned on while the page is open (the system's switch, or
  // Settings in another tab) stops the loop; autoPlay only reads at mount.
  useEffect(() => {
    const el = video.current;
    if (reducedMotion && el && !el.paused) el.pause();
  }, [reducedMotion]);
  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) { void Promise.resolve(el.play()).catch(() => setPlaying(false)); setPlaying(true); }
    else { el.pause(); setPlaying(false); }
  };
  return (
    <Box sx={{ position: 'relative', maxWidth }}>
      <Box
        component="video"
        ref={video}
        src={src}
        poster={poster}
        width={width}
        height={height}
        muted
        loop
        playsInline
        autoPlay={!reducedMotion}
        preload={reducedMotion ? 'none' : 'auto'}
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        sx={{ display: 'block', width: '100%', height: 'auto', borderRadius: 2, border: `1px solid ${tokens.colors.border}`, bgcolor: tokens.colors.background.paper }}
      />
      <Box
        component="button"
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause the clip' : 'Play the clip'}
        sx={{ position: 'absolute', right: 12, top: 12, width: 40, height: 40, display: 'grid', placeItems: 'center', p: 0, border: `1px solid ${tokens.colors.border}`, borderRadius: 999, bgcolor: tokens.colors.background.paper, color: tokens.colors.text.primary, cursor: 'pointer', '&:hover': { borderColor: tokens.colors.text.secondary } }}
      >
        {playing ? <PauseSharp sx={{ fontSize: 20 }} aria-hidden /> : <PlayArrowSharp sx={{ fontSize: 20 }} aria-hidden />}
      </Box>
    </Box>
  );
}

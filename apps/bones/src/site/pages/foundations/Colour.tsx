/**
 * The colours, read from the tokens package so the page cannot drift from
 * what ships.
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard, Chip, StatusBanner } from '@neverdieguy/ui';
import { DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import figma from '../../figma-index.json';

const c = tokens.colors;

/** The Figma colour variables under a prefix, as the snapshot of the file holds them. */
const figmaOnly = (prefix: string, use: string) =>
  Object.entries(figma.variables.color as Record<string, string>).filter(([name]) => name.startsWith(prefix)).map(([name, value]) => ({ name, value, use }));
const mono = { fontFamily: tokens.fonts.mono, fontSize: '0.75rem', color: tokens.colors.text.secondary } as const;

interface SwatchProps { name: string; value: string; use: string }

function Swatch({ name, value, use }: SwatchProps) {
  return (
    <BaseCard padding={2} sx={{ height: '100%' }}>
      <Box aria-hidden sx={{ height: 64, borderRadius: `${tokens.radius.lg}px`, bgcolor: value, border: `1px solid ${tokens.colors.border}`, mb: 1.5 }} />
      <Typography sx={{ fontWeight: 600, fontSize: { xs: '0.9375rem', sm: '1rem' } }}>{name}</Typography>
      <Typography sx={{ ...mono, mb: 0.75 }}>{value}</Typography>
      <Typography sx={{ fontSize: '0.875rem', lineHeight: 1.5, color: tokens.colors.text.secondary, overflowWrap: 'anywhere' }}>{use}</Typography>
    </BaseCard>
  );
}

function Grid({ items }: { items: SwatchProps[] }) {
  // minmax(0, 1fr): a plain 1fr column grows to its longest word, and a token
  // path is one long word, which pushed the page sideways on a phone.
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: 2, sm: 3 }, mb: 3 }}>
      {items.map((s) => <Swatch key={s.name} {...s} />)}
    </Box>
  );
}

export function Colour() {
  return (
    <DocPage
      eyebrow="Foundations"
      title="Color"
      lead="One dark theme. Brand red for the brand and for danger, blue for anything you can click, cyan for numbers, and a six-step rarity ramp for the game's things."
      meta={<Chip label="tokens.colors" variant="outline" />}
      sections={[
        {
          id: 'brand',
          title: 'Brand and semantic',
          content: (
            <>
              <Prose>Primary is the brand. A red call to action would read as danger, which is why the Contained button is white; the Destructive button takes the error red, not this one. Info is the interactive blue: links, focus, the reader's dock. Secondary cyan is for numbers and data, not for controls.</Prose>
              <Grid items={[
                { name: 'primary', value: c.primary, use: 'The brand red. The logo, a switch that is on, the active tab, a card under the pointer.' },
                { name: 'info', value: c.info, use: 'Links, focus rings and anything interactive that must not shout.' },
                { name: 'secondary', value: c.secondary, use: 'Numbers and data: types in a props table, values in a stat.' },
                { name: 'success', value: c.success, use: 'A win, a saved state, a green system line.' },
                { name: 'warning', value: c.warning, use: 'Spoilers, a press that could fail, the Reroll button.' },
                { name: 'error', value: c.error, use: 'A loss, a bust, an invalid field, the Destructive button.' },
              ]} />
            </>
          ),
        },
        {
          id: 'surfaces',
          title: 'Surfaces and text',
          content: (
            <>
              <Prose>Three surfaces stack from the page to a card to an elevated panel. Text is white at three opacities, and the border is white at twelve percent, so every hairline sits on any surface.</Prose>
              <Grid items={[
                { name: 'background.default', value: c.background.default, use: 'The page.' },
                { name: 'background.paper', value: c.background.paper, use: 'Cards, the sidebar search, a canvas.' },
                { name: 'background.elevated', value: c.background.elevated, use: 'A panel over a card, the subtle button, a solid neutral chip.' },
                { name: 'text.primary', value: c.text.primary, use: 'Headings and body.' },
                { name: 'text.secondary', value: c.text.secondary, use: 'Leads, descriptions, captions that matter.' },
                { name: 'text.disabled', value: c.text.disabled, use: 'Disabled controls, eyebrows, footers.' },
                { name: 'border', value: c.border, use: 'Every divider and outline.' },
              ]} />
            </>
          ),
        },
        {
          id: 'rarity',
          title: 'Rarity',
          content: (
            <>
              <Prose>Six tiers for the game's items, on the Data Badge and in row text. The name of the tier is the label.</Prose>
              <Grid items={Object.entries(c.rarity).map(([k, v]) => ({ name: k, value: v, use: `tokens.colors.rarity.${k}` }))} />
              <StatusBanner variant="success">The Figma ramp was settled as the source on September 19, 2026, and the package adopted it on September 30: these values and the BONES rarity variables are the same.</StatusBanner>
            </>
          ),
        },
        {
          id: 'figma-only',
          title: 'In the Figma library only',
          content: (
            <>
              <Prose>The library has two more families of color variables. Neither is a token, on purpose: the accents are for drawing in the file, and the game colors belong to the dice table and live beside its code. They are shown here from a snapshot of the file, so a designer and a developer see the same list.</Prose>
              <Grid items={figmaOnly('accent/', 'A design-side accent. No token.')} />
              <Grid items={figmaOnly('game/', 'The dice table only. A constant in the app, not a token.')} />
            </>
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <Guidance pairs={[
              { do: 'Use primary red for the one destructive action on a screen and for brand accents.', dont: "Don't make the main call to action red. Contained is white on purpose." },
              { do: 'Use info blue for every link and focus state so a click target reads the same everywhere.', dont: "Don't invent a fourth accent for a new surface. Pick from these." },
              { do: 'Stack surfaces in order: page, paper, elevated.', dont: "Don't put a paper card on an elevated panel; it disappears." },
            ]} />
          ),
        },
      ]}
    />
  );
}

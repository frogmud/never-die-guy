import { useState } from 'react';
import { Box, Typography, useMediaQuery } from '@mui/material';
import {
  Button,
  Checkbox,
  ListItemRow,
  Select,
  Tab,
  TextField,
  Textarea,
} from '@neverdieguy/ui';
import { tokens } from '@neverdieguy/tokens';
import { useHeroCorpTheme } from './palette';
import { Eyebrow, NoteText, SectionHeading } from './primitives';

/**
 * The three interactive panels, built from the BONES form and list components.
 *
 * These are the one part of the corporate site that looks like it does
 * something. None of them do, and that is the point: the company presents a
 * working surface over a process the public never reaches.
 *
 * Three constraints come from the design and are load bearing, not decorative:
 *
 * - The enquiry form does not post. There is no action, no endpoint, no mailto,
 *   and nothing leaves the component. It is a picture of a form.
 * - The map is explicitly not to scale and carries no street address. Only
 *   Jersey City and Point Pleasant appear, both established in the comic.
 * - The schedule lists dates only. No ticketing, no checkout, no price.
 *
 * BONES ships a red primary and a blue accent; this surface has no hue at all,
 * so every instance is recoloured through `sx` rather than forked.
 */

/** Shared panel chrome: raised surface, 40px inset, 12px radius. */
function Panel({ children }: { children: React.ReactNode }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 3,
        p: { xs: 3, md: 5 },
        borderRadius: `${tokens.radius.lg}px`,
        backgroundColor: palette.surfaceRaised,
        border: `1px solid ${palette.border}`,
      }}
    >
      {children}
    </Box>
  );
}

/**
 * Field label. The BONES TextField carries its own label; Select and Textarea
 * do not, so these two get one to match.
 */
function FieldLabel({ children }: { children: string }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Typography
      component="span"
      sx={{
        fontFamily: tokens.fonts.primary,
        fontSize: '0.875rem',
        fontWeight: 500,
        color: palette.textSecondary,
        mb: 1,
        display: 'block',
      }}
    >
      {children}
    </Typography>
  );
}

const ENQUIRY_REASONS = [
  { label: 'Assignment related', value: 'assignment' },
  { label: 'Recovery and repair', value: 'recovery' },
  { label: 'Payroll', value: 'payroll' },
  { label: 'Something else', value: 'other' },
];

export function EnquiryForm() {
  const { palette } = useHeroCorpTheme();

  // Local only. Nothing here is read back, sent, or stored - the state exists
  // so the fields behave like fields while you type in them.
  const [name, setName] = useState('');
  const [payroll, setPayroll] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [filed, setFiled] = useState(false);

  const monoField = {
    '& .MuiOutlinedInput-root': {
      backgroundColor: palette.pageBg,
      color: palette.textPrimary,
      '& fieldset': { borderColor: palette.border },
      '&:hover fieldset': { borderColor: palette.textMuted },
      '&.Mui-focused fieldset': { borderColor: palette.focus },
    },
    '& .MuiInputLabel-root, & .MuiInputLabel-root.Mui-focused': {
      color: palette.textSecondary,
    },
    '& .MuiSvgIcon-root': { color: palette.textSecondary },
  };

  return (
    <Panel>
      {/*
        No standfirst here. The sentence explaining who the form is for reads
        as page copy, not panel chrome, so it sits with the rest of the prose
        in the left column and the panel starts at its heading.
      */}
      <Box>
        <Eyebrow>Inquiries</Eyebrow>
        <SectionHeading>File an inquiry</SectionHeading>
      </Box>

      {/*
        A form element for the semantics, with submission suppressed. No action
        attribute and no handler that reaches the network: the button below is
        inert by design, so a visitor cannot send the company anything.
      */}
      <Box
        component="form"
        noValidate
        onSubmit={(event: React.FormEvent) => event.preventDefault()}
        sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2.5 }}
      >
        <Box
          sx={{
            display: 'grid',
            gap: 2.5,
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
          }}
        >
          <TextField
            label="Name"
            placeholder="Ada Okafor"
            value={name}
            onChange={setName}
            sx={monoField}
          />
          <TextField
            label="Payroll number"
            placeholder="HC-0000"
            value={payroll}
            onChange={setPayroll}
            sx={monoField}
          />
        </Box>

        <Box>
          <FieldLabel>Reason</FieldLabel>
          <Select
            placeholder="Assignment related"
            options={ENQUIRY_REASONS}
            value={reason}
            onChange={setReason}
            sx={monoField}
          />
        </Box>

        <Box>
          <FieldLabel>Details</FieldLabel>
          <Textarea
            placeholder="Describe the matter. Do not include assignment numbers."
            rows={4}
            value={details}
            onChange={setDetails}
            sx={monoField}
          />
        </Box>

        {/* The design system's Checkbox fixes its label to the game's white,
            which vanishes on this site's light page. The wrapper repaints the
            label with the palette so it inverts with the rest of the form. */}
        <Box sx={{ '& .MuiFormControlLabel-label': { color: palette.textPrimary } }}>
          <Checkbox
            checked={filed}
            onChange={setFiled}
            label="I have already filed through my supervisor."
            sx={{
              color: palette.textMuted,
              '&.Mui-checked': { color: palette.textPrimary },
            }}
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          {/* Kept deliberately, not drift. The design system's contained variant
              is a fixed white, which is right for the game's single dark theme.
              This site inverts between light and dark, so the button has to
              invert with it - a fixed white one would sit near-invisibly on the
              light page. */}
          <Button
            variant="contained"
            sx={{
              backgroundColor: palette.textPrimary,
              color: palette.pageBg,
              // Holds its colours under MUI's contained hover; nothing else
              // changes (quiet interaction states, one house).
              '&:hover': { backgroundColor: palette.textPrimary, color: palette.pageBg },
            }}
          >
            Submit inquiry
          </Button>
          <NoteText>Submitted matters are acknowledged in writing.</NoteText>
        </Box>
      </Box>
    </Panel>
  );
}

/** Rows under the map and the schedule share this shape. */
interface DataRow {
  primary: string;
  secondary: string;
  trailing: string;
}

const LOCATIONS: DataRow[] = [
  {
    primary: 'Headquarters, dispatch, secure receiving',
    secondary: 'Jersey City',
    trailing: 'Open to staff',
  },
  { primary: 'Recovery lab', secondary: 'Jersey City', trailing: 'Intake by referral' },
  { primary: 'The Dying Saucer', secondary: 'Point Pleasant', trailing: 'Thursdays' },
  { primary: 'Boardwalk operations', secondary: 'Point Pleasant', trailing: 'Seasonal' },
];

/** A marker and its label. Positions are percentages of the map box. */
const MARKERS = [
  {
    id: 'jersey-city',
    kind: 'Headquarters',
    name: 'Jersey City',
    detail: 'Headquarters and secure receiving',
    left: '40.7%',
    top: '26.1%',
  },
  {
    id: 'point-pleasant',
    kind: 'Venue',
    name: 'Point Pleasant',
    detail: 'The Dying Saucer, Thursday shows',
    left: '86.8%',
    top: '71.7%',
  },
];

export function LocationsMap() {
  const { palette } = useHeroCorpTheme();
  // On a phone the labels have no room beside their markers (the venue sits
  // at the right edge and its label was clipped), so the map keeps the dots
  // alone and the list under it carries the names.
  const narrow = useMediaQuery('(max-width:600px)');

  return (
    <Panel>
      <Box>
        <Eyebrow>Locations</Eyebrow>
        <SectionHeading>Where the company operates</SectionHeading>
      </Box>

      {/*
        An abstract coastline, not a map service. It is deliberately not to
        scale and carries no street address: the comic has established Jersey
        City and Point Pleasant, and nothing finer than that.
      */}
      <Box
        role="img"
        aria-label="Approximate map of company locations in Jersey City and Point Pleasant. Not to scale."
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: '800 / 460',
          minHeight: 260,
          borderRadius: `${tokens.radius.lg}px`,
          overflow: 'hidden',
          backgroundColor: palette.pageBg,
        }}
      >
        <Box
          component="img"
          src="/map/land.svg"
          alt=""
          sx={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: '70%',
            height: '100%',
            // The exported artwork is the land mass itself, so it is tinted by
            // the surface colour rather than carrying its own fill.
            filter: palette.invertSkull ? 'invert(1)' : 'none',
            opacity: 0.14,
          }}
        />
        <Box
          component="img"
          src="/map/hudson.svg"
          alt=""
          sx={{
            position: 'absolute',
            left: '37.5%',
            top: 0,
            width: '9%',
            height: '58.3%',
            filter: palette.invertSkull ? 'invert(1)' : 'none',
            opacity: 0.3,
          }}
        />

        {MARKERS.map((marker) => (
          <Box
            key={marker.id}
            sx={{
              position: 'absolute',
              left: marker.left,
              top: marker.top,
              transform: 'translate(-50%, -50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <Box
              sx={{
                position: 'relative',
                width: 34,
                height: 34,
                flexShrink: 0,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Box
                component="img"
                src="/map/marker-ring.svg"
                alt=""
                sx={{
                  position: 'absolute',
                  inset: 0,
                  width: 34,
                  height: 34,
                  filter: palette.invertSkull ? 'invert(1)' : 'none',
                }}
              />
              <Box
                component="img"
                src="/map/marker-dot.svg"
                alt=""
                sx={{
                  position: 'relative',
                  width: 10,
                  height: 10,
                  filter: palette.invertSkull ? 'invert(1)' : 'none',
                }}
              />
            </Box>
            {!narrow && (
            <Box
              sx={{
                backgroundColor: palette.pageBg,
                borderRadius: '6px',
                px: 1.25,
                py: 0.875,
                whiteSpace: 'nowrap',
              }}
            >
              <Typography
                sx={{
                  fontFamily: tokens.fonts.mono,
                  fontSize: '0.75rem',
                  color: palette.textMuted,
                }}
              >
                {marker.kind}
              </Typography>
              <Typography
                sx={{
                  fontFamily: tokens.fonts.primary,
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  color: palette.textPrimary,
                }}
              >
                {marker.name}
              </Typography>
              <Typography
                sx={{
                  fontFamily: tokens.fonts.primary,
                  fontSize: '0.8125rem',
                  color: palette.textSecondary,
                }}
              >
                {marker.detail}
              </Typography>
            </Box>
            )}
          </Box>
        ))}

        <Typography
          sx={{
            position: 'absolute',
            left: 24,
            bottom: 16,
            fontFamily: tokens.fonts.mono,
            fontSize: '0.625rem',
            letterSpacing: '0.09em',
            color: palette.textMuted,
          }}
        >
          APPROXIMATE - NOT TO SCALE
        </Typography>
      </Box>

      <DataRows rows={LOCATIONS} />
    </Panel>
  );
}

const SCHEDULE_TABS = ['This season', 'Past', 'Private bookings'];

const SCHEDULE: Record<string, DataRow[]> = {
  'This season': [
    {
      primary: 'Thursday fireworks',
      secondary: 'The Dying Saucer, Point Pleasant',
      trailing: 'Weekly',
    },
    {
      primary: 'Late show',
      secondary: 'The Dying Saucer, Point Pleasant',
      trailing: 'Selected dates',
    },
    {
      primary: 'Walk-up appearances',
      secondary: 'Boardwalk, Point Pleasant',
      trailing: 'Seasonal',
    },
  ],
  Past: [
    {
      primary: 'Summer run',
      secondary: 'The Dying Saucer, Point Pleasant',
      trailing: 'Closed',
    },
    { primary: 'Boardwalk nights', secondary: 'Point Pleasant', trailing: 'Closed' },
  ],
  'Private bookings': [
    { primary: 'Company events', secondary: 'Arranged by the company', trailing: 'On request' },
  ],
};

export function ShowSchedule() {
  const [tab, setTab] = useState(SCHEDULE_TABS[0]);

  return (
    <Panel>
      <Box>
        <Eyebrow>Public entertainment</Eyebrow>
        <SectionHeading>Scheduled shows</SectionHeading>
      </Box>

      {/* Three tabs do not fit one row on a phone; they wrap rather than overflow. */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, width: '100%' }} role="tablist">
        {SCHEDULE_TABS.map((label) => (
          <Tab key={label} label={label} active={label === tab} onClick={() => setTab(label)} />
        ))}
      </Box>

      <DataRows rows={SCHEDULE[tab]} />

      {/* No ticketing, no checkout, no price. */}
      <NoteText>Dates are arranged through the company. This site does not sell tickets.</NoteText>
    </Panel>
  );
}

/** BONES ListItemRow, recoloured and stacked. Used by the map and the schedule. */
function DataRows({ rows }: { rows: DataRow[] }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
      {rows.map((row) => (
        <ListItemRow
          key={row.primary}
          primary={row.primary}
          secondary={row.secondary}
          action={
            <Typography
              sx={{
                fontFamily: tokens.fonts.primary,
                fontSize: '0.875rem',
                fontWeight: 600,
                color: palette.textPrimary,
              }}
            >
              {row.trailing}
            </Typography>
          }
          sx={{
            backgroundColor: palette.pageBg,
            borderBottom: `1px solid ${palette.border}`,
            '&:last-of-type': { borderBottom: 0 },
            '& .MuiTypography-root': { color: palette.textPrimary },
          }}
        />
      ))}
    </Box>
  );
}

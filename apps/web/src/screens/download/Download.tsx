/**
 * Download: the offline build of the game, the downloadable software of the
 * mark. A real page rather than a bare link: what the file is, the version
 * with its size and checksum, what it runs on, how to start it and who
 * publishes it, all read from the release list and the publisher record so
 * the page cannot drift from the build. Nothing here is an installer
 * (October 17, 2026).
 *
 * The newest release is two zips: the game alone, and the same game with the
 * comic's pages in a folder beside it. One row each, in one pattern: what it
 * is, its size, the file, its checksum (November 21, 2026).
 *
 * NEVER DIE GUY
 */

import { Box, Typography, Divider, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import DownloadSharpIcon from '@mui/icons-material/DownloadSharp';
import { tokens } from '../../theme';
import { type } from '../../styles/type';
import { SupportSection } from '../../components/SupportPage';
import { formatSize, releases, type ReleaseFile } from '../../data/releases';
import { PUBLISHER } from '../../data/publisher';
import { trackEvent } from '../../analytics';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';

const mono = { fontFamily: tokens.fonts.mono };

/** One zip of a release: its name, a line on what is in it, the file and its checksum. */
function DownloadFile({ title, line, zip }: { title: string; line: string; zip: ReleaseFile }) {
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography component="h3" sx={{ ...type.subheading, color: tokens.colors.text.primary, m: 0 }}>
          {title}
        </Typography>
        <Typography sx={{ ...mono, fontSize: 13, color: tokens.colors.text.secondary }}>
          {formatSize(zip.size)}
        </Typography>
      </Box>
      <Typography component="p" sx={{ mt: 0.5, mb: '0 !important' }}>
        {line}
      </Typography>
      <Box
        component="a"
        href={`/downloads/${zip.file}`}
        download
        onClick={() => trackEvent('download_click', { file: zip.file })}
        sx={{
          mt: 2,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 1,
          px: 2.5,
          py: 1.25,
          borderRadius: 1.5,
          bgcolor: tokens.colors.primary,
          color: tokens.colors.text.primary,
          textDecoration: 'none',
          fontWeight: 600,
          // A long file name breaks inside the button on a phone rather than pushing the card wide.
          overflowWrap: 'anywhere',
          // A brand red surface changes nothing on hover but the cursor.
        }}
      >
        <DownloadSharpIcon fontSize="small" />
        {zip.file}
      </Box>
      <Typography sx={{ ...mono, fontSize: 12, color: tokens.colors.text.disabled, mt: 2, wordBreak: 'break-all' }}>
        SHA-256 {zip.sha256}
      </Typography>
    </Box>
  );
}

export function Download() {
  usePageTitle(PAGE_TITLES.download);
  const latest = releases[0];

  return (
    <Box
      sx={{
        // The support pages' reading column (SupportPage), with the wordmark over the title.
        maxWidth: 640,
        mx: 'auto',
        color: tokens.colors.text.secondary,
        '& p': { ...type.body1, mb: 2 },
        '& p a': { color: tokens.colors.text.primary, textUnderlineOffset: '3px' },
        '& ul, & ol': { pl: 3, lineHeight: 1.8 },
        '& li': { mb: 1 },
      }}
    >
      {/* The drawn wordmark, as the home page draws it: a named background, not an img. */}
      <Box
        role="img"
        aria-label="Never Die Guy"
        sx={{
          display: 'block',
          width: '100%',
          maxWidth: 220,
          aspectRatio: '1233.28 / 722',
          backgroundImage: 'url(/logos/never-die-guy-stacked-tm-white.svg)',
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'left center',
          mb: { xs: 3, sm: 4 },
        }}
      />
      <Typography variant="h1" sx={{ ...type.articleTitle, color: tokens.colors.text.primary, mb: { xs: 1.5, sm: 2 } }}>
        Download the game
      </Typography>
      <Typography component="p" sx={{ ...type.intro, mb: { xs: 2.5, sm: 3 } }}>
        The dice table from NEVER DIE GUY, as a file you keep.
      </Typography>

      {latest ? (
        <Box
          sx={{
            p: 3,
            borderRadius: 2,
            bgcolor: tokens.colors.background.paper,
            border: `1px solid ${tokens.colors.border}`,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
            <Typography component="h2" sx={{ ...type.subheading, color: tokens.colors.text.primary, m: 0 }}>
              Version {latest.version}
            </Typography>
            <Typography sx={{ ...mono, fontSize: 13, color: tokens.colors.text.secondary }}>
              {latest.date}
            </Typography>
          </Box>

          <DownloadFile title="The game" line="The dice table, in one file." zip={latest} />
          {latest.withComic && (
            <>
              <Divider sx={{ my: 2.5, borderColor: tokens.colors.border }} />
              <DownloadFile
                title="The game with the comic"
                line="The same file, with Volume 1 of the comic in a folder beside it."
                zip={latest.withComic}
              />
            </>
          )}

          {latest.notes.length > 0 && (
            <>
              <Divider sx={{ my: 2.5, borderColor: tokens.colors.border }} />
              <Typography component="h3" sx={{ ...type.subheading, color: tokens.colors.text.primary, mb: 1 }}>
                What changed
              </Typography>
              <Box component="ul" sx={{ m: 0 }}>
                {latest.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </Box>
            </>
          )}
        </Box>
      ) : (
        <Box
          sx={{
            p: 3,
            borderRadius: 2,
            bgcolor: tokens.colors.background.paper,
            border: `1px dashed ${tokens.colors.border}`,
          }}
        >
          <Typography component="p" sx={{ m: 0 }}>
            No build has been cut yet. The browser version is playable now at{' '}
            <Link component={RouterLink} to="/play">Play game</Link>.
          </Typography>
        </Box>
      )}

      <SupportSection title="Runs on">
        <Typography component="p">
          Windows, macOS and Linux computers, in a current Chrome, Edge, Firefox or Safari.
          One file, no installer, nothing to sign in to. It is not a phone or console app.
        </Typography>
      </SupportSection>

      <SupportSection title="How to start it">
        <Box component="ol" sx={{ m: 0, mb: 2 }}>
          <li>Unzip the folder.</li>
          <li>Open NEVER DIE GUY.html. It opens in your browser and plays offline.</li>
          <li>Press New game.</li>
        </Box>
        <Typography component="p">
          Space or Enter rolls and continues, B banks, R presses, Escape pauses. Nothing is saved past the window.
        </Typography>
        {latest?.withComic && (
          <Typography component="p">
            With the comic, keep the comic folder beside the file. The start screen then has a link, Read Volume 1.
          </Typography>
        )}
      </SupportSection>

      <SupportSection title="Published by">
        <Typography component="p">
          {PUBLISHER.legalName}, doing business as{' '}
          <Link href={PUBLISHER.url} target="_blank" rel="noopener noreferrer">{PUBLISHER.tradeName}</Link>.
        </Typography>
        <Typography component="p">
          {PUBLISHER.mark} is a trademark of {PUBLISHER.legalName}.
        </Typography>
      </SupportSection>

      {releases.length > 1 && (
        <SupportSection title="Earlier versions">
          {releases.slice(1).map((r) => (
            <Box
              key={r.version}
              sx={{ display: 'flex', gap: 2, py: 1.25, borderTop: `1px solid ${tokens.colors.border}`, flexWrap: 'wrap' }}
            >
              <Box component="a" href={`/downloads/${r.file}`} download onClick={() => trackEvent('download_click', { file: r.file })} sx={{ minWidth: 80, color: tokens.colors.text.primary }}>
                {r.version}
              </Box>
              <Typography sx={{ ...mono, fontSize: 13, color: tokens.colors.text.disabled }}>
                {r.date} · {formatSize(r.size)}
              </Typography>
            </Box>
          ))}
        </SupportSection>
      )}
    </Box>
  );
}

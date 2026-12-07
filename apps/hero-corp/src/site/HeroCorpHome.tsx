import { useEffect, useRef, useState } from 'react';
import { Box, Button, Container, Typography, useMediaQuery } from '@mui/material';
import { BaseCard, Chip } from '@neverdieguy/ui';
import { tokens } from '@neverdieguy/tokens';
import { HeroCorpShell } from './HeroCorpShell';
import { ImageSlot } from './ImageSlot';
import { useHeroCorpTheme } from './palette';
import {
  BodyText,
  CardTitle,
  CorporateCard,
  Eyebrow,
  Grid,
  SectionHeading,
  sectionSx,
} from './primitives';
import { about, company, heroImage, promotion, services, updates } from './content';

/**
 * HERO CORP corporate home.
 *
 * Reads as a company website first. The satire is carried by what the company
 * says it does, not by the layout commenting on it, so there is no aside
 * explaining the joke and no fourth-wall copy. Content lives in `content.ts`,
 * colour in `palette.ts`, type and surfaces in `primitives.tsx`; this file is
 * composition only.
 */

function HeroBanner() {
  const { palette, mode } = useHeroCorpTheme();
  const hasPhoto = Boolean(heroImage.src);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { defaultMatches: true });
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const showVideo = !reduceMotion && !videoFailed;

  return (
    <ImageSlot spec={heroImage} overlay>
      {/*
        The gradient and sun are the stand-in sky, drawn only while no
        photograph is selected. With one in place they would paint straight
        over it, so the banner falls back to the scrim alone.
      */}
      <Box
        id="hero-corp-top"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          background: hasPhoto ? 'transparent' : palette.heroGradient,
        }}
      >
        {showVideo && (
          <Box
            component="video"
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={heroImage.src}
            src="/video/hero-corp-skyway-loop-v001.mp4"
            aria-hidden="true"
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => setVideoFailed(true)}
            sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )}
        {!hasPhoto && (
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              left: '50%',
              bottom: '-14%',
              transform: 'translateX(-50%)',
              width: { xs: 260, md: 420 },
              height: { xs: 260, md: 420 },
              borderRadius: '50%',
              background: palette.heroSun,
              opacity: 0.8,
            }}
          />
        )}
        {/* Scrim keeps the headline above the AA contrast floor across the
            whole width of the gradient, including the bright horizon. */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            background: hasPhoto ? palette.heroPhotoScrim : palette.heroScrim,
          }}
        />
        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          {/* The phone gets a shorter banner: the tagline and one paragraph, then the page. */}
          <Box sx={{ py: { xs: 9, md: 15 }, pb: { xs: 11, md: 18 }, maxWidth: 720, mx: 'auto', textAlign: 'center' }}>
            {/*
              The drawn tagline, not set type. It is outlined Helvetica Neue LT
              Std 55 Roman from the logo pack, which the site does not load, so
              rendering it as text would silently substitute Inter. Kept as the
              h1 with alt text, so the page still has one real heading.

              Black and white are the corporate versions; the red master in the
              pack is not used on this surface.
            */}
            {/*
              Each line of the supplied outlined master is centered by moving
              its existing group. The letterforms are unchanged.
            */}
            <Box component="h1" sx={{ m: 0, mb: 4 }}>
              <Box
                component="img"
                src={
                  mode === 'light'
                    ? '/logos/hero-corp-tagline-centered-black-v001.svg'
                    : '/logos/hero-corp-tagline-centered-white-v001.svg'
                }
                alt={company.tagline}
                sx={{
                  display: 'block',
                  width: '100%',
                  // Sized to the glyphs now that the margin is gone, so the
                  // lettering stays the size it was before the trim.
                  maxWidth: { xs: 272, md: 416 },
                  mx: 'auto',
                  height: 'auto',
                }}
              />
            </Box>
            <Typography
              sx={{
                fontFamily: tokens.fonts.primary,
                fontSize: { xs: '1.0625rem', md: '1.375rem' },
                lineHeight: 1.6,
                color: palette.heroTextSecondary,
                maxWidth: 560,
                mx: 'auto',
              }}
            >
              {company.heroIntro}
            </Typography>
          </Box>
        </Container>
        {showVideo && (
          <Button
            size="small"
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              if (video.paused) void video.play().catch(() => setVideoFailed(true));
              else video.pause();
            }}
            sx={{
              position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
              color: palette.heroText, fontFamily: tokens.fonts.primary, fontSize: '0.875rem',
              textTransform: 'none', backgroundColor: palette.pageBg,
              border: `1px solid ${palette.border}`, px: 1.5,
              '&:hover': { backgroundColor: palette.surface },
              '&:focus-visible': { outline: `2px solid ${palette.focus}`, outlineOffset: 3 },
            }}
          >
            {playing ? 'Pause background' : 'Play background'}
          </Button>
        )}
      </Box>
    </ImageSlot>
  );
}

function AboutSection() {
  return (
    <Box component="section" id="company" aria-labelledby="company-heading" sx={sectionSx}>
      <Container maxWidth="lg">
        <Eyebrow>The company</Eyebrow>
        <Box id="company-heading">
          <SectionHeading>{about.heading}</SectionHeading>
        </Box>
        <Box sx={{ maxWidth: 720, display: 'flex', flexDirection: 'column', gap: 2.5, mb: 5 }}>
          {about.paragraphs.map((paragraph) => (
            <BodyText key={paragraph.slice(0, 32)} size="large">
              {paragraph}
            </BodyText>
          ))}
        </Box>
        <ImageSlot spec={about.image} />
      </Container>
    </Box>
  );
}

function ServicesSection() {
  const { palette } = useHeroCorpTheme();
  return (
    <Box
      component="section"
      id="services"
      aria-labelledby="services-heading"
      sx={{ ...sectionSx, backgroundColor: palette.surface }}
    >
      <Container maxWidth="lg">
        <Eyebrow>Services</Eyebrow>
        <Box id="services-heading">
          <SectionHeading>What we do</SectionHeading>
        </Box>
        <Grid>
          {services.map((service) => (
            <CorporateCard key={service.id}>
              <Box sx={{ width: '100%', mb: 0.5 }}>
                <ImageSlot spec={service.image} />
              </Box>
              <CardTitle>{service.title}</CardTitle>
              <BodyText>{service.body}</BodyText>
            </CorporateCard>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

function PromotionSection() {
  const { palette } = useHeroCorpTheme();
  return (
    <Box component="section" id="promotion" aria-labelledby="promotion-heading" sx={sectionSx}>
      <Container maxWidth="lg">
        <BaseCard
          sx={{
            p: { xs: 3, md: 5 },
            display: 'grid',
            gap: { xs: 3, md: 5 },
            gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' },
            alignItems: 'center',
            backgroundColor: palette.surfaceRaised,
            border: `1px solid ${palette.border}`,
          }}
        >
          <Box>
            <Eyebrow>{promotion.eyebrow}</Eyebrow>
            <Box id="promotion-heading">
              <SectionHeading>{promotion.title}</SectionHeading>
            </Box>
            <Box sx={{ mb: 3 }}>
              <BodyText size="large">{promotion.body}</BodyText>
            </Box>
            {/* Show details only. No ticketing, no checkout, and no control that
                pretends to perform a real action. */}
            <Box
              component="dl"
              sx={{
                m: 0,
                p: { xs: 2.5, md: 3 },
                borderRadius: `${tokens.radius.lg}px`,
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              {promotion.details.map((detail) => (
                <Box key={detail.label}>
                  <Typography
                    component="dt"
                    sx={{
                      fontFamily: tokens.fonts.primary,
                      fontSize: '0.8125rem',
                      lineHeight: 18 / 13,
                      fontWeight: 600,
                      color: palette.textMuted,
                      mb: 0.5,
                    }}
                  >
                    {detail.label}
                  </Typography>
                  <Typography
                    component="dd"
                    sx={{
                      m: 0,
                      fontFamily: tokens.fonts.primary,
                      fontSize: '1rem',
                      lineHeight: 1.5,
                      color: palette.textPrimary,
                    }}
                  >
                    {detail.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
          <ImageSlot spec={promotion.image} />
        </BaseCard>
      </Container>
    </Box>
  );
}

function UpdatesSection() {
  const { palette } = useHeroCorpTheme();
  return (
    <Box
      component="section"
      id="updates"
      aria-labelledby="updates-heading"
      sx={{ ...sectionSx, backgroundColor: palette.surface }}
    >
      <Container maxWidth="lg">
        <Eyebrow>Corporate updates</Eyebrow>
        <Box id="updates-heading">
          <SectionHeading>From the company</SectionHeading>
        </Box>
        <Grid>
          {updates.map((update) => (
            <CorporateCard key={update.id}>
              {/* BONES Chip, recoloured off its semantic ramp to the neutral
                  palette. The category reads by position, not by hue. */}
              <Chip
                label={update.category}
                variant="outline"
                sx={{ borderColor: palette.border, color: palette.textMuted }}
              />
              <CardTitle>{update.title}</CardTitle>
              <BodyText>{update.body}</BodyText>
            </CorporateCard>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

export function HeroCorpHome() {
  // index.html already titles the document HERO CORP, so this route only needs
  // to claim the title while it is mounted and hand it back on the way out.
  // (It mattered more when this site was mounted inside another app; on its own
  // hostname the fallback title is already correct.)
  useEffect(() => {
    const previousTitle = document.title;
    document.title = company.name;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <HeroCorpShell>
      <HeroBanner />
      <AboutSection />
      <ServicesSection />
      <PromotionSection />
      <UpdatesSection />
    </HeroCorpShell>
  );
}

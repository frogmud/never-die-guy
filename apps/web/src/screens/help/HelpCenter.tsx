import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Accordion, AccordionDetails, AccordionSummary, Box, Link, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreSharp';
import { Button, TextField, Textarea } from '@neverdieguy/ui';
import { tokens } from '../../theme';
import { type } from '../../styles/type';
import { HelpArticle, HelpLinks, HelpSection } from './HelpArticle';
import { HelpClip } from './HelpClip';
import { CONTACT, contactMailto } from './contact-mail';
import { TABLE_PATH } from '../table/arcade';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';

const sections = [
  { id: 'reading', title: 'Reading the comic' },
  { id: 'game', title: 'Playing the games' },
  { id: 'faq', title: 'Questions' },
  { id: 'contact', title: 'Contact' },
];

const questions = [
  { question: 'Do I need to play the game to read the comic?', answer: 'No. All eight issues of Volume 1 are free to read. Choose Comic in the site menu to open the shelf.' },
  { question: 'Does Diepedia have spoilers?', answer: 'Yes. Issue guides cover the events of each issue. Articles can reveal what happens later in Volume 1.' },
  { question: 'Can I pick up where I left off?', answer: 'Choose Continue reading on the comic shelf. Your place and bookmarks stay in the browser where you read. Clearing site data removes them, and private browsing may keep them for only one visit.' },
  { question: 'Can I save a game?', answer: 'Reloading ends the game in progress. Bills already in your wallet survive a reload and stay with this tab until you close it.' },
  { question: 'What if a page gets stuck?', answer: 'Copy the page address before you reload. If it happens again, use Contact below and include the address, your browser and what you did just before it stopped.' },
];

function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h3" sx={{ color: tokens.colors.text.primary, mb: 1 }}>{title}</Typography>
      {children}
    </Box>
  );
}

function Keys({ rows }: { rows: [string, string][] }) {
  return (
    <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', columnGap: 3, rowGap: 1, my: 2, '& dt': { ...type.body1, fontFamily: tokens.fonts.mono, color: tokens.colors.text.primary }, '& dd': { ...type.body1, m: 0 } }}>
      {rows.map(([key, what]) => <Box key={key} sx={{ display: 'contents' }}><dt>{key}</dt><dd>{what}</dd></Box>)}
    </Box>
  );
}

/**
 * The dice table's clip (November 21, 2026): a roll that scores 1, a press
 * that beats it for 12, and the bank, recorded from the live table.
 */
function TableClip() {
  return (
    <HelpClip
      src="/assets/help/dice-table.mp4"
      poster="/assets/help/dice-table-poster.webp"
      width={1280}
      height={932}
      label="The dice table: a pair scores 1, a press beats it for 12, and the 12 is banked."
    />
  );
}

function ContactForm() {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const send = (event: FormEvent) => {
    event.preventDefault();
    window.location.href = contactMailto({ name, subject, message });
  };
  return (
    <Box component="form" ref={form} onSubmit={send} sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
      <TextField size="medium" label="Your name" value={name} onChange={setName} placeholder="Optional" />
      <TextField size="medium" label="Subject" value={subject} onChange={setSubject} placeholder="Issue, article or game" />
      <Textarea value={message} onChange={setMessage} rows={6} placeholder="What would you like us to know?" />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Button variant="contained" disabled={!message.trim()} onClick={() => form.current?.requestSubmit()}>Open email draft</Button>
        <Typography component="span" sx={{ ...type.label, color: tokens.colors.text.secondary }}>
          Review and send the draft in your email app, or write to <Link href={`mailto:${CONTACT}`}>{CONTACT}</Link>.
        </Typography>
      </Box>
    </Box>
  );
}

export function HelpCenter() {
  usePageTitle(PAGE_TITLES.help);
  const { hash } = useLocation();
  // The address names a section; land on it, after the route's own scroll.
  useEffect(() => {
    const id = hash.replace('#', '');
    if (!id) return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  return (
    <HelpArticle title="Help" intro="Find your page in Volume 1, learn the brawler's buttons and what a roll pays, or send a question.">
      <Box component="nav" aria-label="On this page" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
        {sections.map((s) => (
          <Link key={s.id} component={RouterLink} to={`#${s.id}`} sx={{ ...type.body2, px: 1.5, py: 0.5, borderRadius: 999, border: `1px solid ${tokens.colors.border}`, textDecoration: 'none', '&:hover': { borderColor: tokens.colors.text.secondary } }}>{s.title}</Link>
        ))}
      </Box>

      <HelpSection id="reading" title="Reading the comic">
        <Typography component="p">
          Volume 1 is eight issues. Pick one from the comic shelf and it opens on its own cover, with its pages numbered from 1. To bring up the reader toolbar, move your pointer to the top of the page or tap the top edge on a touch screen.
        </Typography>
        <Sub title="Turn pages or scroll">
          <Typography component="p">
            Read from left to right. On a wide screen, two facing pages sit side by side. Hold your phone upright to turn one page at a time. Use the arrows or swipe left to turn the page.
          </Typography>
          <Typography component="p">
            For a continuous column of pages, open <strong>Aa</strong> (Reading options) and turn on <strong>Scroll single pages</strong>. Switch it off to go back to page turns.
          </Typography>
        </Sub>
        <Sub title="Find a page">
          <Typography component="p">
            The filmstrip along the bottom shows one issue in miniature: the one you are reading. Drag across the thumbnails to preview the art and page numbers. Release to open that spread.
          </Typography>
          <Typography component="p">
            At an issue's last page, <strong>Next thread</strong> opens the next issue on its cover.
          </Typography>
          <Typography component="p">
            In the toolbar, <strong>Contents</strong> has three tabs. <strong>Issues</strong> lists the eight by name, <strong>Pages</strong> shows the whole book as a grid of artwork, and <strong>Saved</strong> holds the spreads you mark with the bookmark icon.
          </Typography>
        </Sub>
        <Sub title="Reader shortcuts">
          <Keys rows={[['← / →', 'Turn back or forward in page-turn mode'], ['Home / End', 'Jump to the first or last page of the issue in page-turn mode'], ['B', 'Add or remove a bookmark'], ['Space', 'Hide or show the filmstrip'], ['Escape', 'Show the filmstrip']]} />
        </Sub>
        <Sub title="Share a spread">
          <Typography component="p">
            Open the spread and copy the address from your browser. A Diepedia citation can take you there too. On a phone, use Back to return to the article. On a desktop, the reader opens in a separate window or tab.
          </Typography>
        </Sub>
        <HelpLinks links={[{ title: 'Read Volume 1', to: '/read' }]} />
      </HelpSection>

      <HelpSection id="game" title="Playing the games">
        <Typography component="p">
          Play has two games. It opens on the brawler, and the dice table is one button away: <strong>Roll dice</strong>, on the brawler's first screen.
        </Typography>
        <Sub title="The brawler">
          <Typography component="p">
            A side brawler: one lead, one skyway, dice on legs. Change the lead with the arrows: Never Die Guy, Stitch-Up Girl, or Keith Man and Mr. Kevin. Choose <strong>Head out</strong> to start.
          </Typography>
          <Keys rows={[['Arrows / WASD', 'Move'], ['Z', 'Hit'], ['X', 'Jump'], ['C', 'Special'], ['V', 'Dash'], ['Enter', 'Pause or resume']]} />
          <Typography component="p">
            On a phone, a pad and four buttons sit under the screen. A controller works too.
          </Typography>
          <Typography component="p">
            A run ends on a receipt: bills, knockouts, time and continues. The bills go in your wallet.
          </Typography>
        </Sub>
        <Sub title="The brawler's panel">
          <Typography component="p">
            <strong>Controls</strong> lists every move, for the keys and for a controller. <strong>Options</strong> holds the game's three settings. On a phone, both are behind the button in the bar under the screen: <strong>Menu</strong>, or <strong>Pause</strong> during a fight.
          </Typography>
          <ul>
            <li><strong>Speed</strong>: Normal, Turbo or Turbo 2. The same fight, sooner.</li>
            <li><strong>Buttons</strong>: Type A, B or C. Each is a whole layout, and Controls shows the one you chose.</li>
            <li><strong>Gore</strong>: on, a blow that lands throws paint, and the paint stays on the floor.</li>
          </ul>
          <Typography component="p">
            Your browser keeps all three. None of them makes the fight easier or harder.
          </Typography>
        </Sub>
        <Sub title="Getting to the dice table">
          <Typography component="p">
            Choose <strong>Roll dice</strong> on the brawler's first screen. At the table, play the house or pass the screen to a friend. Choose <strong>How to play</strong> on the start screen to open the Rules tab.
          </Typography>
        </Sub>
        <Sub title="What a roll pays">
          <Typography component="p">
            Roll three dice. With a pair, read the die that stands alone: two 4s and a 6 score 6.
          </Typography>
          <ul>
            <li><strong>Three of a kind</strong> scores 8.</li>
            <li><strong>4-5-6</strong> banks 10 bills on your first roll. On a press, it banks 10 times the raised multiplier.</li>
            <li><strong>1-2-3</strong> ends your round with nothing.</li>
            <li><strong>Any other roll without a pair</strong> gives you a free reroll, even on a press.</li>
          </ul>
        </Sub>
        <Sub title="Bank or press">
          <Typography component="p">
            After you score, Bank or Press. Bank keeps the money. Press rolls again to beat your score: each press that beats it raises the bills, 1, 2, 5, then 10 each. A press that doesn't beat it loses everything on the table.
          </Typography>
          <Box component="figure" sx={{ m: 0, my: 2.5 }}>
            <TableClip />
            <Typography component="figcaption" sx={{ ...type.label, color: tokens.colors.text.secondary, mt: 1 }}>
              A pair with a 1 puts one bill on the table. The press throws a 6 and raises the bill to 2, so Bank 12 takes twelve.
            </Typography>
          </Box>
          <Keys rows={[['Space / Enter', 'Roll or continue'], ['B', 'Bank'], ['R', 'Press'], ['Escape', 'Pause or resume']]} />
        </Sub>
        <Sub title="Winning a match">
          <Typography component="p">
            Each seat gets five rounds. The higher total wins. If the totals match, play one more round each until someone leads.
          </Typography>
        </Sub>
        <Sub title="Between games">
          <Typography component="p">
            The ads come from HERO CORP, the company in the comic. Choose <strong>Continue</strong> to leave a table ad. If the company makes you an offer after a loss, either answer lets you keep playing.
          </Typography>
        </Sub>
        <HelpLinks links={[{ title: 'Play the brawler', to: '/play' }, { title: 'Play the dice table', to: TABLE_PATH }]} />
      </HelpSection>

      <HelpSection id="faq" title="Questions">
        <Box sx={{ mt: 1 }}>
          {questions.map(({ question, answer }) => (
            <Accordion key={question} disableGutters elevation={0} square sx={{ bgcolor: tokens.colors.background.paper, border: `1px solid ${tokens.colors.border}`, '&:not(:last-of-type)': { borderBottom: 0 }, '&:first-of-type': { borderRadius: '12px 12px 0 0' }, '&:last-of-type': { borderRadius: '0 0 12px 12px' }, '&::before': { display: 'none' }, '& .MuiAccordion-heading': { borderRadius: 'inherit' }, '&.Mui-expanded .MuiAccordion-heading': { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 } }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: tokens.colors.text.secondary }} />} sx={{ px: 2.5, minHeight: 56, borderRadius: 'inherit', '& .MuiAccordionSummary-content': { my: 1.5 } }}>
                <Typography component="h3" sx={{ ...type.body1, fontWeight: 500, color: tokens.colors.text.primary, m: 0 }}>{question}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 2.5, pt: 0, pb: 2.5 }}>
                <Typography component="p" sx={{ mb: '0 !important' }}>{answer}</Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      </HelpSection>

      <HelpSection id="contact" title="Contact">
        <Typography component="p">
          For a comic question, include the issue and page. For a Diepedia correction, name the article and quote the passage. For a game problem, tell us your last move and what happened next.
        </Typography>
        <ContactForm />
      </HelpSection>
    </HelpArticle>
  );
}

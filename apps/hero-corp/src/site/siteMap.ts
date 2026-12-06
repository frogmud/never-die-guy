import type { ImageSlotSpec } from './ImageSlot';

/**
 * HERO CORP site map and page content.
 *
 * Structured like a large public company's website: a handful of top-level
 * sections, each hiding several thin pages, most of which tell you almost
 * nothing. That sprawl is the point. The company's real outputs are hero
 * labour sold to an unnamed customer and recovered material that goes into
 * restricted custody, none of which a public site would show, so what is left
 * is navigation, values, and photographs.
 *
 * The same boundaries as `content.ts` apply to every string here:
 *
 * - No mention of the comic, the reader, issues, the creator, or the print
 *   shop, and no link off this surface.
 * - Story scope is the company BEFORE the Point Pleasant Disaster.
 * - Nothing transacts. No ticket, no share purchase, no membership, and no
 *   field whose value reaches a server. The three interactive panels look like
 *   working controls and are not: the enquiry form posts nowhere, the schedule
 *   sells nothing, and the map resolves to no address. A visitor can fill the
 *   form in and press the button, and the company still cannot be reached,
 *   which is both safer than a real endpoint and a better joke.
 * - No invented figures. No headcount, revenue, ticker, or share price,
 *   because a number printed here would read as new canon and, in the investor
 *   section, as a real financial claim. The history timeline is the single
 *   exception and may carry years, since a corporate history without dates is
 *   not a history. Those dates ARE a canon claim about how long the company has
 *   existed, so they are the creator's to confirm, not a detail to adjust
 *   casually.
 *
 * Every string is draft, pending the creator's editorial pass.
 */

export type PageBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'list'; items: string[] }
  /** A card may lead with a photograph. An odd count that is not a row of three sets its first card across the row. */
  | { kind: 'cards'; items: { title: string; body: string; image?: ImageSlotSpec }[] }
  | { kind: 'image'; spec: ImageSlotSpec }
  | { kind: 'imageRow'; specs: ImageSlotSpec[] }
  /** A quiet closing statement, set smaller than body copy. */
  | { kind: 'note'; text: string }
  /*
    The three interactive panels. Their content is fixed and lives with the
    component in `interactive.tsx`, so these carry no data - a page declares
    that the panel appears, not what is in it.
  */
  | { kind: 'form' }
  | { kind: 'map' }
  | { kind: 'schedule' }
  /**
   * Company history. The single exception to the no-figures rule, and the only
   * block whose copy may carry a year: a corporate history with no dates is not
   * a history. The exception is the `year` field alone - entry titles and
   * bodies stay digit-free like everything else, and the guard enforces that.
   */
  | { kind: 'timeline'; entries: { year: string; title: string; body: string }[] };

export interface CorporatePage {
  /** Path under `/hero-corp/`. */
  path: string;
  title: string;
  /** Single sentence under the title. */
  lead: string;
  /**
   * One block set beside the page header instead of below it, splitting the
   * top of the page in two. For a page whose real content is a single panel,
   * stacking the panel under a short header leaves half the width empty.
   */
  aside?: PageBlock;
  /**
   * Blocks that belong with the header rather than after it, rendered under
   * the lead in the left column. Only meaningful alongside an `aside`, where
   * they keep the two columns closer in height.
   */
  intro?: PageBlock[];
  blocks: PageBlock[];
}

export interface SiteSection {
  id: string;
  label: string;
  /** One line describing the section, shown in the menu panel. */
  summary: string;
  pages: CorporatePage[];
}

export const siteMap: SiteSection[] = [
  {
    id: 'company',
    label: 'Company',
    summary: 'Who we are and how the company is run.',
    pages: [
      {
        path: 'company',
        title: 'Our company',
        lead: 'HERO CORP employs heroes and puts them to work.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Our staff handle dispatch, transport, retrieval, and the return of recovered material. Assignments are matched to the hero, and every crew has support from the moment they leave the building.',
          },
          {
            kind: 'image',
            spec: {
              id: 'company-hq',
              label: 'HERO CORP tower in Jersey City, New Jersey',
              ratio: '16 / 9',
              src: '/photography/places/headquarters-v001.webp',
              note: 'The stepped upper tower overlooking the river.',
            },
          },
          {
            kind: 'paragraph',
            text: 'Our people are also public figures. Their careers, their appearances, and the shows they perform are part of what this company does, and we manage that work with the same care we give a field assignment.',
          },
          { kind: 'heading', text: 'What guides us' },
          {
            kind: 'list',
            items: [
              'Answer the call.',
              'Return what is recovered.',
              'Keep the crew working.',
              'Account for everything.',
            ],
          },
        ],
      },
      {
        path: 'company/leadership',
        title: 'Leadership',
        lead: 'The company is directed by its board and its operations office.',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                title: 'The Directors',
                body: 'The executive body of HERO CORP. The Directors meet on the restricted level of headquarters and hold authority over material recovered by the company.',
              },
              {
                title: 'Office of the General',
                body: 'Assignments, crew classification, and the obligations a crew carries are managed from this office.',
              },
            ],
          },
          {
            kind: 'imageRow',
            specs: [
              {
                id: 'leadership-board',
                label: 'The Directors’ boardroom with its long conference table',
                ratio: '16 / 9',
                src: '/photography/places/directors-boardroom-v001.webp',
                note: 'The empty boardroom on the restricted level.',
              },
              {
                id: 'leadership-operations',
                label: 'The penthouse office at the top of the HERO CORP tower',
                ratio: '16 / 9',
                src: '/photography/places/penthouse-v001.webp',
                note: 'The executive desk with the river and skyline beyond its windows.',
              },
            ],
          },
          {
            kind: 'note',
            text: 'Further biographies are held by the office of the Directors and are made available to employees on request.',
          },
        ],
      },
      {
        path: 'company/headquarters',
        title: 'Headquarters',
        lead: 'One building in Jersey City holds every part of the company.',
        blocks: [
          {
            kind: 'image',
            spec: {
              id: 'company-headquarters-tower',
              label: 'HERO CORP, Jersey City, NJ',
              ratio: '16 / 9',
              src: '/photography/places/headquarters-v001.webp',
            },
          },
          {
            kind: 'paragraph',
            text: 'Visitors arrive at reception and pass through screening before going further. Employees and claimants are directed from the front desk to the counter that handles their matter.',
          },
          {
            kind: 'image',
            spec: {
              id: 'company-headquarters-lobby',
              label: 'HERO CORP entrance with its curved canopy and security booth',
              ratio: '16 / 9',
              src: '/photography/places/entrance-v001.webp',
              note: 'The headquarters entrance, viewed from the street.',
            },
          },
          {
            kind: 'paragraph',
            text: 'Secure receiving takes controlled deliveries from the field through its own corridor. Recovered material is logged on arrival and held until the office of the Directors releases it.',
          },
          {
            kind: 'image',
            spec: {
              id: 'company-headquarters-receiving',
              label: 'Secure receiving',
              ratio: '16 / 9',
              src: '/photography/places/secure-receiving-v001.webp',
            },
          },
          {
            kind: 'paragraph',
            text: 'The recovery lab occupies its own floor, with intake scheduled against each assignment. An enclosed skyway links the upper floors to the street so crews can leave without crossing the lobby.',
          },
          {
            kind: 'imageRow',
            specs: [
              {
                id: 'company-headquarters-recovery',
                label: 'The recovery lab',
                ratio: '3 / 2',
                src: '/photography/places/recovery-lab-v001.webp',
              },
              {
                id: 'company-headquarters-skyway',
                label: 'The enclosed skyway',
                ratio: '3 / 2',
                src: '/photography/places/skyway-v001.webp',
              },
            ],
          },
          {
            kind: 'paragraph',
            text: 'The Directors meet on the restricted level. The office of the General sits above it and is reached through the same elevators, by appointment.',
          },
          {
            kind: 'imageRow',
            specs: [
              {
                id: 'company-headquarters-boardroom',
                label: 'The boardroom',
                ratio: '16 / 9',
                src: '/photography/places/directors-boardroom-v001.webp',
              },
              {
                id: 'company-headquarters-penthouse',
                label: 'The penthouse office',
                ratio: '16 / 9',
                src: '/photography/places/penthouse-v001.webp',
              },
            ],
          },
          {
            kind: 'note',
            text: 'The building is not open to the public beyond reception.',
          },
        ],
      },
      {
        path: 'company/values',
        title: 'Values',
        lead: 'Four commitments, applied to every assignment.',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                title: 'Answer the call',
                body: 'When the company accepts an assignment, a crew goes. Distance is a scheduling matter, not a reason to decline.',
              },
              {
                title: 'Return what is recovered',
                body: 'Material recovered in the field belongs in secure receiving. It is logged on arrival and held until it is released.',
              },
              {
                title: 'Keep the crew working',
                body: 'A hero off the roster helps nobody. Recovery exists so that people come back to work.',
              },
              {
                title: 'Account for everything',
                body: 'Equipment, damage, recovery, and time are recorded against the assignment and settled through the crew account.',
              },
            ],
          },
        ],
      },
      {
        path: 'company/history',
        title: 'History',
        lead: 'The company has been placing heroes in the field for some time.',
        blocks: [
          {
            kind: 'image',
            spec: {
              id: 'history-archive',
              label: 'Archive photograph',
              ratio: '3 / 2',
              src: '/photography/history-archive.webp',
              note: 'Something old and institutional. A filing room, a lobby, a stairwell.',
            },
          },
          /*
            The company predates the work it is known for. It begins as a
            salvage concern and becomes a hero employer by degrees, which is
            why none of these entries announces a hero: the word arrives late
            and without ceremony, the way a job title does.

            Scope is the company BEFORE the Point Pleasant Disaster, so the
            timeline stops at ordinary business.
          */
          {
            kind: 'timeline',
            entries: [
              {
                year: '1884',
                title: 'Founded as a salvage concern',
                body: 'The company is established on the Jersey City waterfront to recover cargo from wrecks in the harbor. It is paid by the ton and asks very little about what it lifts.',
              },
              {
                year: '1902',
                title: 'Secure receiving opens',
                body: 'A bonded room is added to the yard after a client declines to identify a recovered item. Everything brought in is logged against the job that found it. The practice has not changed.',
              },
              {
                year: '1937',
                title: 'The Directors take the company private',
                body: 'Ownership consolidates and the executive body takes the name it still uses. Board business moves to the restricted level and stops appearing in the yard ledgers.',
              },
              {
                year: '1961',
                title: 'Recovery and repair established',
                body: 'The company begins repairing its own people rather than replacing them, on the reasoning that a trained crew is harder to source than equipment. Costs are settled through the crew account.',
              },
              {
                year: '1978',
                title: 'Field assignments formalized',
                body: 'Work is matched to the person doing it, classified, and dispatched from one office. The arrangement is popular with clients and has been the shape of the business since.',
              },
              {
                year: '1994',
                title: 'Public entertainment begins',
                body: 'A company crew is booked for a boardwalk appearance at Point Pleasant. The evening is judged a success, and performances become a scheduled part of the work.',
              },
            ],
          },
          {
            kind: 'note',
            text: 'The office of the Directors keeps the company records. Dates before incorporation come from the harbor ledgers and are approximate.',
          },
        ],
      },
    ],
  },
  {
    id: 'what-we-do',
    label: 'What we do',
    summary: 'Field response, recovery, and public entertainment.',
    pages: [
      {
        path: 'what-we-do/field-assignments',
        title: 'Field assignments',
        lead: 'Heroes are dispatched to the work that suits them.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Assignments run from local response to long retrieval work. A crew is matched to the task, briefed, and supported for the duration, however long the duration turns out to be.',
          },
          {
            kind: 'image',
            spec: {
              id: 'field-dispatch',
              label: 'A retrieval casket at the bottom of a cordoned-off street crater',
              ratio: '16 / 9',
              src: '/photography/places/crater-v001.webp',
              note: 'The crater and its retrieval casket, seen from above.',
            },
          },
          {
            kind: 'heading', text: 'On return',
          },
          {
            kind: 'paragraph',
            text: 'Material recovered in the field returns to secure receiving, where it is logged and held. Custody passes to the company on arrival.',
          },
        ],
      },
      {
        path: 'what-we-do/recovery',
        title: 'Recovery and repair',
        lead: 'Our recovery lab returns heroes to service.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Reconstruction, repair, and follow-up care are performed in house by company staff. A hero who can be returned to the roster is returned to the roster.',
          },
          {
            kind: 'image',
            spec: {
              id: 'recovery-lab',
              label: 'Recovery lab with arched windows and steel repair tables',
              ratio: '3 / 2',
              src: '/photography/places/recovery-lab-v001.webp',
              note: 'The empty recovery workshop.',
            },
          },
          {
            kind: 'paragraph',
            text: 'Recovery is scheduled against the assignment it follows, and the cost is settled through the employee crew account.',
          },
          {
            kind: 'paragraph',
            text: 'Personal effects and badges recovered with a hero are logged at intake and returned with the hero. Anything recovered without a hero is held in secure receiving until it can be matched to one.',
          },
        ],
      },
      {
        path: 'what-we-do/entertainment',
        title: 'Public entertainment',
        lead: 'Our heroes perform for audiences across New Jersey.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'The company books the venue, schedules the show, and handles the crowd so that the performers can concentrate on the work.',
          },
          {
            kind: 'image',
            spec: {
              id: 'entertainment-crowd',
              label: 'The Dying Saucer arena at Point Pleasant',
              ratio: '16 / 9',
              src: '/photography/places/dying-saucer-v001.webp',
              note: 'The empty arena with tiered seating and overhead walkways.',
            },
          },
          {
            kind: 'paragraph',
            text: 'Performances are part of a hero career, not an aside to it. Appearances are arranged through the company.',
          },
          // Dates only. The schedule names nights and venues and sells nothing.
          { kind: 'schedule' },
        ],
      },
    ],
  },
  {
    id: 'newsroom',
    label: 'Newsroom',
    summary: 'Company updates and media resources.',
    pages: [
      {
        path: 'newsroom',
        title: 'Company updates',
        lead: 'Notices issued by the company.',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                image: {
                  id: 'newsroom-retrieval',
                  label: 'A crate on the rollers in secure receiving, with a van at the open door',
                  ratio: '3 / 2',
                  src: '/photography/workplace/secure-receiving-arrival-v002.webp',
                },
                title: 'Retrieval crew closes a long assignment',
                body: 'A retrieval assignment has ended with the recovered material delivered into secure receiving. The company thanks the crew for a clean handoff.',
              },
              {
                image: {
                  id: 'newsroom-placements',
                  label: 'An empty billboard over a Jersey City corner, seen from a bus window',
                  ratio: '3 / 2',
                  src: '/photography/workplace/jersey-city-bus-window-v002.webp',
                },
                title: 'Never Die Guy dice game reaches outdoor placements',
                body: 'The company dice game is now running on outdoor placements around Jersey City, with Never Die Guy on the cover.',
              },
              {
                image: {
                  id: 'newsroom-pier',
                  label: 'A member of the venue staff collects a jacket left in the stands at the Dying Saucer',
                  ratio: '3 / 2',
                  src: '/photography/workplace/dying-saucer-lost-property-v001.webp',
                },
                title: 'Pier repairs continue at Point Pleasant',
                body: 'Repair crews are working the walkway around the venue through the season. Visitors should follow the posted route to the entrance while sections of decking are replaced.',
              },
              {
                image: {
                  id: 'newsroom-thursday',
                  label: 'The sound booth above the floor of the Dying Saucer, with an engineer at the glass',
                  ratio: '3 / 2',
                  src: '/photography/workplace/dying-saucer-sound-booth-v002.webp',
                },
                title: 'Thursday shows continue at the Dying Saucer',
                body: 'The Thursday show on the Point Pleasant pier continues through the season. Doors open at the counter, where the venue waiver is signed on entry.',
              },
              {
                image: {
                  id: 'newsroom-recovery-hours',
                  label: 'The recovery lab between assignments',
                  ratio: '3 / 2',
                  src: '/photography/workplace/recovery-lab-changeover-v002.webp',
                },
                title: 'Recovery lab extends intake hours',
                body: 'The recovery lab now accepts intake outside the standard assignment window. Crews should continue to file through their supervisor.',
              },
            ],
          },
        ],
      },
      {
        path: 'newsroom/media-resources',
        title: 'Media resources',
        lead: 'Approved images and company statements are issued through this office.',
        blocks: [
          {
            kind: 'imageRow',
            specs: [
              {
                id: 'media-kit',
                label: 'Approved company image',
                ratio: '3 / 2',
                src: '/photography/media-kit.webp',
                note: 'The safest possible photograph. A building, a sky, a handshake.',
              },
              {
                id: 'media-press-room',
                label: 'A member of staff sets out chairs in the press room before a briefing',
                ratio: '3 / 2',
                src: '/photography/workplace/press-room-setup-v002.webp',
              },
            ],
          },
          {
            kind: 'note',
            text: 'Requests are handled by the newsroom. Materials are released once approved.',
          },
        ],
      },
    ],
  },
  {
    id: 'careers',
    label: 'Careers',
    summary: 'Working here, and how assignments are filled.',
    pages: [
      {
        path: 'careers',
        title: 'Life at HERO CORP',
        lead: 'A company of people who go when they are called.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Our employees work in the field, in receiving, in the recovery lab, and on the venue floor. The work varies. The expectation does not.',
          },
          {
            kind: 'imageRow',
            specs: [
              {
                id: 'careers-floor',
                label: 'Secure receiving with its conveyor, storage cage, and overhead hoist',
                ratio: '16 / 9',
                src: '/photography/places/secure-receiving-v001.webp',
                note: 'A closed crate on the receiving conveyor.',
              },
              {
                id: 'careers-lobby',
                label: 'The enclosed HERO CORP skyway',
                ratio: '16 / 9',
                src: '/photography/places/skyway-v001.webp',
                note: 'The central aisle of the glass and steel skyway.',
              },
            ],
          },
        ],
      },
      {
        path: 'careers/benefits',
        title: 'Benefits',
        lead: 'What the company provides to the people on its roster.',
        blocks: [
          {
            kind: 'list',
            items: [
              'Reconstruction and repair performed in house.',
              'Follow-up care scheduled against the assignment.',
              'Crew classification and assignment matching.',
              'Settlement handled through the crew account.',
            ],
          },
          {
            kind: 'paragraph',
            text: 'Every crew keeps one account. Recovery costs, damage recorded against an assignment, and the settlement that follows are pooled there and carried by the crew together, whichever member the cost arose from.',
          },
          {
            kind: 'note',
            text: 'Coverage begins on crew assignment and is administered by the office of the General.',
          },
        ],
      },
      {
        path: 'careers/open-assignments',
        title: 'Open assignments',
        lead: 'Assignments are filled from the existing roster.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'The company does not take external applications. Crews are formed by the office of the General and heroes are notified of their assignment directly.',
          },
          {
            kind: 'note',
            text: 'Employees seeking reassignment should file through their supervisor.',
          },
        ],
      },
    ],
  },
  {
    id: 'responsibility',
    label: 'Responsibility',
    summary: 'Safety and the communities we work in.',
    pages: [
      {
        path: 'responsibility/safety',
        title: 'Safety',
        lead: 'Every assignment carries a safety expectation.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Crews are briefed before departure and are responsible for conditions on site. Damage arising from an assignment is recorded against that assignment.',
          },
          {
            kind: 'paragraph',
            text: 'Attendance at a company show is subject to the venue waiver. The waiver is signed at the counter on entry and covers the performance, the venue, and the crowd for the length of the show.',
          },
          {
            kind: 'image',
            spec: {
              id: 'safety-signage',
              label: 'Safety signage',
              ratio: '3 / 2',
              src: '/photography/safety-signage.webp',
              note: 'A sign nobody reads, photographed with total sincerity.',
            },
          },
        ],
      },
      {
        path: 'responsibility/community',
        title: 'Community',
        lead: 'The company performs where people live.',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Our shows bring audiences to the boardwalk and the beach through the season. The company works with venues to keep those nights running.',
          },
          {
            kind: 'image',
            spec: {
              id: 'community-boardwalk',
              label: 'An elevated pedestrian bridge above the Jersey City waterfront promenade',
              ratio: '16 / 9',
              src: '/photography/places/waterfront-bridge-v001.webp',
              note: 'The intact bridge, stairs, and promenade beside the river.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'investors',
    label: 'Investors',
    summary: 'Company materials for holders of record.',
    pages: [
      {
        path: 'investors',
        title: 'Investor information',
        lead: 'Company materials are prepared for holders of record.',
        blocks: [
          {
            // Deliberately inert. No figures, no ticker, no purchase path, and
            // nothing a visitor could mistake for a real financial disclosure
            // or solicitation. A page that says nothing is both the safe
            // version and the accurate one.
            kind: 'paragraph',
            text: 'Materials are released by the office of the Directors and are made available to holders of record. The company does not publish additional information through this site.',
          },
          {
            kind: 'note',
            text: 'Direct inquiries to the office of the Directors.',
          },
        ],
      },
    ],
  },
  {
    id: 'contact',
    label: 'Contact',
    summary: 'Reaching the company.',
    pages: [
      {
        path: 'contact',
        title: 'Contact',
        lead: 'The front desk receives employees and claimants.',
        // The form runs beside the header rather than under it. It is the tall
        // element on this page, so stacking it left the whole left column
        // empty for its full height.
        //
        // It collects nothing: no value it holds leaves the browser, so the
        // company still cannot be reached through this site.
        aside: { kind: 'form' },
        // Sits with the lead, not after it: it is the rest of the same
        // thought, and under the header it also gives the left column enough
        // height to stand against the form.
        intro: [
          {
            kind: 'paragraph',
            text: 'Visitors are admitted at reception. Employees should file through their supervisor. Claims are handled at the receiving counter and are processed in the order they are accepted.',
          },
          {
            kind: 'paragraph',
            text: 'Employees and claimants may raise a matter here. The form routes to the office of the General.',
          },
        ],
        blocks: [
          // No reception photograph. The page is a form, a map, and a sentence
          // saying the company cannot be reached; a picture of a front desk
          // pushed all three below the fold for no information.
          //
          // The map stays at town level for the same reason a street address
          // is absent - the comic has established Jersey City and Point
          // Pleasant, and nothing finer than that.
          { kind: 'map' },
          {
            kind: 'note',
            text: 'The company handles inquiries internally. It does not publish a mailing address or a direct line.',
          },
        ],
      },
    ],
  },
];

/** Flat lookup by path, built once. */
export const pagesByPath: Map<string, CorporatePage> = new Map(
  siteMap.flatMap((section) => section.pages.map((page) => [page.path, page] as const)),
);

/** The section a page belongs to, for the page header. */
export function sectionForPath(path: string): SiteSection | undefined {
  return siteMap.find((section) => section.pages.some((page) => page.path === path));
}

import type { ImageSlotSpec } from './ImageSlot';

/**
 * HERO CORP corporate home content.
 *
 * This is the fictional company's own marketing copy. It is owned locally by
 * this screen: no CMS, no wiki adapter, no network fetch. The wiki under
 * `content/wiki/` stays the reference voice and is not read from here. The
 * deeper pages live in `siteMap.ts`.
 *
 * Editorial boundaries this file is written to hold:
 *
 * - HERO CORP does not know it is in a comic. Nothing here may mention the
 *   comic, the reader, issues, the creator, or the print shop, and no link may
 *   leave this surface into those pages.
 * - Story scope is the company as it operates BEFORE the Point Pleasant Disaster.
 *   The deaths, the reconstruction that follows, Clausen's claim,
 *   the Directors' release of the key, and the infernal delivery are all out of
 *   scope for the preview and are not advertised.
 * - No real transaction. Nothing here sells tickets, memberships, shares, or a
 *   recurring service, and no control pretends to perform one.
 * - No invented figures. No employee counts, founding dates, revenue, or
 *   publication dates, because a number printed here would read as a new
 *   canonical fact about the world.
 * - NDG's appearance on the dice game is a company placement, not his
 *   endorsement. There is no testimonial from him and there never should be.
 *
 * Review status for every string below is draft, pending the creator's
 * editorial pass. That status is deliberately recorded here and in the change
 * record rather than shown inside the fictional UI.
 */

/**
 * Base path for the corporate surface. Every internal href is built from this.
 *
 * The site now has its own hostname, so the base is the root. This is the one
 * constant that changed when HERO CORP moved out of apps/web, exactly as the
 * original note here predicted.
 */
export const HERO_CORP_BASE = '';

/**
 * Where the logo and "home" links point.
 *
 * Not the same as HERO_CORP_BASE. At the root the base is an empty string, and
 * react-router reads `to=""` as the current route rather than the home page, so
 * the link would quietly do nothing. This resolves to '/' in that case.
 */
export const HERO_CORP_HOME = HERO_CORP_BASE || '/';

export interface Service {
  id: string;
  title: string;
  body: string;
  image: ImageSlotSpec;
}

export interface PromotionDetail {
  label: string;
  value: string;
}

export interface Promotion {
  eyebrow: string;
  title: string;
  body: string;
  details: PromotionDetail[];
  image: ImageSlotSpec;
}

export interface Update {
  id: string;
  category: string;
  title: string;
  body: string;
}

export const company = {
  name: 'HERO CORP',
  // The selected tagline, matching the logo pack artwork exactly: sentence
  // case, both periods. The hero renders the drawn version and uses this as its
  // alt text, so the two must not drift apart.
  tagline: 'Your future. Our business.',
  heroIntro:
    'We employ, equip, and support the heroes who answer when something goes wrong. Field response, recovery, and public entertainment, handled by one company.',
  ownership: 'Property of HERO CORP LLC All Rights Reserved',
} as const;

/**
 * The skyway photograph is also the poster for the silent homepage loop.
 * It remains visible when motion is paused, unavailable, or reduced.
 */
export const heroImage: ImageSlotSpec = {
  id: 'home-banner',
  label: 'Hero banner',
  ratio: '16 / 9',
  src: '/photography/places/skyway-v001.webp',
  note: 'The glass skyway, photographed along its central aisle.',
};

export const about = {
  heading: 'A company built around the people who do the work',
  paragraphs: [
    'HERO CORP puts trained heroes in the field and keeps them working. Our staff handle dispatch, transport, retrieval, and the return of recovered material. Assignments are matched to the hero, and every crew has support from the moment they leave the building.',
    'Our people are also public figures. Their careers, their appearances, and the shows they perform are part of what this company does, and we manage that work with the same care we give a field assignment.',
  ],
  image: {
    id: 'home-company',
    label: 'HERO CORP tower in Jersey City, New Jersey, overlooking the river',
    ratio: '16 / 9',
    src: '/photography/places/headquarters-v001.webp',
    note: 'The stepped upper tower, with the penthouse at the top.',
  } satisfies ImageSlotSpec,
};

export const services: Service[] = [
  {
    id: 'field',
    title: 'Field assignments',
    body: 'Heroes are dispatched to the work that suits them, from local response to long retrieval assignments. Material recovered in the field returns to secure receiving, where it is logged and held.',
    image: {
      id: 'home-service-field',
      label: 'Jersey City street corner with brick buildings and a passing bus',
      ratio: '3 / 2',
      src: '/photography/places/jersey-city-v001.webp',
      note: 'A neighborhood street in Jersey City.',
    },
  },
  {
    id: 'recovery',
    title: 'Recovery and repair',
    body: 'Our recovery lab returns heroes to service. Reconstruction, repair, and follow-up care are performed in house, and the cost is settled through the employee crew account.',
    image: {
      id: 'home-service-recovery',
      label: 'Recovery workshop with arched windows and two steel repair tables',
      ratio: '3 / 2',
      src: '/photography/places/recovery-lab-v001.webp',
      note: 'Clinical, orderly, empty of people.',
    },
  },
  {
    id: 'entertainment',
    title: 'Public entertainment',
    body: 'Our heroes perform for audiences across New Jersey. The company books the venue, schedules the show, and handles the crowd so the performers can concentrate on the work.',
    image: {
      id: 'home-service-entertainment',
      label: 'The Dying Saucer arena at Point Pleasant, before the audience arrives',
      ratio: '3 / 2',
      src: '/photography/places/dying-saucer-v001.webp',
      note: 'The arena floor, seating, control booth, and overhead walkways.',
    },
  },
];

export const promotion: Promotion = {
  eyebrow: 'Featured show',
  title: 'Thursday fireworks at the Dying Saucer',
  body: 'Keith Man and Mr. Kevin are on the pier at Point Pleasant for the Thursday show. Expect a full sky and a long walk back to the parking lot. Come early if you want the beach.',
  details: [
    { label: 'Venue', value: 'The Dying Saucer, Point Pleasant' },
    { label: 'Performers', value: 'Keith Man and Mr. Kevin' },
    { label: 'Night', value: 'Thursday' },
  ],
  image: {
    id: 'home-promotion',
    label: 'Show promotion',
    ratio: '4 / 5',
    src: '/photography/home-promotion.webp',
    note: 'Pier and sky at night. Advertising, not documentary.',
  },
};

export const updates: Update[] = [
  {
    id: 'retrieval',
    category: 'Operations',
    title: 'Retrieval crew closes a long assignment',
    body: 'A retrieval assignment has ended with the recovered material delivered into secure receiving. The company thanks the crew for a clean handoff.',
  },
  {
    id: 'dice-game',
    category: 'Promotions',
    title: 'Never Die Guy dice game reaches outdoor placements',
    body: 'The company dice game is now running on outdoor placements around Jersey City, with Never Die Guy on the cover.',
  },
  {
    id: 'recovery-hours',
    category: 'Facilities',
    title: 'Recovery lab extends intake hours',
    body: 'The recovery lab now accepts intake outside the standard assignment window. Crews should continue to file through their supervisor.',
  },
];

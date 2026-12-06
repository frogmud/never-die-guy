// HERO CORP has its own app and hostname, including during local development.
export const HERO_CORP_URL = import.meta.env.DEV
  ? 'http://localhost:5176'
  : 'https://herocorpusa.com';

// BONES, the design system, has its own site too. Local dev runs it on 5177.
export const BONES_URL = import.meta.env.DEV
  ? 'http://localhost:5177'
  : 'https://neverdie.design';

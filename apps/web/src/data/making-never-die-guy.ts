import { beforeArchiveUrl } from './before-archive';

/**
 * Making Never Die Guy: the creator's dev blog (November 22, 2026), newest
 * first, in his words. A copy pass fixed names and facts and left his order
 * and voice; the draft and its list of changes are in
 * `docs/handoff/2026-11-22-making-never-die-guy.md`.
 *
 * A picture is a file the site already serves: a scan from Before Never Die
 * Guy (`/assets/before/`, with its thumb) or a reader slot, read through the
 * hosted-art manifest so it carries its version. Nothing here is new art.
 *
 * This page is public and ships to production: it names no build the public
 * export leaves out, and nothing of the battle.
 */

/** A run of a paragraph: plain text, a link inside the site, or a link out. */
export type Run = string | { text: string; to: string } | { text: string; href: string };

export type Figure =
  | { kind: 'before'; id: string; width: number; height: number; caption: string; alt?: string }
  | { kind: 'reader'; slot: string; caption: string; alt: string };

export type Post = {
  id: string;
  title: string;
  /** As he dates it: a day, a range, a month, or words. */
  date: string;
  paragraphs: Run[][];
  figures?: Figure[];
  /** A link under the post, on a line of its own. */
  link?: { text: string; href: string };
};

export type Era = { id: string; title: string; posts: Post[] };

export const MAKING_INTRO = 'Sketchbooks, broken builds and the making of Volume 1.';
export const MAKING_BYLINE = 'K.M. Prendergast · November 22, 2026';

export const ERAS: Era[] = [
  {
    id: 'making-2026',
    title: '2026',
    posts: [
      {
        id: 'so-fricken-close',
        title: 'So fricken close',
        date: 'November 2026',
        paragraphs: [
          ["I am so fricken close to releasing Never Die Guy. Volume 1 is eight issues. There's a dice game you can play on a break and a whole wiki for anybody who wants to know who pays when one of these guys gets killed at work. The site is still closed while I finish the art."],
          ["One reason I liked making this in AI chats is that I got to keep the part where I changed my mind. I can look up the week the dice were meteors. I can pull up the day I got the browser game working. Yesterday's lettering notes can tell me how many copies of \"ONE SECOND\" are hiding in a spread. I'd have remembered all three of those things wrong by now."],
          ['I wanted somewhere to put that stuff before I open the doors.'],
        ],
        figures: [{ kind: 'reader', slot: 'matter:v1-cover', caption: 'The Volume 1 cover', alt: 'The cover of Never Die Guy, Volume 1' }],
      },
      {
        id: 'a-book-i-can-put-on-my-phone',
        title: 'A book I can put on my phone',
        date: 'November 2026',
        paragraphs: [
          ["I'd been using the Wikipedia app on my phone and kept coming back to how easy it was to look something up, read a bit, then find my way back. That's a good test for the Diepedia. If a reference sends you into the comic, you ought to be able to get back to the sentence that made you curious."],
          ['The installed reading layout now opens on the shelf. Its four tabs are Comic, Diepedia, Saved and Search. The bars slide away as you read down. In the comic you can drag the next page in with your thumb. The build had passed a drag test with simulated touches. How it feels in my hand is still a separate question.'],
        ],
      },
      {
        id: 'two-copies-of-one-second',
        title: 'Two copies of ONE SECOND',
        date: 'November 2026',
        paragraphs: [
          ["Spread 018 has \"ONE SECOND\" in it twice. Same words, one set at 66 points, one at 120. On 027 there are two settings of \"LET'S JUST GET PAID FIRST.\" One takes two lines. The other takes five. The lettering has gone from Figma to PSD to Procreate, where I am now, and a working file picks something up on every trip. You try a second reading, and some version of the first one sticks around."],
          ['My favorite note from this pass is on "PEOPLE LIVE EVERYWHERE." It had broken across lines in the middle of EVERYWHERE. There\'s enough air for a pause after LIVE. Widening a box by one word would let that line land the way it sounds.'],
        ],
      },
      {
        id: 'type-of-their-own',
        title: 'Type of their own',
        date: 'November 2026',
        paragraphs: [
          ['I wanted the comic, the wiki, the arcade and the company that employs these people to have type of their own.'],
          ["The test that settled the reading weight was an article on my phone. NDG Sans Light, 16 pixels on a 24-pixel line, with 12 pixels between paragraphs. I kept the face's own letter spacing. The web app, BONES and HERO CORP now use the NDG faces. The little round lettering in the comic and the square pixel letters on the cabinet have jobs of their own."],
        ],
      },
      {
        id: 'eight-issues-one-workday',
        title: 'Eight issues, one workday',
        date: 'November 2026',
        paragraphs: [
          ["I have a script I can put beside the drawings now. It opens with Keith killing time on a roof while Mr. Kevin works the receiver. A few pages later they're arguing about whether their work badges are bootleg jewelry. I like that this is how you meet them."],
          ['The eight issue titles are Supply Drop, Vacation, Stitch Up Girl, Throw Bones, You All Come Cheap, Service Time, People Live Everywhere and Oy. The script gives the spread number from the lettering file and the page number a reader will see. A cue by itself means the drawing has the floor. After all the writing it took to get here, some of my favorite instructions are the quiet ones.'],
        ],
      },
      {
        id: 'of-course-it-was-the-waterfront',
        title: 'Of course it was the waterfront',
        date: 'November 2026',
        paragraphs: [
          ['I asked for a mockup of the book open to a few spreads, using the actual art. One of the spreads that came back was the waterfront. Of course it was. Nefertiti Jenkins drew that waterfront, and her credit is in the front matter. One reason to make a mockup with the real pages is to see whose work catches your eye from across the room.'],
          ["Around the same time I was making full-page ads for things HERO CORP might sell. The alarm clock had a specific rule. Make the clock look like a photographed product. Put the drawing of Never Die Guy on its face. That's how the company gets him onto somebody's nightstand."],
        ],
      },
      {
        id: 'thirty-nine-spreads-go-back-in',
        title: 'Thirty-nine spreads go back in',
        date: 'October 2026',
        paragraphs: [
          ['A batch of 39 newly inked spreads went into a test copy of the reader. I could open it on my phone and flip through them beside the older pages. Six characters also got new pictures for the wiki, all cut from the redrawn sheets. One drawing had to work as a portrait, a headshot and a wide crop.'],
          ['This is where keeping a test copy of the book paid off. I could put a revised page back in its place and read the page turn. A good drawing in a folder only answers half the question.'],
        ],
      },
      {
        id: 'november-could-wait',
        title: 'November could wait',
        date: 'October 2026',
        paragraphs: [
          ['November 3 had been the target. In September I could give you a page count, a lettering count and the number of crowds I still had to draw. None of those numbers told me whether the book was ready.'],
          ["I filed the trademark extension I'd been considering and gave the art the time. One thing I like about having the old deadline written down is that you can see what happened after it. On November 13 I was still figuring out how a HERO CORP alarm clock ought to look. On November 21 I was measuring a speech balloon."],
        ],
      },
      {
        id: 'the-skull-used-to-do-the-whole-job',
        title: 'The skull used to do the whole job',
        date: 'October 2026',
        paragraphs: [
          ['The skull used to carry the whole project. You could spend time in the app or the game and come away knowing the mark without knowing the words NEVER DIE GUY. By October I had a wordmark that belonged beside it. I also had people, buildings, equipment and a stretch of New Jersey to draw.'],
          ["Six months earlier I didn't have the art for this book. That distinction matters when you see the old sketchbooks. I'd been drawing these characters for years. It took a whole other set of drawings to get Keith and Kevin off that roof and down to the crater."],
        ],
      },
      {
        id: 'the-halftones-printed',
        title: 'The halftones printed',
        date: 'September 2026',
        paragraphs: [
          ["I printed a stack and sat down that night and read it. The custom halftones held up on paper. I'd been keeping the big areas of black open until I knew where the balloons would sit, so a gray that worked at page size was doing real work."],
          ["Two days earlier the inking record counted 57 numbered spreads complete and listed three separate handoffs for me to draw. There were exports with dialogue and without it. The count was good for finding files. The stack let me do something I'd wanted to do since I was a kid with a sketchbook. I got to read the thing."],
        ],
      },
      {
        id: 'i-cut-nine-rooms-down-to-a-dice-table',
        title: 'I cut nine rooms down to a dice table',
        date: 'September 2026',
        paragraphs: [
          ["For months the game sent you through rooms, shops, encounters and bosses. On September 19 the Play button started taking you to a felt table. Three dice. Five rounds each. Bank what you've got, or press and try to beat the roll you're holding. You can play the house or pass the screen to somebody beside you."],
          ["There's a pull request where the nine-room version comes out. Its settings panel survives because the table still needs it. I love that detail. And on the same day the comic reader learned to split a landscape spread into a left page and a right page. If you want to know when the project changed shape, those two changes merged less than two minutes apart."],
        ],
      },
      {
        id: 'three-crowds-left',
        title: 'Three crowds left',
        date: 'September 2026',
        paragraphs: [
          ['My September count was about 120 pages drawn and 80 lettered. Front and back matter were in. I wanted 180 to 200 pages, and I still had three crowds to draw. In my notes, the crowds got their own count.'],
          ['I was also deciding which game somebody should find at the end of an ad in the book. The dice roguelike had an interface I liked and took some explaining. The Survivors-style game was easier to get across. Two days later I went smaller than either.'],
        ],
      },
      {
        id: '365-day-vay-cay',
        title: '365 DAY VAY-CAY',
        date: 'August 2026',
        paragraphs: [
          ['Keith Man and Mr. Kevin got their full-time gold badges. Never Die Guy got a vacation campaign. I wanted to see what those two levels of fame looked like on the same wall in New Jersey. The poster studies put up an ad for Thursday Night Fights, then let repeated 365 DAY VAY-CAY posters crowd it out.'],
          ["The joke in the opening grew out of the same problem. A man falls from the sky beside the office. He's attached to a supply drop. Keith and Kevin stand to get paid if they recover it. There are at least three things to pay attention to in that drawing, and the reader and the employees have different priorities."],
        ],
      },
      {
        id: 'what-goes-before-the-impact-page',
        title: 'What goes before the impact page?',
        date: 'July 2026',
        paragraphs: [
          ['I already had the impact page. What I needed was the walk up to it. I wanted Kevin and Keith on an assignment together, talking, checking for the thing coming down. Give the guy on the receiver and the guy looking at the sky enough room to be coworkers before anybody has to explain what Never Die Guy does for a living.'],
          ['The next issue had a related problem. The arena is a big spectacle, but our guys still have to check in at the Dying Saucer and get past a queue on the pier. I could draw a lot about their place in the world by showing how they behave in a line.'],
        ],
      },
      {
        id: 'the-characters-remembered-last-week',
        title: 'The characters remembered last week',
        date: 'July 2026',
        paragraphs: [
          ["An experiment called Eternal Days let characters live through a simulated week. The next week could pick up their money, debts, moods and records where they'd left them. Each run wrote out a little chronological account you could sit and read."],
          ["At one point the dialogue generator had gone quiet. The runs kept going. A model setting had stopped working, and the errors weren't showing up. Once that was fixed, the July check recovered 137 dialogue entries for 12 characters. The game could draw on lines prepared ahead of time. Somewhere in the making of this dev blog there is, of course, another blog being written by my pretend people."],
        ],
      },
      {
        id: 'two-meanings-of-bones',
        title: 'Two meanings of bones',
        date: 'June 2026',
        paragraphs: [
          ['On June 19 I had a game where you could Cast Bones, reveal three Faces, then choose whether to guard, throw or flee. That same day the interface work split out ten reusable pieces, including the card, the settings row and the dialog header.'],
          ["BONES became the name for the design system. I picked OSSUARY for the place to keep the drawings, notes and worldbuilding. The Diepedia is where a reader can look something up. This gave an unfinished drawing somewhere to live without turning everything I'd ever sketched into a fact about the story."],
        ],
      },
      {
        id: 'a-haunted-probability-machine',
        title: 'A haunted probability machine',
        date: 'May 2026',
        paragraphs: [
          ["I was considering a paid cee-lo game. You'd pick a character, pack items and sit down with three dice. The pitch I liked in the conversation was \"haunted probability machine.\" Your backpack and the world you'd walked through might both have something to say about the roll."],
          ['The little table in the arcade descends from this idea. I still like the backpack version. Reading the May notes back, I can also see how long it would have taken just to explain what was in the bag.'],
        ],
      },
      {
        id: 'a-worn-dice-bag-earns-its-keep',
        title: 'A worn dice bag earns its keep',
        date: 'January to February 2026',
        paragraphs: [
          ['The first commit in the repository I use now is January 2. On January 13 the worn dice bag started giving you an extra throw in combat, and the lucky charm started contributing its score bonus. A thing you could read about in the wiki finally did its job when you took it into a room.'],
          ['By February 21 you could play the browser build on neverdieguy.com. I was still working out the downloadable game and the story that would go with it. If you played back then, you saw one of the things this project used to be.'],
        ],
      },
    ],
  },
  {
    id: 'making-2025',
    title: '2025',
    posts: [
      {
        id: 'the-dice-were-meteors-for-a-while',
        title: 'The dice were meteors for a while',
        date: 'December 2025',
        paragraphs: [
          ['In one December design you aimed a reticle at a board and the dice came down as meteors. You could bless or curse a patch of ground. In another set of notes the dice drove encounters, scores and loot, and I was working out what Mr. Bones or Willy One Eye might say about a run.'],
          ['The wiki inventory I was working from already had 202 items, eight wanderers and six domains. That was a tremendous amount of stuff to have lying around for a game whose designer was still deciding what happens when you throw a die.'],
        ],
      },
      {
        id: 'i-put-the-unfinished-game-on-the-internet',
        title: 'I put the unfinished game on the internet',
        date: 'June to July 2025',
        paragraphs: [
          ['In June I counted about twelve weeks of solo development and six weeks of commits. By July 5 I had a pre-alpha running on neverdieguy.com. The React site and the Phaser game were talking to one another. The Diepedia was there. I still had game pieces and art to finish, and a headless Kirby CMS to figure out.'],
          ["I'm glad that version had an address. Someone could have visited Never Die Guy in the summer of 2025 and reasonably remembered it as a browser game with an unusually large encyclopedia."],
        ],
      },
      {
        id: 'die-to-begin',
        title: 'DIE TO BEGIN',
        date: 'May 2025',
        paragraphs: [
          ['One branch of the idea was called FLUME RAIDERS. The plan called for color-coded clones, a slash, a dash, a placeholder map and support for a controller or a keyboard and mouse. The proposed start button said DIE TO BEGIN.'],
          ["I'm putting this one in because it's the sort of thing that falls out of a tidy history. There was a week when a perfectly sensible next step for Never Die Guy seemed to be figuring out the transition into a flume."],
        ],
      },
      {
        id: 'line-144',
        title: 'Line 144',
        date: 'March 2025',
        paragraphs: [
          ['The site already had character pages for Detective Clausen, Boo G., the General, Keith Man and Mr. Kevin. The game I was trying to run used Lua and LÖVE. On March 23 it stopped at line 144 of NarrativeSystem.lua. I know the line number because I pasted the error into a chat.'],
          ['Eight days later I had a Vite and React project with Phaser handling combat in a browser. My March 31 verdict survives too. "WORKS. beautifully."'],
          ["There's a version of that week's story where you play as the Hunter. Even in a game named Never Die Guy, it took a while for me to work out whose day you were following."],
        ],
      },
      {
        id: 'fine-ill-get-into-github',
        title: "Fine, I'll get into GitHub",
        date: 'March 2025',
        paragraphs: [
          ["LocalThunk wrote up the making of Balatro. The timeline starts with the date on a folder. It includes the months he put the game down and the time a friend told him he'd spent dozens of hours with an early build. I loved being able to see those things from this side of the finished game."],
          ["That was the push that got me into GitHub. March 6 is the date of the post. I couldn't give you the date I read it. By June I was already counting weeks of commits. The old chat windows kept a different part of the record. GitHub can tell me when a settings panel moved. The chat has the guy trying to get his game to boot."],
        ],
        link: { text: 'The Balatro Timeline, by LocalThunk', href: 'https://localthunk.com/blog/balatro-timeline-3aarh' },
      },
    ],
  },
  {
    id: 'making-before',
    title: 'Before this build',
    posts: [
      {
        id: 'picking-it-back-up',
        title: 'Picking it back up',
        date: 'Around 2024',
        paragraphs: [
          ["When I counted back in October 2026, I figured I'd spent roughly two years on this run at Never Die Guy. I can put a better date on a broken line of Lua than on the day I decided to give these characters another go."],
          ['What I brought back with me was a cast. I already knew who Keith Man and Mr. Kevin were to each other. It took a game, an encyclopedia and a lot of pages before I could introduce them by having one of them check a receiver while the other one yawns.'],
        ],
      },
      {
        id: 'the-guy-in-the-hockey-mask',
        title: 'The guy in the hockey mask',
        date: 'Before this build',
        paragraphs: [
          ['There\'s an old drawing of Never Die Guy in a hockey mask. There\'s one of him on graph paper for a dice game. There are studies of skulls and shirts, notes for the General and Stitch, and a page called Mr. Kevin and a Rock. I kept coming back to these people. The look could change quite a bit between attempts.'],
          ['Keith and I brought different things into it. Never Die Guy, Stitch-Up Girl, the General and the idea for Clausen came from Keith. I brought Mr. Kevin, the Board and a lot of the machinery of Hell. We had years to get them mixed up with each other.'],
        ],
        figures: [
          { kind: 'before', id: 'hockey-mask', width: 1214, height: 1600, caption: 'Never Die Guy in a hockey mask' },
          { kind: 'before', id: 'ndg-dice-game', width: 1003, height: 1600, caption: 'Never Die Guy for a dice game' },
        ],
      },
      {
        id: 'back-to-keith-man',
        title: 'Back to Keith Man',
        date: 'When we were kids',
        paragraphs: [
          ['Keith Hagins made up Keith Man. I saw him do it and made up Mr. Kevin. I had big glasses, a bowl cut and an eye patch with pictures I could swap out. I had plenty to draw from.'],
          ['We drew comics together. One of the ones we still have is The Flabbergastly Fun Comic Book of Pershicketyes and the World of Simpococina. On ', { text: 'Before Never Die Guy', href: beforeArchiveUrl() }, ', all three of its pages are credited to both of us. The next page is called Back to Keith Man.'],
          ['I like that somewhere at the bottom of all this, you can still turn the page and go back to Keith Man.'],
        ],
        figures: [{ kind: 'before', id: 'flabbergastly-01', width: 1147, height: 1600, caption: 'The Flabbergastly Fun Comic Book of Pershicketyes and the World of Simpococina, page one · With Keith' }],
      },
    ],
  },
];

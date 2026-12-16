// "About us": ALL the text of the presentation lives in this file.
// Edit the text here; nothing else needs to change.
//
// The story follows four parts (a narrative arc), always the same question for the audience:
// what is the users' problem, how did we discover it, how do we solve it, and what do we need.
//
// Fields of a part
//   title                 the name of the part (shown big, and under its number in the timeline)
//   icon                  optional: the illustration of the part: 'assume', 'discover', 'persona', 'solve' or 'need'
//   layout: 'persona'     the visual persona slide (persona, issue, confusion, needs): see the part below
//   headline              one line that carries the part
//   bullets               the short points (one string each)
//   stat                  optional: { value, text } = one big number with its caption
//   quote                 optional: { text, author }
//   image                 optional: { src, alt } (nothing is shown when it is left out)
//   learned               optional: the highlighted box; learnedLabel changes its title
//   live                  optional: { label, href, newTab } = the "See it live" button.
//                         href can be any link or route, e.g. './' (the live site home page),
//                         './#about/3', or a full address such as 'https://…' of another version.

// Where the "See it live" button goes by default: the home page of the live site.
const ABOUT_LIVE_HOME = './';

const ABOUT_TIMELINE = [
  {
    title: 'What we assumed',
    icon: 'assume',
    headline: 'Three assumptions based on our own experience.',
    bullets: [
      'Representatives lack visibility among residents.',
      'Residents turn by reflex to security or reception when they have a problem.',
      'Useful information is scattered instead of easy to find.',
    ],
    learned: 'These were only assumptions, so we had to test them before building anything.',
  },
  {
    title: 'How we discovered the problem',
    icon: 'discover',
    headline: 'We talked to residents about their communication issues on CIUP.',
    bullets: [
      'We emailed residents who answered our survey and ran short interviews (under 20 minutes).',
      'Questions covered who they contacted, what frustrated them, and whether they knew their points of contact.',
    ],
    stat: { value: '5/5', text: 'do not always know who to go to when they have a problem.' },
    quote: { text: 'Am I supposed to contact somebody?', author: 'Resident B' },
    learned: 'The problem is not general unhappiness, it is not knowing who to contact.',
  },
  {
    // Visual slide: who we built it for, and one hypothetical situation they could face.
    // Icons available: person, suitcase, droplet, bell, shield, help, alert, personCheck, globe, clock, search, pen, mail.
    title: 'Who we built it for',
    icon: 'persona',
    layout: 'persona',
    headline: 'A foreign newcomer who feels lost and cannot find clear information.',
    persona: { name: 'Foreign newcomer', mood: 'Feels lost' },
    issue: { label: 'No hot water', tag: 'Hypothetical example', icon: 'droplet' },
    confusion: {
      thought: 'Who do I contact?',
      options: [
        { label: 'Reception', icon: 'bell' },
        { label: 'Security', icon: 'shield' },
        { label: 'Someone else?', icon: 'help' },
      ],
    },
    needsLabel: 'The steps',
    needs: [
      { label: 'Identify your problem', icon: 'search' },
      { label: 'Formulate a request', icon: 'pen' },
      { label: 'Find the right person', icon: 'personCheck' },
      { label: 'Get in contact', icon: 'mail' },
    ],
  },
  {
    title: 'How we solve it',
    icon: 'solve',
    headline: 'We gather the information and contacts about the different problems residents may face while living on campus.',
    bullets: [
      'Pick or search your problem, and get the right contact.',
      'Quick answers first, then the contact with opening hours, location and languages.',
    ],
    live: { label: 'See it live', href: ABOUT_LIVE_HOME, newTab: true },
  },
  {
    title: 'What we need',
    icon: 'need',
    headline: 'We need residents across campus to learn about us from a legitimate source.',
    bullets: [
      'The quick answers are generic for now: the CIUP teams can supply the real ones.',
      'It would be of great help to receive the contacts directly from CIUP.',
      'Next: AI help chat, direct mail and phone links, more houses and contacts.',
    ],
  },
];

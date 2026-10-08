// ─────────────────────────────────────────────────────────────
//  THE ROARING SOCIETY — exhibit content (Team C)
//  Edit text here. Each exhibit:
//   id, room, at:[tileX, tileY, wallSide N|S|E|W]
//   kind: label shown on the card (Portrait, Political cartoon, Film …)
//   eq:   essential questions it helps answer
//   img:  Wikimedia Commons file name (public domain) — bundled in assets/img via js/images.js
//   video: 'assets/video/clip.mp4' — plays muted + looping on the wall, with sound in the popup
//          (img is the fallback if the clip is missing)
//   sign: {heading, lines[]} → Overview-room signage (lit board, not a framed artwork)
//   chart:{…}                → bar chart shown inside the popup
//   list: {title, items[]}   → bulleted box inside the popup
//   effects:{intended[], unintended[]} → two-column box inside the popup
//   quote:{text, who}        → quote block inside the popup (law excerpts, court opinions)
//   centerpiece: 'train' | 'ark' | 'scales' | 'press' | 'still' | 'mimeo' → the 3D object in the middle of the room
//   body: paragraphs (keep short)
//   source: citation string (also collected in the Reference Room)
//   audio: optional "assets/audio/xyz.mp3" — your recorded narration.
//          If missing, the Listen button uses the browser's voice.
// ─────────────────────────────────────────────────────────────

export const ROOMS = {
  lobby: { name: 'Overview', short: 'Overview', num: 'Start', x0: 1, x1: 9, y0: 7, y1: 15, wall: '#7d7465', accent: '#a88f5c', floor: 'marble', light: 0xffd9a0, spawn: [5, 14, 0], blurb: 'The Roaring Society, 1915–1933' },
  w1: { name: 'The Great Migration', short: 'Great Migration', num: 'Room 1', x0: 12, x1: 20, y0: 7, y1: 15, wall: '#2c3b3a', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [12, 11, -Math.PI / 2], blurb: 'Push, pull, and the backlash' },
  w2: { name: 'The Red Scare & Nativism', short: 'Red Scare', num: 'Room 2', x0: 23, x1: 31, y0: 7, y1: 15, wall: '#42302f', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [23, 11, -Math.PI / 2], blurb: 'Fear of radicals and immigrants' },
  w3: { name: 'Birth of the ACLU', short: 'ACLU', num: 'Room 3', x0: 34, x1: 42, y0: 7, y1: 15, wall: '#2c323f', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [34, 11, -Math.PI / 2], blurb: 'Defending the Bill of Rights' },
  w4: { name: 'Gitlow v. New York', short: 'Gitlow', num: 'Room 4', x0: 45, x1: 53, y0: 7, y1: 15, wall: '#2e382f', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [45, 11, -Math.PI / 2], blurb: 'Free speech reaches the states' },
  w5: { name: 'Prohibition', short: 'Prohibition', num: 'Room 5', x0: 56, x1: 64, y0: 7, y1: 15, wall: '#3a2f37', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [56, 11, -Math.PI / 2], blurb: 'The noble experiment' },
  ref: { name: 'Reference Room', short: 'References', num: 'End', x0: 67, x1: 73, y0: 7, y1: 15, wall: '#362d25', accent: '#b49a62', floor: 'carpet', light: 0xffd9a0, spawn: [67, 11, -Math.PI / 2], blurb: 'Every source we used' },
  speak: { name: 'The Speakeasy', short: 'Speakeasy', num: 'Secret', x0: 57, x1: 63, y0: 18, y1: 21, wall: '#2e2120', accent: '#b08a50', floor: 'darkwood', light: 0xffb070, hidden: true, spawn: [60, 18, Math.PI], blurb: 'Joe sent me' },
  nook: { name: 'The Hideout', short: 'Hideout', num: 'Secret', x0: 26, x1: 28, y0: 2, y1: 4, wall: '#2a2826', accent: '#a08a5a', floor: 'stone', light: 0xffe0b0, hidden: true, spawn: [27, 4, 0], blurb: 'Where the pamphlets were hidden' }
  };

// visiting order (left → right)
export const TOUR = ['lobby', 'w1', 'w2', 'w3', 'w4', 'w5', 'ref'];

export const DOORS = [
  { tiles: [[10, 11], [11, 11]], signs: [[9, 11, 'E', 'Room 1 · The Great Migration →'], [12, 11, 'W', '← Overview']] },
  { tiles: [[21, 11], [22, 11]], signs: [[20, 11, 'E', 'Room 2 · The Red Scare →'], [23, 11, 'W', '← Room 1']] },
  { tiles: [[32, 11], [33, 11]], signs: [[31, 11, 'E', 'Room 3 · Birth of the ACLU →'], [34, 11, 'W', '← Room 2']] },
  { tiles: [[43, 11], [44, 11]], signs: [[42, 11, 'E', 'Room 4 · Gitlow v. New York →'], [45, 11, 'W', '← Room 3']] },
  { tiles: [[54, 11], [55, 11]], signs: [[53, 11, 'E', 'Room 5 · Prohibition →'], [56, 11, 'W', '← Room 4']] },
  { tiles: [[65, 11], [66, 11]], signs: [[64, 11, 'E', 'Reference Room →'], [67, 11, 'W', '← Room 5']] },
  { tiles: [[27, 6], [27, 5]], signs: [] },
  { tiles: [[60, 16], [60, 17]], signs: [] },
];

// furniture tiles that block movement (card catalog in References, bar in the Speakeasy)
export const SOLIDS = [[73, 11], [58, 21], [59, 21], [60, 21], [61, 21], [62, 21]];

// GAME MODE tokens — one per room. Visible only in Game mode (press G).
// Click a token, answer its room's question correctly, and it's yours. Firebase records the FIRST finder.
// Reasoning questions, 4 options each; the correct letter varies (answer = index 0–3).
export const TOKENS = [
  { id: 't1', room: 'w1', at: [20, 15], off: [1, 1], name: 'Great Migration Token',
    q: 'Why did the Great Migration speed up during World War I instead of years earlier?',
    options: ['Congress started paying for Black families\' train tickets north', 'Jim Crow laws were first passed in the South during the war', 'The war cut off European immigration, so Northern factories suddenly needed new workers', 'Northern cities had outlawed segregation in housing'], answer: 2 },
  { id: 't2', room: 'w2', at: [27, 3], off: [-1, -1], name: 'Red Scare Token',
    q: 'How did basing the 1924 quotas on the 1890 census, instead of the 1910 census, change who could immigrate?',
    options: ['It cut Italians, Poles, Jews and Greeks the most, because most of them arrived after 1890', 'It let in more immigrants from Asia', 'It raised the total number of immigrants allowed each year', 'It made no real difference, because the two censuses were almost the same'], answer: 0 },
  { id: 't3', room: 'w3', at: [42, 15], off: [1, 1], name: 'ACLU Token',
    q: 'Why did the ACLU defend communists, anarchists and others whose ideas most Americans hated?',
    options: ['Its founders were all members of the Communist Party', 'The federal government paid it to provide lawyers', 'It mainly wanted to get Prohibition repealed', 'If the government can silence one unpopular group, the same power can be used against anyone'], answer: 3 },
  { id: 't4', room: 'w4', at: [45, 7], off: [-1, -1], name: 'Gitlow Token',
    q: 'Benjamin Gitlow lost his case. How did Gitlow v. New York still expand Americans\' rights?',
    options: ['It made the Communist Party legal in every state', 'The Court said First Amendment free speech also limits STATE governments, through the 14th Amendment', 'It struck down every state law against sedition', 'It created the "clear and present danger" test for the first time'], answer: 1 },
  { id: 't5', room: 'w5', at: [63, 21], off: [1, 1], name: 'Prohibition Token',
    q: 'Why did Prohibition end up making organized crime MORE powerful?',
    options: ['Gangsters were given government licenses to sell alcohol', 'Police stopped enforcing every other law to focus on liquor', 'Banning something millions still wanted created a huge illegal market that gangs could control', 'The 18th Amendment also legalized gambling'], answer: 2 },
];

export const EQ = {
  A1: 'How do citizens, civic ideals and government institutions interact to balance the needs of individuals and the common good?',
  A2: 'How have economic, political and cultural decisions promoted or prevented the growth of personal freedom, individual responsibility, equality and respect for human dignity?',
  D2: 'How can the study of multiple perspectives, belief systems and cultures provide a context for understanding and challenging current public actions and decisions?'
  };

export const EXHIBITS = [
  // ───────────── OVERVIEW · signage, not artworks ─────────────
  { id: 'welcome', room: 'lobby', at: [5, 7, 'N'], kind: 'Start here', title: 'Welcome to The Roaring Society',
    sign: { heading: 'The Roaring Society', sub: '1915 – 1933', lines: ['Jazz, cars and stock tips —', 'and also fear, violence, and a fight', 'over who counts as American.', '', 'Five rooms, in order. Begin through the east door →'] },
    body: ['The 1920s roared — but not for everyone. After World War I, Americans argued fiercely over who belonged, what could be said, and what could be sold. This museum follows that fight through five rooms.',
      'Walk straight through: Overview → Room 1 Great Migration → Room 2 Red Scare → Room 3 ACLU → Room 4 Gitlow v. New York → Room 5 Prohibition → Reference Room, where every source we used is listed.',
      'Click anything that glows to read the evidence. The gramophone in the middle of this room plays (or stops) the music.'] },

  { id: 'timeline', room: 'lobby', at: [2, 7, 'N'], kind: 'Timeline', title: 'A Decade of Fear and Reform',
    sign: { heading: 'Timeline', lines: ['1915  Klan refounded', '1917  U.S. enters World War I', '1919  Red Summer · Palmer Raids', '         Schenck · Volstead Act', '1920  Prohibition · ACLU founded', '1921  Tulsa · Emergency Quota Act', '1924  Immigration Act', '1925  Gitlow · Scopes trial', '1927  Sacco & Vanzetti executed', '1933  21st Amendment'] },
    body: ['World War I ended in 1918, but the anxieties it stirred did not. Soldiers came home to job shortages, inflation and a wave of strikes. The Russian Revolution (1917) made many Americans fear communism at home.',
      'Across the 1920s, those fears shaped laws on immigration, speech and alcohol — and new organizations rose to fight back.'],
    list: { title: 'Key dates', items: ['1915 — The Ku Klux Klan is refounded at Stone Mountain, Georgia', '1917 — The U.S. enters World War I; the Great Migration accelerates', '1919 — Red Summer race riots; Palmer Raids begin; Schenck v. United States; Volstead Act', '1920 — Prohibition takes effect (Jan. 17); the ACLU is founded (Jan. 19)', '1921 — Tulsa massacre; Emergency Quota Act', '1924 — Immigration Act (Johnson–Reed)', '1925 — Gitlow v. New York (June 8); Scopes trial (July)', '1927 — Sacco and Vanzetti executed', '1933 — The 21st Amendment repeals Prohibition'] } },

  { id: 'howto', room: 'lobby', at: [2, 15, 'S'], kind: 'Visitor guide', title: 'How to Explore',
    sign: { heading: 'Visitor Guide', lines: ['W A S D / arrows — walk', 'Mouse — look around', 'Click — open anything that glows', 'Q · Esc · Shift — close', 'M — music on / off', '', 'G — GAME MODE', 'Five gold tokens, one per room.'] },
    body: ['Everything that glows can be clicked: framed portraits, cartoons and films on the walls, and the large object in the middle of each room. Every exhibit has a short reading and a source. The Listen button reads it aloud.',
      'Other visitors appear as beans in hats. The minimap in the corner labels every room. Press M to turn the music on or off.',
      'Press G for Game mode: the museum turns into an old film and five gold tokens appear, one in each room. Click a token and answer that room\'s question to collect it. The first person to collect each token is recorded on the Token Board.'] },

  { id: 'eqs', room: 'lobby', at: [8, 7, 'N'], kind: 'Essential questions', title: 'The Questions We Answer',
    sign: { heading: 'Essential Questions', lines: ['A1  Individuals vs. the common good', '', 'A2  Freedom, equality and', '       human dignity', '', 'D2  Multiple perspectives', '', 'Look for the EQ tags on every exhibit.'] },
    body: ['A1 — How do citizens, civic ideals and government institutions interact to balance the needs of individuals and the common good?',
      'A2 — How have economic, political and cultural decisions promoted or prevented the growth of personal freedom, individual responsibility, equality and respect for human dignity?',
      'D2 — How can the study of multiple perspectives help us understand and challenge public decisions?',
      'Every exhibit is tagged with the question it helps answer. Prohibition and the Red Scare are A1 stories: the government limited individual freedom in the name of the common good. The Great Migration, the ACLU and Gitlow are A2 stories about who got freedom and equality. The cartoons show D2: the same event looked very different depending on who drew it.'] },

  { id: 'team', room: 'lobby', at: [8, 15, 'S'], kind: 'Credits', title: 'Team C · 11-2', team: true,
    sign: { heading: 'Team C · 11-2', lines: [] },
    body: ['This museum was built by Team C for U.S. History II. Edit the names in js/config.js.'] },

  { id: 'tokens', room: 'lobby', at: [1, 11, 'W'], kind: 'Live', title: 'Token Board', tokenBoard: true,
    body: ['Press G for Game mode and five gold tokens appear — one in each room. Click one and answer that room\'s question to collect it. The first visitor to collect each token is recorded here, live, for everyone to see.',
      'Clues: two secret back rooms sit just off the main hall — one off Room 2, one off Room 5. Both are on the map.'] },

  // ───────────── ROOM 1 · GREAT MIGRATION ─────────────
  { id: 'train', room: 'w1', centerpiece: 'train', kind: 'Object', eq: ['A2'], title: 'The Chicago Train', date: '1916–1930',
    body: ['For most migrants, the Great Migration began on a railroad platform. Lines like the Illinois Central ran straight north from Mississippi, Louisiana and Tennessee to Chicago, so whole towns along the track emptied into the same Chicago neighborhoods.',
      'A ticket cost about a week or two of a sharecropper\'s earnings, so families often sent one person ahead to find work and send money back. Some Southern towns tried to stop the trains — arresting "labor agents" and pulling migrants off the platform — because planters were losing their workforce.',
      'Black Pullman porters who worked these trains secretly carried bundles of the Chicago Defender south, spreading news of Northern jobs.'],
    source: 'Savvas, Topic 12.6; Isabel Wilkerson, The Warmth of Other Suns (2010).' },

  { id: 'push', room: 'w1', at: [13, 7, 'N'], kind: 'Photograph', eq: ['A2'], title: 'Push: Why Leave the South?', date: 'c. 1917–1919',
    img: 'Boll weevil.jpg',
    caption: 'The boll weevil, the beetle that devastated Southern cotton.',
    body: ['Push factors drove Black Southerners out. Jim Crow laws enforced segregation and blocked voting. Lynching terrorized communities. Most Black farmers were sharecroppers trapped in debt to white landowners.',
      'Then the boll weevil, a beetle that destroys cotton, spread across the South in the 1910s and wiped out crops — and with them, farm jobs.'],
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'pull', room: 'w1', at: [16, 7, 'N'], kind: 'Political cartoon', eq: ['A2', 'D2'], title: 'Pull: The Promise of the North', date: '1915–1926',
    img: 'Chicago Defender 1926 Cartoon Harding Coolidge African Americans want Civil Rights.jpg',
    caption: 'A Chicago Defender cartoon demanding civil rights, mid-1920s.',
    body: ['Pull factors drew migrants north. World War I cut off European immigration just as war factories needed workers. Northern industrial wages were often double what a Southern farmhand earned.',
      'The Chicago Defender, a Black newspaper founded by Robert S. Abbott, was smuggled south by railroad porters. It printed job ads and train schedules and urged readers to join the "Great Northern Drive." Its cartoons, like this one, kept pressing Washington for civil rights.'],
    source: 'Savvas, Topic 12; Wikimedia Commons (public domain).' },

  { id: 'arrival', room: 'w1', at: [19, 7, 'N'], kind: 'Photograph', eq: ['A2'], title: 'Arriving in Chicago', date: '1920',
    img: 'Great migration.jpg',
    caption: 'The Arthur family arrives at Chicago\'s Polk Street Depot, 1920.',
    body: ['Between about 1916 and 1930, more than a million Black Southerners moved to Northern and Midwestern cities, in the first wave of the Great Migration.',
      'Families like the Arthurs often traveled by train with everything they owned. They found more opportunity — but also crowded housing, segregated neighborhoods and hostility from white workers who saw them as competition.',
      'Quantitative evidence: in twenty years, Detroit\'s Black population grew about twentyfold and Chicago\'s more than fivefold. Rapid growth into segregated neighborhoods — Chicago\'s South Side, New York\'s Harlem — packed families into overpriced, overcrowded housing and fed racial tension over jobs and space.'],
    chart: { title: 'Black Population of Northern Cities', date: '1910–1930', unit: 'thousand people', groups: ['1910', '1920', '1930'], series: [
      { name: 'Chicago', values: [44, 109, 234] },
      { name: 'New York City', values: [92, 152, 328] },
      { name: 'Detroit', values: [6, 41, 120] },
      { name: 'Cleveland', values: [8, 34, 72] } ] },
    source: 'Wikimedia Commons, "Great migration.jpg" (public domain); U.S. Census Bureau, 1910–1930 (rounded).' },

  { id: 'wells', room: 'w1', at: [12, 8, 'W'], kind: 'Portrait', eq: ['A2'], title: 'Ida B. Wells', date: '1862–1931',
    img: 'Mary Garrity - Ida B. Wells-Barnett - Google Art Project - restoration crop.jpg',
    caption: 'Ida B. Wells-Barnett, photographed by Mary Garrity, c. 1893.',
    body: ['Ida B. Wells was a Memphis journalist who investigated lynching and proved that most victims had committed no crime at all — they were killed for competing with white businesses or for "talking back."',
      'After a mob destroyed her newspaper office in 1892, she moved north to Chicago, years ahead of the Great Migration. There she reported on the 1919 race riot and helped migrants find homes and jobs.',
      'Her work is a push factor in one person: terror in the South drove people north.'],
    source: 'Savvas, Topic 12; National Portrait Gallery via Wikimedia Commons (public domain).' },

  { id: 'dubois', room: 'w1', at: [20, 8, 'E'], kind: 'Portrait', eq: ['A2', 'D2'], title: 'W.E.B. Du Bois: "Returning Soldiers"', date: 'May 1919',
    img: 'WEB DuBois 1918.jpg',
    caption: 'W.E.B. Du Bois, editor of the NAACP\'s magazine The Crisis, 1918.',
    body: ['About 380,000 Black Americans served in World War I. Du Bois had urged them to "close ranks" and fight for a democracy that might then include them.',
      'When they came home to lynchings and riots instead, he wrote an angry editorial in The Crisis. It promised that Black veterans would now fight for democracy at home. The Post Office briefly held up that issue of the magazine.'],
    quote: { text: 'We return. We return from fighting. We return fighting.', who: 'W.E.B. Du Bois, "Returning Soldiers," The Crisis, May 1919' },
    source: 'Du Bois, "Returning Soldiers," The Crisis 18 (May 1919); Wikimedia Commons (public domain).' },

  { id: 'migfilm', room: 'w1', at: [20, 14, 'E'], kind: 'Film', eq: ['A2'], title: 'The Great Migration on Film', date: '1920s',
    video: 'assets/video/great-migration.mp4', img: 'Great migration.jpg',
    caption: 'Rev. Solomon Sir Jones, home movies of Oklahoma\'s all-Black towns, 1924–1928 (silent).',
    body: ['The Rev. Solomon Sir Jones, a Baptist minister, filmed the Black communities of Oklahoma in the 1920s: churches, businesses, oil wells, parades and families in their Sunday best. His films are among the only moving pictures of Black life in that decade made by a Black filmmaker.',
      'Black-owned neighborhoods like Chicago\'s "Black Metropolis" and Tulsa\'s Greenwood grew fast — and their success was exactly what made some white neighbors resentful.'],
    source: 'Rev. Solomon Sir Jones films, 1924–28 (Yale University; Internet Archive, public domain).' },

  { id: 'klancartoon', room: 'w1', at: [12, 14, 'W'], kind: 'Political cartoon', eq: ['D2'], title: 'Laughing at the Klan', date: 'October 1928',
    img: 'Something has come to town, cartoon in Manitoba Free Press, October 1928.jpg',
    caption: '"Something Has Come to Town," Manitoba Free Press, October 1928.',
    body: ['Not everyone feared the Klan. This cartoon mocks it as a circus come to town: a ridiculous parade selling "clean-up" and charging members $13 to join.',
      'By 1928 the Klan was collapsing under scandal. Cartoonists and newspapers that had once treated it as powerful now treated it as a scam — a reminder that the same group can look very different depending on who is looking (D2).'],
    source: 'Manitoba Free Press, 25 Oct. 1928; Wikimedia Commons (public domain).' },

  { id: 'redsummer', room: 'w1', at: [13, 15, 'S'], kind: 'Primary source · newspapers', eq: ['A2', 'D2'], title: 'Red Summer, 1919', date: 'July 27 – Aug 3, 1919',
    img: '1919 Chicago Race Riot.jpg',
    caption: 'Front pages reporting the Chicago race riot, 1919.',
    body: ['In 1919, white mobs attacked Black communities in more than two dozen American cities — the "Red Summer."',
      'In Chicago, a Black teenager named Eugene Williams drifted on a raft toward a beach white swimmers claimed. Stones were thrown, and he drowned. A week of rioting followed: 38 people killed (23 Black, 15 white), 537 injured, and about 1,000 Black families left homeless.',
      'Many of the Black victims were veterans who had just fought for democracy in Europe.'],
    source: 'Chicago Commission on Race Relations, The Negro in Chicago (1922); Wikimedia Commons.' },

  { id: 'tulsa', room: 'w1', at: [16, 15, 'S'], kind: 'Photograph', eq: ['A2'], title: 'Tulsa: Black Wall Street Burns', date: 'May 31 – June 1, 1921',
    img: 'Tulsa Aftermath.jpg',
    caption: 'Smoke rises over the Greenwood district of Tulsa, Oklahoma, 1921.',
    body: ['Greenwood, in Tulsa, Oklahoma, was one of the wealthiest Black communities in the country — "Black Wall Street."',
      'After a Black teenager, Dick Rowland, was accused of assaulting a white woman in an elevator, white mobs invaded Greenwood. Over two days they burned about 35 city blocks and more than 1,200 homes. Official counts listed 36 dead; historians now estimate as many as 300.',
      'For decades the massacre was left out of textbooks. In 1999 Brent Staples wrote about the effort to dig up its buried history.'],
    quote: { text: 'Unearthing a Riot', who: 'Brent Staples, New York Times Magazine, 1999 (American History Vol. II, Article 17)' },
    source: 'Brent Staples, "Unearthing a Riot," NYT Magazine, 1999; Wikimedia Commons (public domain).' },

  { id: 'kkk', room: 'w1', at: [19, 15, 'S'], kind: 'Photograph', eq: ['A2', 'D2'], title: 'The Klan Reborn', date: '1915–1925',
    img: 'Ku Klux Klan parade, 9-13-26 LCCN2016842484.jpg',
    caption: 'A Ku Klux Klan parade in Washington, D.C., September 13, 1926 (Library of Congress).',
    body: ['The Ku Klux Klan was refounded in 1915 at Stone Mountain, Georgia, inspired partly by the film The Birth of a Nation. The new Klan targeted not only Black Americans but also Catholics, Jews and immigrants, preaching "100 percent Americanism."',
      'By the mid-1920s its membership was in the millions, and it helped elect governors and members of Congress. In 1925, about 30,000 Klansmen marched openly down Pennsylvania Avenue.',
      'Scandal — the 1925 murder conviction of Indiana Klan leader D. C. Stephenson — sent membership crashing.'],
    source: 'Glencoe, American Issues 21.2 "The Revived KKK"; Library of Congress via Wikimedia Commons.' },

  // ───────────── ROOM 2 · RED SCARE & NATIVISM ─────────────
  { id: 'ark', room: 'w2', centerpiece: 'ark', kind: 'Object', eq: ['A1', 'A2'], title: 'The "Soviet Ark"', date: 'December 21, 1919',
    img: 'U.S. Army transport BUFORD, the "Soviet Ark," used to deport aliens to Russia, Dec. 21, 1919 - broadside view LCCN2001704475.jpg',
    caption: 'The U.S. Army transport Buford, nicknamed the "Soviet Ark" (Library of Congress).',
    body: ['Before dawn on December 21, 1919, the old Army transport ship USAT Buford sailed from New York harbor carrying 249 deported radicals to Soviet Russia. Newspapers nicknamed it the "Soviet Ark."',
      'Most passengers had been rounded up in the first Palmer Raids. Many had lived in America for years; some left wives and children behind on the dock. Few had been convicted of any crime — being a member of the wrong organization was enough.',
      'The most famous passenger was the anarchist writer Emma Goldman. The Ark showed how far the government would go: not just arrest, but expel.'],
    source: 'Library of Congress via Wikimedia Commons (public domain); ushistory.org, ch. 46.' },

  { id: 'strikes', room: 'w2', at: [24, 7, 'N'], kind: 'Photograph', eq: ['A1'], title: 'The Year of Strikes', date: '1919',
    img: 'Coolidge inspects militia.jpg',
    caption: 'Massachusetts Governor Calvin Coolidge inspects militia during the Boston police strike, 1919.',
    body: ['In 1919, more than 3,000 strikes involved about 4 million workers. They included the Seattle General Strike, a nationwide steel strike, and even a strike by the Boston police.',
      'Many Americans blamed the strikes on foreign-born radicals and communists. Governor Calvin Coolidge broke the police strike and became a national hero.'],
    quote: { text: 'There is no right to strike against the public safety by anybody, anywhere, any time.', who: 'Calvin Coolidge, 1919' },
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'palmer', room: 'w2', at: [30, 7, 'N'], kind: 'Portrait', eq: ['A1', 'A2'], title: 'The Palmer Raids', date: 'Nov 1919 – Jan 1920',
    img: 'PALMER, A. MITCHELL. HONORABLE LCCN2016857358 (cropped).jpg',
    caption: 'Attorney General A. Mitchell Palmer, c. 1919.',
    body: ['In June 1919, anarchist bombs exploded in eight cities. One wrecked the Washington home of Attorney General A. Mitchell Palmer.',
      'Palmer launched raids against suspected radicals. Thousands were arrested, often without warrants, and many were held without lawyers. Most were never charged with any crime.',
      'Palmer predicted a revolution on May Day 1920. When none came, the public turned on him — but the fear lingered.'],
    source: 'ushistory.org, ch. 46; Library of Congress via Wikimedia Commons.' },

  { id: 'goldman', room: 'w2', at: [31, 8, 'E'], kind: 'Portrait', eq: ['A2'], title: 'Emma Goldman, Deported', date: '1919',
    img: 'Emma Goldman seated.jpg',
    caption: 'Anarchist Emma Goldman, c. 1911.',
    body: ['Emma Goldman had lived in America for 34 years. She lectured on anarchism, women\'s rights and free speech, and was jailed in 1917 for campaigning against the draft.',
      'In 1919 the government used a new law to strip her of residency and put her on the Buford — the "Soviet Ark" — with 248 others. Look at the ship in the middle of this room.'],
    source: 'Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'hoover', room: 'w2', at: [31, 14, 'E'], kind: 'Portrait', eq: ['A1'], title: 'J. Edgar Hoover\'s Card Files', date: '1919–1924',
    img: 'J.E. Hoover, Bu. of Investigation, Dept. of Justice, (12-22-24) LCCN2016849877.jpg',
    caption: 'J. Edgar Hoover of the Bureau of Investigation, December 22, 1924.',
    body: ['Palmer put a 24-year-old Justice Department lawyer, J. Edgar Hoover, in charge of a new "Radical Division." Hoover built a card index on hundreds of thousands of people and organizations suspected of radical ideas.',
      'Those files supplied the names for the Palmer Raids. In 1924 Hoover became head of the Bureau of Investigation — later the FBI — and ran it for 48 years.'],
    source: 'Savvas, Topic 12.6; Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'sacco', room: 'w2', at: [23, 8, 'W'], kind: 'Photograph', eq: ['A2', 'D2'], title: 'Sacco and Vanzetti', date: '1920–1927',
    img: 'Sacvan.jpg',
    caption: 'Bartolomeo Vanzetti and Nicola Sacco, handcuffed together, 1923.',
    body: ['In 1920, two Italian immigrants and admitted anarchists, Nicola Sacco and Bartolomeo Vanzetti, were arrested for a deadly payroll robbery in South Braintree, Massachusetts.',
      'The evidence was weak, and the judge openly showed prejudice against them. They were convicted in 1921. Despite protests around the world, they were executed on August 23, 1927.',
      'In 1977, Massachusetts Governor Michael Dukakis declared that they had not received a fair trial.'],
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'quota21', room: 'w2', at: [23, 14, 'W'], kind: 'Political cartoon', eq: ['A1', 'A2', 'D2'], title: 'The Emergency Quota Act', date: 'May 1921',
    img: 'Illus. for article "an alien anti-dumping bill" in The Literary Digest, May 7, 1921, p. 13, reprinting a cartoon by Hallhan for Providence Evening Bulletin, showing funnel bridging Atlantic LCCN2007680185.jpg',
    caption: '"The Only Way to Handle It": Uncle Sam narrows the funnel from Europe. Providence Evening Bulletin, reprinted in The Literary Digest, May 7, 1921.',
    body: ['Nativism — favoring native-born Americans over immigrants — surged after the war. Congress responded in 1921 with the first numerical limits on European immigration.',
      'Each nationality was capped at 3% of its population in the U.S. in 1910. Because most Southern and Eastern Europeans (Italians, Poles, Jews, Greeks) arrived after 1890, their numbers were cut the most.',
      'The cartoonist approved: Europe pours in at the top, and Uncle Sam lets only a trickle out the bottom.'],
    quote: { text: 'The number of aliens of any nationality who may be admitted … shall be limited to 3 per centum of the number of foreign-born persons of such nationality resident in the United States as determined by the United States census of 1910.', who: 'Emergency Quota Act, May 19, 1921, sec. 2' },
    source: 'Emergency Quota Act of 1921 (42 Stat. 5); Library of Congress via Wikimedia Commons.' },

  { id: 'act24', room: 'w2', at: [24, 15, 'S'], kind: 'Primary source · newspaper', eq: ['A2', 'D2'], title: 'The Immigration Act of 1924', date: '1924',
    img: 'America of the melting pot comes to end.png',
    caption: 'New York Times coverage of the 1924 Immigration Act.',
    body: ['The Johnson-Reed Act of 1924 went further: quotas fell to 2% of each nationality\'s population in 1890 — before most Southern and Eastern Europeans had arrived. Total immigration was capped at about 165,000 a year. The law also barred immigrants from Asia almost entirely, and stayed in force until 1965.',
      'Quantitative evidence: immigration fell from about 805,000 in 1921 to under 300,000 after the 1924 Act took full effect. The jump in 1924 came as people rushed to enter before the stricter law began.'],
    chart: { title: 'Immigration Shut Down', date: '1921–1926', unit: 'thousand immigrants', groups: ['1921', '1922', '1923', '1924', '1925', '1926'], series: [{ name: 'Immigrants admitted', values: [805, 310, 523, 707, 294, 304] }] },
    source: 'Immigration Act of 1924 (43 Stat. 153); Annual Reports of the Commissioner General of Immigration, 1921–1926; Wikimedia Commons.' },

  { id: 'svfilm', room: 'w2', at: [27, 15, 'S'], kind: 'Film', eq: ['A2', 'D2'], title: 'The World Protests', date: '1921–1927',
    video: 'assets/video/sacco-vanzetti.mp4', img: 'Save Sacco and Vanzetti.jpg',
    caption: 'The funeral procession for Sacco and Vanzetti, Hanover Street, Boston, August 28, 1927 (silent newsreel).',
    body: ['After the executions, thousands of mourners marched behind the coffins through Boston in the rain. The Sacco and Vanzetti case had become a worldwide cause. Crowds marched in London, Paris, Buenos Aires and Sydney; bombs were even mailed to American embassies.',
      'To supporters, the two men were being executed for being Italian anarchists, not for murder. To many other Americans, the protests proved that radicals were dangerous. Two perspectives on the same trial (D2).'],
    source: '1927 newsreel footage (public domain), via the Internet Archive; Wikimedia Commons.' },

  { id: 'gate', room: 'w2', at: [30, 15, 'S'], kind: 'Political cartoon', eq: ['A1', 'D2'], title: '"Close the Gate"', date: 'July 1919',
    img: 'Close the gate - First Red Scare political cartoon.jpg',
    caption: '"Close the Gate," Chicago Tribune, 1919. A bomb-carrying "undesirable" slips under the gate.',
    body: ['This 1919 cartoon shows the fear behind nativism: an immigrant drawn as a bomb-carrying anarchist slipping into the U.S. under a gate marked "immigration restrictions."',
      'Cartoons like this linked immigrants with radicals and violence, even though almost all immigrants were neither. Radical groups really did print newspapers and pamphlets in secret — possessing "subversive literature" could get an immigrant arrested and deported.',
      'Rumor has it there is a hideout somewhere off this very room. Look along the north wall.'],
    source: 'Chicago Tribune, 1919; Wikimedia Commons (public domain).' },

  // ───────────── SECRET · THE HIDEOUT (off Room 2's north wall): a radical print shop ─────────────
  { id: 'mimeo', room: 'nook', centerpiece: 'mimeo', kind: 'Object', eq: ['A1'], title: 'The Hidden Press', date: '1918–1920',
    body: ['Radicals could not buy newspaper ads, so they made their own. A stencil copier like this mimeograph could turn out thousands of leaflets in a back room, cheaply and quietly.',
      'In August 1918, Jacob Abrams and four other Russian-born immigrants threw leaflets from a New York loft window, protesting U.S. troops in Russia. One read "Workers — Wake Up!!" They were sentenced to as much as 20 years in prison under the Sedition Act.',
      'The Supreme Court upheld their convictions in Abrams v. United States (1919). Justice Holmes dissented — and his idea that truth should win in open debate became the heart of the ACLU\'s fight, and of the Gitlow case.'],
    quote: { text: 'The best test of truth is the power of the thought to get itself accepted in the competition of the market.', who: 'Justice Oliver Wendell Holmes, dissenting in Abrams v. United States (1919)' },
    source: 'Abrams v. United States, 250 U.S. 616 (1919) (Holmes, J., dissenting).' },

  { id: 'raids', room: 'nook', at: [27, 2, 'N'], kind: 'Primary source · newspaper', eq: ['A1', 'A2'], title: '"Deportation for All Radicals"', date: 'November 8, 1919',
    img: 'The Evening World November 8 1919.jpg',
    caption: 'The Evening World (New York), November 8, 1919.',
    body: ['On the night of November 7, 1919 — the second anniversary of the Russian Revolution — federal agents raided the Union of Russian Workers in a dozen cities. This was the next day\'s front page.',
      'Agents carted away piles of pamphlets and newspapers as "evidence." In January 1920 a second, larger wave of raids arrested thousands more. Owning the wrong literature, or belonging to the wrong group, was often the only charge.'],
    source: 'The Evening World, 8 Nov. 1919; Wikimedia Commons (public domain).' },

  { id: 'manifesto', room: 'nook', at: [26, 2, 'W'], kind: 'Primary source · pamphlet', eq: ['A1'], title: '"Deportation: Its Meaning and Menace"', date: 'December 1919',
    img: 'Alexander Berkman and Emma Goldman - Deportation, Its Meaning and Menance - 1919.djvu',
    caption: 'Pamphlet by Alexander Berkman and Emma Goldman, Ellis Island, December 1919.',
    body: ['Anarchists Emma Goldman and Alexander Berkman wrote this "last message to the people of America" while they were held at Ellis Island. Days later they were deported to Russia on the Buford — the "Soviet Ark" in Room 2.',
      'They argued that deporting people for their ideas threatened every American\'s freedom of speech. Pamphlets like this one were exactly what agents seized in the raids.'],
    source: 'Berkman, Alexander, and Emma Goldman. Deportation: Its Meaning and Menace, 1919; Wikimedia Commons (public domain).' },

  { id: 'ellis', room: 'nook', at: [28, 2, 'E'], kind: 'Photograph', eq: ['A1', 'A2'], title: 'Waiting at Ellis Island', date: 'January 3, 1920',
    img: 'Radicals awaiting deportation.jpg',
    caption: 'People arrested in the January 1920 raids wait at Ellis Island for deportation hearings.',
    body: ['This photo was taken the day after the raids of January 2, 1920. The people on these benches were held at Ellis Island — where many of them had first entered America — until officials decided whether to deport them.',
      'Far fewer were deported than arrested. Assistant Secretary of Labor Louis Post reviewed the cases and cancelled most of the deportation orders, finding that many arrests had no legal basis. About 550 people were deported.'],
    source: 'Photograph, 3 Jan. 1920; Wikimedia Commons (public domain).' },

  // ───────────── ROOM 3 · ACLU ─────────────
  { id: 'scales', room: 'w3', centerpiece: 'scales', kind: 'Object', eq: ['A1', 'A2'], title: 'The Scales of Justice', date: '1920',
    body: ['The ACLU did not pass laws or win elections. Its only tool was the court system — and the Bill of Rights written in 1791.',
      'The scales stand for the balance at the center of A1: the government\'s duty to protect the common good on one side, and every individual\'s rights on the other. In 1920, the ACLU argued that the Red Scare had tipped the scales far too far toward government power.',
      'The first ten amendments promised free speech, a free press, peaceful assembly, a fair trial and a lawyer — but in the 1920s, those promises were mostly enforced only against the federal government, not the states. That would change with a case in the next room.'],
    list: { title: 'The rights the ACLU fought for', items: ['1st Amendment — speech, press, religion, assembly', '4th Amendment — no unreasonable searches (the Palmer Raids used none)', '5th & 6th Amendments — due process, a lawyer, a fair trial', '14th Amendment — equal protection and due process from the states'] },
    source: 'U.S. Const. amends. I–X, XIV; ACLU history.' },

  { id: 'aclu', room: 'w3', at: [35, 7, 'N'], kind: 'Portrait', eq: ['A1', 'A2'], title: 'The ACLU Is Born', date: 'January 1920',
    img: 'Roger Baldwin 1923.jpg',
    caption: 'Roger Nash Baldwin, the ACLU\'s first director, 1923.',
    body: ['In January 1920 — just weeks after the Palmer Raids — a group of activists founded the American Civil Liberties Union in New York City.',
      'It grew out of the National Civil Liberties Bureau, which had defended conscientious objectors during World War I. Roger Baldwin, who had gone to prison for refusing the draft, led it for 30 years.',
      'Its mission: defend the Bill of Rights for everyone — including people whose ideas were unpopular. Its logic was simple. If the government can silence one unpopular group, it can silence anyone.'],
    list: { title: 'Who the ACLU defended in the 1920s', items: ['Immigrants facing deportation', 'Labor organizers arrested for speaking at strikes', 'Socialists and communists jailed for their writing', 'Teachers of evolution', 'Religious minorities'] },
    source: 'Savvas, Topic 12.6; ACLU history; Wikimedia Commons (public domain).' },

  { id: 'eastman', room: 'w3', at: [38, 7, 'N'], kind: 'Portrait', eq: ['A2'], title: 'The Founders', date: '1920',
    img: 'Mrs. Crystal Eastman Benedict by Edmonston, Washington, D.C..jpg',
    caption: 'Crystal Eastman, lawyer, suffragist and ACLU co-founder.',
    body: ['The ACLU\'s founders came from many causes. Crystal Eastman was a lawyer and women\'s-rights leader. Others included the social reformer Jane Addams, Helen Keller, the future Supreme Court Justice Felix Frankfurter, and the socialist Norman Thomas.',
      'They disagreed about plenty — but agreed that the government had trampled free speech, free assembly and due process during and after the war.'],
    source: 'Wikimedia Commons (public domain).' },

  { id: 'darrow', room: 'w3', at: [41, 7, 'N'], kind: 'Portrait', eq: ['A2'], title: 'Clarence Darrow for the Defense', date: '1925',
    img: 'Clarence Darrow during Scopes Trial cph.3a44036.jpg',
    caption: 'Clarence Darrow at Dayton, Tennessee, during the Scopes trial, 1925 (Library of Congress).',
    body: ['Clarence Darrow was the most famous defense lawyer in America — known for defending union leaders, radicals and people facing the death penalty.',
      'When the ACLU took on the Scopes case, Darrow volunteered for free. The ACLU worried his fame and his open mockery of religion would turn the trial into a circus. It did.'],
    source: 'Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'butler', room: 'w3', at: [35, 15, 'S'], kind: 'Portrait', eq: ['A1', 'D2'], title: 'John Scopes and the Butler Act', date: 'March – July 1925',
    img: 'John T. Scopes LCCN2014718362.jpg',
    caption: 'John T. Scopes, the Dayton, Tennessee, teacher at the center of the trial, 1925.',
    body: ['In 1925, Tennessee banned teaching human evolution in public schools. The ACLU announced it would pay for the defense of any teacher willing to test the law in court.',
      'Business leaders in Dayton, Tennessee, saw a chance for publicity. They recruited John Scopes, a 24-year-old science teacher and football coach, to be that test case.'],
    quote: { text: 'It shall be unlawful for any teacher … to teach any theory that denies the story of the Divine Creation of man as taught in the Bible, and to teach instead that man has descended from a lower order of animals.', who: 'The Butler Act, Tennessee, 1925' },
    source: 'Tennessee Public Acts, 1925, ch. 27; Glencoe American Issues 21.5; Library of Congress via Wikimedia Commons.' },

  { id: 'scopes', room: 'w3', at: [38, 15, 'S'], kind: 'Photograph', eq: ['D2'], title: 'The Scopes "Monkey Trial"', date: 'July 1925',
    img: 'Tennessee v. John T. Scopes Trial- Outdoor proceedings on July 20, 1925, showing William Jennings Bryan and Clarence Darrow. (2 of 4 photos) (2898243103) crop.jpg',
    caption: 'Clarence Darrow questions William Jennings Bryan outdoors, July 20, 1925.',
    body: ['The trial pitted two famous lawyers against each other: Clarence Darrow for the defense and three-time presidential candidate William Jennings Bryan for the prosecution.',
      'In the summer heat, the trial moved outdoors, where Darrow called Bryan himself to the stand as an expert on the Bible. Reporters treated it as a clash between rural tradition and modern science.',
      'Scopes was found guilty and fined $100 — later overturned on a technicality. Bryan died five days after the trial ended.'],
    source: 'Glencoe American Issues 21.5; Smithsonian Institution via Wikimedia Commons.' },

  { id: 'monkey', room: 'w3', at: [41, 15, 'S'], kind: 'Political cartoon', eq: ['D2'], title: '"You Can\'t Make a Monkey Out of Me"', date: 'May 31, 1925',
    img: 'Bryan says \'You Can\'t Make a Monkey Out of Me\'- May 31, 1925 cartoon by Edwin Marcus.png',
    caption: 'Edwin Marcus, The New York Times, May 31, 1925.',
    body: ['Weeks before the trial, cartoonist Edwin Marcus drew Bryan as he saw himself: a defender of faith refusing to be "made a monkey of" by evolution.',
      'Big-city newspapers mostly sided with Darrow and science; many rural Americans sided with Bryan and the Bible. Comparing cartoons from both sides shows how the same trial meant very different things to different Americans (D2).'],
    source: 'Edwin Marcus, The New York Times, 31 May 1925; Wikimedia Commons (public domain).' },

  { id: 'kirby', room: 'w3', at: [34, 8, 'W'], kind: 'Political cartoon', eq: ['D2'], title: 'A Classroom Without Evolution', date: '1925',
    img: 'Rollin Kirby Scopes Trial Cartoon.jpg',
    caption: 'Rollin Kirby, "Classroom in Proposed Bryan University of Tennessee," New York World, 1925.',
    body: ['Rollin Kirby, a three-time Pulitzer Prize winner, mocked the Butler Act: a Tennessee teacher points to a map of a flat Earth, with Bryan\'s portrait on the wall and Hell drawn as a real place.',
      'Kirby\'s point: if the state can decide what science teachers say, it can decide what anyone says. That was the ACLU\'s argument too.'],
    source: 'Rollin Kirby, New York World, 1925; Wikimedia Commons (public domain).' },

  { id: 'rappleyea', room: 'w3', at: [42, 8, 'E'], kind: 'Photograph', eq: ['D2'], title: 'Dayton Plans a Test Case', date: 'June 1925',
    img: 'Tennessee v. John T. Scopes Trial- John Thomas Scopes (l) and George Washington Rappleyea (r) (2898291163).jpg',
    caption: 'John T. Scopes (left) and George Rappleyea in Dayton, Tennessee, June 1925 (Smithsonian Institution).',
    body: ['George Rappleyea, a mining engineer, read the ACLU\'s newspaper offer to defend any teacher who tested the Butler Act. At Robinson\'s Drug Store in Dayton, he and other town leaders talked young John Scopes into being that teacher.',
      'Scopes was not even sure he had taught evolution — he had substituted in biology class using a textbook that included it. Dayton got what it wanted: reporters, preachers, souvenir sellers and even trained chimpanzees poured into town, and the trial became the first in America broadcast live on radio.'],
    source: 'Glencoe American Issues 21.5; Smithsonian Institution via Wikimedia Commons (no known restrictions).' },

  { id: 'bryan', room: 'w3', at: [42, 14, 'E'], kind: 'Portrait', eq: ['D2'], title: 'William Jennings Bryan', date: '1860–1925',
    img: 'William Jennings Bryan, 1860-1925 (cropped).jpg',
    caption: 'William Jennings Bryan, c. 1908.',
    body: ['Bryan ran for president three times, served as Secretary of State, and championed farmers, women\'s suffrage and Prohibition.',
      'He saw evolution as dangerous: he believed "survival of the fittest" had helped justify World War I. To him, the Butler Act protected parents\' right to decide what their children were taught — a different view of the common good (A1, D2).'],
    source: 'Library of Congress via Wikimedia Commons (public domain).' },

  // ───────────── ROOM 4 · GITLOW ─────────────
  { id: 'press', room: 'w4', centerpiece: 'press', kind: 'Object', eq: ['A1', 'A2'], title: 'The Printing Press', date: '1919',
    body: ['In 1919, Benjamin Gitlow helped print and distribute 16,000 copies of the "Left Wing Manifesto" in a socialist newspaper called The Revolutionary Age.',
      'The manifesto called for mass strikes and "revolutionary socialism." It did not lead to a single riot, strike or act of violence. Gitlow was arrested anyway, for what he had printed.',
      'A press like this one turned ideas into paper. The question in this room: can the government punish you for printing an idea, before anyone acts on it?'],
    source: 'Gitlow v. New York, 268 U.S. 652 (1925).' },

  { id: 'gitlow', room: 'w4', at: [46, 7, 'N'], kind: 'Portrait', eq: ['A1', 'A2'], title: 'Who Was Benjamin Gitlow?', date: '1919',
    img: 'Benjamin Gitlow 1924 Edit.jpg',
    caption: 'Benjamin Gitlow, c. 1924–25.',
    body: ['Benjamin Gitlow was a New York socialist and a leader of the party\'s radical "Left Wing." In 1919 he helped publish the Left Wing Manifesto, which called for mass strikes and the overthrow of capitalism.',
      'The manifesto never led to any violence. Gitlow was still arrested in November 1919 and convicted under New York\'s Criminal Anarchy Law.'],
    source: 'Gitlow v. New York, 268 U.S. 652 (1925); Wikimedia Commons (public domain).' },

  { id: 'schenck', room: 'w4', at: [49, 7, 'N'], kind: 'Primary source · leaflet', eq: ['A1'], title: 'Before Gitlow: Schenck', date: '1919',
    img: 'Schenck v. United States Leaflet (Obverse).jpg',
    caption: 'The anti-draft leaflet at the center of Schenck v. United States.',
    body: ['In 1919, the Supreme Court ruled in Schenck v. United States that the government could punish speech that created a "clear and present danger." Charles Schenck had mailed leaflets urging men to resist the World War I draft.',
      'But Schenck was a federal case. The big open question: did the First Amendment limit the STATES at all?'],
    quote: { text: 'The most stringent protection of free speech would not protect a man in falsely shouting fire in a theatre and causing a panic.', who: 'Justice Oliver Wendell Holmes, Schenck v. United States (1919)' },
    source: 'Schenck v. United States, 249 U.S. 47 (1919); National Archives via Wikimedia Commons.' },

  { id: 'anarchylaw', room: 'w4', at: [52, 7, 'N'], kind: 'Political cartoon', eq: ['A1', 'D2'], title: 'Words as a Crime', date: '1919',
    img: 'Satterfield- Bolsheviks of the garden.jpg',
    caption: '"Bolsheviks of the Garden," Bob Satterfield, 1919. Uncle Sam hoes out radical "pests."',
    body: ['In 1919 cartoonists drew radicals as pests and weeds to be rooted out. States turned that mood into law.',
      'New York had passed its Criminal Anarchy Law in 1902, after an anarchist assassinated President William McKinley. Notice that it made words a crime: simply advocating the overthrow of government — by speech or in writing — was a felony, even if nobody acted on it.'],
    quote: { text: 'Criminal anarchy is the doctrine that organized government should be overthrown by force or violence … The advocacy of such doctrine either by word of mouth or writing is a felony.', who: 'New York Criminal Anarchy Law, 1902 (Penal Law §§160–161)' },
    source: 'N.Y. Penal Law §§160–161, as quoted in Gitlow v. New York; Satterfield, 1919, via Wikimedia Commons.' },

  { id: 'decision', room: 'w4', at: [46, 15, 'S'], kind: 'Portrait', eq: ['A1', 'A2'], title: 'The Decision: June 8, 1925', date: '7–2',
    img: 'Justice Edward Terry Sanford LCCN2016849750.jpg',
    caption: 'Justice Edward Terry Sanford, who wrote the majority opinion, 1924.',
    body: ['The Supreme Court upheld Gitlow\'s conviction, 7–2. The state, it said, could punish speech with a dangerous "tendency" before it led to violence.',
      'But in the same opinion Justice Sanford said something historic: the free-speech and free-press protections of the First Amendment apply to the states, through the Fourteenth Amendment\'s due process clause.',
      'Gitlow lost his case — but Americans gained protection from state governments, not just Congress. This is called incorporation.'],
    quote: { text: 'We may and do assume that freedom of speech and of the press … are among the fundamental personal rights and "liberties" protected by the due process clause of the Fourteenth Amendment from impairment by the States.', who: 'Justice Edward Sanford, Gitlow v. New York (1925)' },
    source: 'Gitlow v. New York, 268 U.S. 652 (1925); Library of Congress via Wikimedia Commons.' },

  { id: 'holmes', room: 'w4', at: [49, 15, 'S'], kind: 'Portrait', eq: ['D2'], title: 'The Dissent', date: '1925',
    img: 'HOLMES, OLIVER W. JUSTICE (cropped).jpg',
    caption: 'Justice Oliver Wendell Holmes Jr.',
    body: ['Justices Oliver Wendell Holmes and Louis Brandeis dissented. Holmes argued that Gitlow\'s manifesto posed no clear and present danger: it was an argument, and in a free country arguments should be met with other arguments.',
      'Over time, the Holmes view won. In 1969 (Brandenburg v. Ohio) the Court ruled that speech can be punished only if it is meant to incite "imminent lawless action."'],
    quote: { text: 'Every idea is an incitement. It offers itself for belief and if believed it is acted on unless some other belief outweighs it.', who: 'Justice Holmes, dissenting, Gitlow v. New York (1925)' },
    source: 'Gitlow v. New York (1925), Holmes dissenting; Library of Congress via Wikimedia Commons.' },

  { id: 'legacy', room: 'w4', at: [52, 15, 'S'], kind: 'Photograph', eq: ['A1', 'A2'], title: 'Legacy: Incorporation', date: '1925 → today',
    img: 'The Supreme Court of the United States in 1923.jpg',
    caption: 'The Supreme Court in 1923 — the same nine justices who decided Gitlow two years later.',
    body: ['Gitlow began a process called selective incorporation, in which the Supreme Court applied the Bill of Rights to the states one right at a time.',
      'Today, a state cannot jail you for your opinions, ban a newspaper, or deny you a lawyer — protections that trace back to a 1920s radical who lost his own case.'],
    list: { title: 'One case, a chain reaction', items: ['1925 Gitlow v. New York — free speech', '1931 Near v. Minnesota — free press', '1940 Cantwell v. Connecticut — free exercise of religion', '1961 Mapp v. Ohio — no unreasonable search and seizure', '1963 Gideon v. Wainwright — the right to a lawyer', '1969 Brandenburg v. Ohio — only "imminent lawless action" can be punished'] },
    source: 'Near v. Minnesota (1931); Brandenburg v. Ohio (1969); Savvas, Topic 12.6; Wikimedia Commons.' },

  { id: 'brandeis', room: 'w4', at: [53, 8, 'E'], kind: 'Portrait', eq: ['A1', 'D2'], title: 'Louis Brandeis: More Speech', date: '1927',
    img: 'Louis Brandeis, head-and-shoulders studio portrait, facing front LCCN2004673443.jpg',
    caption: 'Justice Louis D. Brandeis, 1916.',
    body: ['Brandeis, the first Jewish justice on the Supreme Court, joined Holmes in the Gitlow dissent.',
      'Two years later, in Whitney v. California (1927), he explained why: the cure for dangerous ideas is not jail but answering them. His words are still quoted in free-speech cases today.'],
    quote: { text: 'If there be time to expose through discussion the falsehood and fallacies, to avert the evil by the processes of education, the remedy to be applied is more speech, not enforced silence.', who: 'Justice Brandeis, concurring, Whitney v. California (1927)' },
    source: 'Whitney v. California, 274 U.S. 357 (1927); Library of Congress via Wikimedia Commons.' },

  // ───────────── ROOM 5 · PROHIBITION ─────────────
  { id: 'still', room: 'w5', centerpiece: 'still', kind: 'Object', eq: ['A1'], title: 'The Moonshine Still', date: '1920–1933',
    body: ['Prohibition did not stop Americans from making alcohol — it moved the factory into barns, basements and backwoods. A copper pot still like this heated a fermented mash of corn, sugar and water; the alcohol boiled off first, ran through the coiled "worm" to cool, and dripped out as moonshine.',
      'Federal agents seized hundreds of thousands of stills. Badly made liquor could contain lead or methanol, and bootleggers also redistilled poisoned industrial alcohol. Thousands of drinkers were blinded or killed.',
      'An intended effect (less drinking) produced an unintended one: a dangerous, unregulated industry.'],
    effects: { intended: ['Alcohol consumption dropped, especially early on', 'Deaths from liver disease and arrests for drunkenness fell'],
      unintended: ['Home stills and bootleg liquor spread everywhere', 'Poisoned and badly made alcohol blinded and killed drinkers'] },
    source: 'Glencoe American Issues 21.7; Savvas, Topic 12.6.' },

  { id: 'asl', room: 'w5', at: [57, 7, 'N'], kind: 'Photograph', eq: ['A1'], title: 'The Dry Crusade', date: '1874–1919',
    img: 'Anti-Saloon League at White House, 1-16-24 LCCN2016848554.jpg',
    caption: 'An Anti-Saloon League delegation at the White House, January 16, 1924.',
    body: ['For decades, reformers blamed alcohol for poverty, domestic violence and political corruption. The Woman\'s Christian Temperance Union (1874) and the Anti-Saloon League (1893) led the fight.',
      'World War I helped the "drys": grain was needed for food, and many big brewers had German names.'],
    source: 'Glencoe American Issues 21.7 "The Impact of Prohibition"; Library of Congress via Wikimedia Commons.' },

  { id: 'volstead', room: 'w5', at: [60, 7, 'N'], kind: 'Portrait', eq: ['A1'], title: 'The 18th Amendment & Volstead Act', date: '1919–1920',
    img: 'VOLSTEAD, ANDREW H. HONORABLE LCCN2016857711 (cropped).jpg',
    caption: 'Congressman Andrew Volstead of Minnesota.',
    body: ['The 18th Amendment, ratified in January 1919, banned the manufacture, sale and transportation of "intoxicating liquors." It took effect on January 17, 1920.',
      'The Volstead Act, passed over President Wilson\'s veto, defined "intoxicating" as anything over 0.5% alcohol. Drinking itself was not illegal — and there were loopholes for church wine and doctors\' prescriptions.'],
    source: 'U.S. Const. amend. XVIII; National Prohibition Act (1919); Library of Congress via Wikimedia Commons.' },

  { id: 'pour', room: 'w5', at: [63, 7, 'N'], kind: 'Film', eq: ['A1'], title: 'Pouring It Out', date: '1920s',
    video: 'assets/video/prohibition-raid.mp4', img: '5 Prohibition Disposal(9) (cropped).jpg',
    caption: '"Capital Stirred by Biggest Hooch Raid," newsreel, Washington, D.C., 1923 (silent).',
    body: ['Enforcement was nearly impossible. The federal Prohibition Bureau started with only about 1,500 agents for the entire country, and many could be bribed.',
      'Agents smashed barrels and poured liquor into sewers for the newsreel cameras — but smugglers brought it across the Canadian border and in boats from the Caribbean.'],
    source: 'Glencoe American Issues 21.7; 1923 newsreel via the Internet Archive (public domain).' },

  { id: 'wheeler', room: 'w5', at: [56, 8, 'W'], kind: 'Portrait', eq: ['A1'], title: 'Wayne Wheeler, the Dry Boss', date: '1920',
    img: 'Wayne Bidwell Wheeler, half-length portrait (cropped).png',
    caption: 'Wayne B. Wheeler of the Anti-Saloon League, 1920.',
    body: ['Wayne Wheeler, the Anti-Saloon League\'s lawyer and lobbyist, invented "pressure politics": the League would back any candidate, from either party, who promised to vote dry — and pour money and votes against anyone who didn\'t.',
      'It worked. Wheeler helped write the Volstead Act and was called the most powerful man in Washington. It shows citizens\' groups shaping laws in the name of the common good (A1).'],
    source: 'Library of Congress via Wikimedia Commons (public domain); Daniel Okrent, Last Call (2010).' },

  { id: 'lastlap', room: 'w5', at: [56, 14, 'W'], kind: 'Political cartoon', eq: ['A1', 'D2'], title: '"The Last Lap!"', date: 'January 2, 1918',
    img: '"The Last Lap" ("Nationwide Prohibition") January 2, 1918 cartoon by Satterfield.jpg',
    caption: 'Bob Satterfield, January 2, 1918: the 18th Amendment heads to the state legislatures.',
    body: ['Congress passed the 18th Amendment in December 1917. It still needed 36 state legislatures to ratify it — the "last lap" in this cartoon.',
      'It took them just 13 months. By January 1919, 36 states had said yes; eventually 46 of 48 did. Most Americans in 1919 believed Prohibition would make the country healthier and safer.'],
    source: 'Bob Satterfield, 2 Jan. 1918; Wikimedia Commons (public domain).' },

  { id: 'speakeasy', room: 'w5', at: [64, 8, 'E'], kind: 'Painting', eq: ['A1', 'D2'], title: 'The Speakeasy', date: '1925',
    img: 'Speakeasy, by Guy Pene du Bois.png',
    caption: 'Speakeasy by Guy Pène du Bois, 1925.',
    body: ['Illegal bars called speakeasies — because you had to speak softly, or give a password, to get in — spread everywhere. New York City alone had an estimated 30,000 or more.',
      'Speakeasies changed social life. Unlike the old men-only saloons, they welcomed women, and they became stages for jazz.',
      'Many hid behind ordinary fronts: a store, a garage, a basement. There is one just off this room — look for a doorway on the south wall.'],
    source: 'Glencoe American Issues 21.7; Guy Pène du Bois via Wikimedia Commons (public domain).' },

  { id: 'capone', room: 'w5', at: [57, 15, 'S'], kind: 'Photograph', eq: ['A1'], title: 'Al Capone and Organized Crime', date: '1925–1931',
    img: 'Al Capone in 1930 (manually dusted).jpg',
    caption: 'Al Capone at the Chicago Detective Bureau, 1930.',
    body: ['Prohibition handed a fortune to gangsters. In Chicago, Al Capone ran bootlegging, gambling and speakeasies, earning an estimated $100 million a year and paying off police and politicians.',
      'Gang wars over territory killed hundreds. On February 14, 1929 — the St. Valentine\'s Day Massacre — Capone\'s men were blamed for gunning down seven rivals.',
      'Capone was never convicted of bootlegging or murder. He went to prison in 1931 for income-tax evasion.'],
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'effects', room: 'w5', at: [63, 15, 'S'], kind: 'Political cartoon', eq: ['A1', 'D2'], title: 'Intended vs. Unintended Effects', date: 'August 26, 1923',
    img: 'Too Many Holes to Watch-August 26, 1923 cartoon by Edwin Marcus.png',
    caption: '"Too Many Holes to Watch," Edwin Marcus, The New York Times, August 26, 1923. The Prohibition cat can\'t guard every rum-runner\'s hole along the Canadian border.',
    effects: { intended: ['Alcohol consumption dropped, especially early on', 'Deaths from liver disease and arrests for drunkenness fell', 'Supporters believed families and workplaces were safer'],
      unintended: ['Organized crime grew rich and powerful', 'Police, judges and politicians took bribes', 'Governments lost alcohol tax money', 'Bootleg and poisoned industrial alcohol blinded and killed drinkers', 'Millions of ordinary people became lawbreakers'] },
    body: ['By 1923 even cartoonists could see the problem: the border was too long and smugglers too many for agents to stop.',
      'Historians still debate Prohibition. It did reduce drinking — but it also created a huge illegal economy and taught a generation to ignore the law. That is the A1 question in action: when does the government\'s idea of the common good justify limiting individual choices?'],
    source: 'Edwin Marcus, The New York Times, 26 Aug. 1923; Glencoe American Issues 21.7; Savvas, Topic 12.6.' },

  { id: 'repeal', room: 'w5', at: [64, 14, 'E'], kind: 'Photograph', eq: ['A1'], title: 'Repeal: The 21st Amendment', date: '1933',
    img: 'F.D. Roosevelt signing beer bill, March 22?, 1933 LCCN2016851306.jpg',
    caption: 'President Franklin D. Roosevelt signs the beer bill, March 1933.',
    body: ['When the Great Depression hit, the arguments for Prohibition collapsed. Legal alcohol would create jobs and tax revenue the government badly needed.',
      'In March 1933, FDR signed a law allowing light beer. On December 5, 1933, the 21st Amendment repealed the 18th — the only amendment ever to cancel another.'],
    source: 'U.S. Const. amend. XXI; Library of Congress via Wikimedia Commons.' },

  // ───────────── SPEAKEASY ─────────────
  { id: 'joe', room: 'speak', at: [57, 19, 'W'], kind: 'Photograph', eq: ['A1'], title: '"Joe Sent Me": Izzy and Moe', date: '1920–1925',
    img: 'Izzy Einstein and Moe Smith.jpg',
    caption: 'Former Prohibition agents Izzy Einstein (left) and Moe Smith share a legal toast, 1935.',
    body: ['You found the speakeasy! Speakeasies used passwords ("Joe sent me"), peepholes in the door, hidden rooms and secret exits to dodge raids. Some had buttons that tipped the whole bar\'s stock into the sewer.',
      'The most famous agents who got in anyway were Izzy Einstein and Moe Smith. They wore disguises — gravediggers, fishermen, football players — ordered a drink, and then arrested the bartender. Together they made about 4,900 arrests before they were fired in 1925, partly for being more famous than their bosses.',
      'In Game mode, look around — the bartender left something behind.'],
    source: 'Glencoe American Issues 21.7; Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'flappers', room: 'speak', at: [63, 19, 'E'], kind: 'Political cartoon', eq: ['D2'], title: '"What For?"', date: 'June 1, 1929',
    img: 'Bootlegger cartoon San Bernardino Sun, 1 June 1929.jpg',
    caption: 'San Bernardino Sun, June 1, 1929.',
    body: ['"The paper says a big bootlegger has been arrested." "What for?"',
      'By 1929 the joke was that buying illegal liquor had become so normal that a bootlegger\'s arrest seemed puzzling. Millions of ordinary Americans had become customers of organized crime — one of Prohibition\'s biggest unintended effects.'],
    source: 'San Bernardino Sun, 1 June 1929; Wikimedia Commons (public domain).' },

  // ───────────── REFERENCE ROOM ─────────────
  { id: 'works', room: 'ref', at: [70, 7, 'N'], kind: 'Bibliography', title: 'Works Cited', bibliography: true,
    sign: { heading: 'Works Cited', lines: ['Every book, article, court case', 'and archive we used is filed in', 'the card catalog to your right.', '', 'Click the card catalog to open', 'the full bibliography.'] } },
];

export const BIBLIOGRAPHY = [
  'Savvas Learning Company. United States History, Topic 12: "The Roaring Twenties," Lessons 12.2–12.8.',
  'Henretta, James A., et al. America\'s History (AP edition), Chapter 21.',
  'Staples, Brent. "Unearthing a Riot." The New York Times Magazine, 19 Dec. 1999. Reprinted in American History Volume II, 16th ed., McGraw-Hill/Dushkin, 2001, Article 17.',
  'Glencoe/McGraw-Hill. American Issues: A Documentary Reader, 1994. Ch. 21.2 "The Revived KKK," 21.5 "The Controversy of Evolution," 21.7 "The Impact of Prohibition."',
  'Independence Hall Association. "The Twenties." U.S. History Online Textbook, ushistory.org/us/46.asp.',
  'ABC News. The Century: America\'s Time — Boom to Bust. 1999.',
  'Wilkerson, Isabel. The Warmth of Other Suns: The Epic Story of America\'s Great Migration. Random House, 2010.',
  'Okrent, Daniel. Last Call: The Rise and Fall of Prohibition. Scribner, 2010.',
  'Du Bois, W.E.B. "Returning Soldiers." The Crisis, vol. 18, May 1919.',
  'Gitlow v. New York, 268 U.S. 652 (1925).',
  'Schenck v. United States, 249 U.S. 47 (1919).',
  'Abrams v. United States, 250 U.S. 616 (1919).',
  'Berkman, Alexander, and Emma Goldman. Deportation: Its Meaning and Menace. Ellis Island, New York, 1919.',
  'Whitney v. California, 274 U.S. 357 (1927).',
  'Brandenburg v. Ohio, 395 U.S. 444 (1969).',
  'Emergency Quota Act of 1921; Immigration Act of 1924; National Prohibition (Volstead) Act of 1919; Tennessee Butler Act of 1925; U.S. Constitution, Amendments XIV, XVIII, XXI.',
  'Chicago Commission on Race Relations. The Negro in Chicago: A Study of Race Relations and a Race Riot. 1922.',
  'U.S. Census Bureau. Decennial Census, 1910, 1920, 1930.',
  'Annual Reports of the Commissioner General of Immigration, 1921–1926.',
  'Images: Library of Congress, National Archives, Smithsonian Institution, National Portrait Gallery and newspapers of 1918–1929 (all public domain), via Wikimedia Commons. Full list below.',
  'Films and music: public-domain newsreels and 78 rpm records (published 1930 or earlier / recorded 1925 or earlier) via the Internet Archive and Library of Congress.',
  '3D textures: three.js example textures (MIT); damask wallpaper ("Floral Jacquard") and stucco from Poly Haven (CC0); lighting environment from Poly Haven (CC0) via pmndrs/assets.',
];

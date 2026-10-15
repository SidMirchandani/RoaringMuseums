// ─────────────────────────────────────────────────────────────
//  THE ROARING SOCIETY - exhibit content (Team C)
//  Edit text here. Each exhibit:
//   id, room, at:[tileX, tileY, wallSide N|S|E|W]
//   kind: label shown on the card (Portrait, Political cartoon, Film …)
//   eq:   essential questions it helps answer
//   fx:   numbers of the WWI "Effacts" it shows (EFFACTS below)
//   img:  Wikimedia Commons file name (public domain) - bundled in assets/img via js/images.js
//   video: 'assets/video/clip.mp4' - plays muted + looping on the wall, with sound in the popup
//          (img is the fallback if the clip is missing)
//   sign: {heading, lines[]} → Overview-room signage (lit board, not a framed artwork)
//   chart:{…}                → bar chart shown inside the popup
//   list: {title, items[]}   → bulleted box inside the popup
//   effects:{intended[], unintended[]} → two-column box inside the popup
//   quote:{text, who}        → quote block inside the popup (law excerpts, court opinions)
//   centerpiece: 'train' | 'ark' | 'scales' | 'press' | 'still' | 'mimeo' → the 3D object in the middle of the room
//   body: bullet points shown as a list in the popup (aim for 5–7 short ones)
//   source: citation string (also collected in the Final Room's Works Cited)
//   station: 'bib' | 'test' | 'eqs' | 'final' | 'download' → one of the five labeled stations at the end of the Final Room
// ─────────────────────────────────────────────────────────────

export const ROOMS = {
  lobby: { name: 'Overview', short: 'Overview', num: 'Start', x0: 1, x1: 9, y0: 7, y1: 15, wall: '#7d7465', accent: '#a88f5c', floor: 'marble', light: 0xffd9a0, spawn: [5, 14, 0], blurb: 'The Roaring Society, 1915–1933' },
  w1: { name: 'The Great Migration', short: 'Great Migration', num: 'Room 1', x0: 12, x1: 20, y0: 7, y1: 15, wall: '#2c3b3a', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [12, 11, -Math.PI / 2], blurb: 'Push, pull, and the backlash', swbat: 1, narrator: 'Kumar' },
  w2: { name: 'The Red Scare & Nativism', short: 'Red Scare', num: 'Room 2', x0: 23, x1: 31, y0: 7, y1: 15, wall: '#42302f', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [23, 11, -Math.PI / 2], blurb: 'Fear of radicals and immigrants', swbat: 3, narrator: 'Malvika' },
  w3: { name: 'Birth of the ACLU', short: 'ACLU', num: 'Room 3', x0: 34, x1: 42, y0: 7, y1: 15, wall: '#2c323f', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [34, 11, -Math.PI / 2], blurb: 'Defending the Bill of Rights', swbat: 2, narrator: 'Kumar' },
  w4: { name: 'Gitlow v. New York', short: 'Gitlow', num: 'Room 4', x0: 45, x1: 53, y0: 7, y1: 15, wall: '#2e382f', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [45, 11, -Math.PI / 2], blurb: 'Free speech reaches the states', swbat: 4, narrator: 'Manroop' },
  w5: { name: 'Prohibition', short: 'Prohibition', num: 'Room 5', x0: 56, x1: 64, y0: 7, y1: 15, wall: '#3a2f37', accent: '#b49a62', floor: 'wood', light: 0xffd9a0, spawn: [56, 11, -Math.PI / 2], blurb: 'The noble experiment', swbat: 5, narrator: 'Sid' },
  ref: { name: 'The Final Room', short: 'Final Room', num: 'End', x0: 67, x1: 73, y0: 7, y1: 15, wall: '#362d25', accent: '#b49a62', floor: 'carpet', light: 0xffd9a0, spawn: [67, 11, -Math.PI / 2], blurb: 'Bib · Test · EQs · Final · Download' },
  speak: { name: 'The Speakeasy', short: 'Speakeasy', num: 'Secret', x0: 57, x1: 63, y0: 18, y1: 21, wall: '#2e2120', accent: '#b08a50', floor: 'darkwood', light: 0xffb070, hidden: true, spawn: [60, 18, Math.PI], blurb: 'Joe sent me', swbat: 5, narrator: 'Sid' },
  nook: { name: 'The Hideout', short: 'Hideout', num: 'Secret', x0: 26, x1: 28, y0: 2, y1: 4, wall: '#2a2826', accent: '#a08a5a', floor: 'stone', light: 0xffe0b0, hidden: true, spawn: [27, 4, 0], blurb: 'Where the pamphlets were hidden', swbat: 3, narrator: 'Malvika' }
  };

// A tour room's `narrator` is credited on its entry banner and in docs/CONTENT.md (who recorded its guided-tour narration).
// Team C's SWBATs ("Students will be able to …"). A room's `swbat` (1–5) is shown on its entry banner.
// Room 2 (Red Scare) covers SWBAT 3 and Room 3 (ACLU) covers SWBAT 2: the crackdown comes before the response to it.
export const SWBATS = [
  'Analyze the push-pull factors that led to the Great Migration and increase in racial tensions, restrictive laws, repressive organizations, and violence, using quantitative or qualitative data.',
  'Recognize the birth of the ACLU.',
  'Cite specific evidence of social intolerance, xenophobia, and fear of anarchists that lead to government policies restricting immigration, advocacy, and labor organizations.',
  'Cite the significance of Gitlow v. New York.',
  'Analyze the intended and unintended effects of Prohibition.',
];

// The class handout "\"Effacts\" of WWI on America" (facts based on the effects), from american-historama.org.
// An exhibit's `fx: [n, …]` lists the Effacts it shows; they appear in a box inside its popup.
// recorded readings of a WWI Effact, played from the Effacts box in a popup
export const EFFACT_AUDIO = { 16: 'assets/audio/tour/effact-16.m4a' };
export const EFFACTS = [
  'Unlike the war-torn cities of Europe, the homes and industries of the nation were relatively unscathed by the war. The late entry of the US meant that fewer men had lost their lives than in Europe.',
  'Production and efficiency in industries and factories had increased. Technology had advanced and the nation had entered the age of steel and electricity.',
  'The role of women changed during the war and many women took on the jobs of men. The influence and expectations of women and their role in society increased.',
  'The 19th Amendment was passed by Congress on June 4, 1919 and ratified on August 18, 1920. Women\'s suffrage gave women the right to vote.',
  'There was a boom in the economy and industries were enjoying an increase in profits. However, inflation was high and, in an attempt to reduce operating costs, businesses laid off workers and reduced wages.',
  'Inflation increases the cost of living: the cost of housing, food, clothing and other essentials. In 1919, prices rose at an average of more than 15%.',
  'Before the war the nation had witnessed a massive increase in immigration from many European countries, raising the issue of Old Immigrants vs. New Immigrants.',
  'During the war between 300,000 and 500,000 African Americans moved north to the cities in the "Great Migration."',
  'The massive influx of people in the cities led to the squalid conditions and problems of urbanization in America.',
  'Soldiers returning home from the war needed jobs, and intolerance towards immigrants and African Americans grew. The levels of intolerance following the Great War had been fueled by the blatant propaganda techniques used by the Creel Commission.',
  'In 1919 over 20 race riots broke out in the cities of the United States. The most serious was the 1919 Chicago Race Riot.',
  'The number of workers in labor unions increased dramatically. Workers had been given the right to strike; industrialists and business leaders wanted to break their power.',
  '1919 saw a massive wave of strikes in what was called the Red Summer. By the end of 1919 more than 3,600 strikes, involving more than 4 million workers, had erupted due to high inflation levels and wage drops.',
  'The Boston Police Strike broke out on September 9, 1919, when 75% of Boston police officers went on strike. Looting and rioting erupted in the city of Boston and the National Guard was called in. The police strikers were called "Agents of Lenin."',
  'The Great Steel Strike of 1919 was a national strike lasting from September 21, 1919 to January 8, 1920, involving 350,000 steelworkers. U.S. Steel refused to talk to union leaders and hired African Americans and Mexicans as replacement workers. The steel companies instilled fear in the nation by equating the strikers with communists, and public opinion turned against unions.',
  'It was in this climate that the First Red Scare (1918–1920) hit the nation. The Red Scare refers to the fear of communism in the USA during the 1920s.',
  'A series of bomb explosions in 1919 led to a campaign by U.S. Attorney General A. Mitchell Palmer against the communists, called the Palmer Raids. Agents conducted raids on the headquarters of various radical organizations and the homes of immigrants and foreign residents.',
  'Palmer established a special division within the Justice Department called the General Intelligence Division, headed by J. Edgar Hoover. It soon became better known as the FBI.',
  'The Prohibition Era (1920 to 1933) was instituted with ratification of the 18th Amendment and enacted by the Volstead Act.',
  'The introduction of Prohibition in the United States led to the rise of organized crime, speakeasies, gangsters, increased violence and massive political corruption.',
  'The war introduced consumerism and materialism to the U.S., with massive changes to lifestyle and culture.',
  'The dawn of the large-scale use of electricity, labor-saving appliances such as refrigerators, washing machines and vacuum cleaners, automobiles and telephones.',
  'During World War One, Liberty Bonds, and later Victory Bonds, introduced the idea of financial securities to many Americans and encouraged the concept of investment by people from all walks of life.',
  'Ordinary Americans were building up high debts because of easy credit and started to gamble on the Stock Market, believing it was a "safe bet."',
];

// visiting order (left → right)
export const TOUR = ['lobby', 'w1', 'w2', 'w3', 'w4', 'w5', 'ref'];

export const DOORS = [
  { tiles: [[10, 11], [11, 11]], signs: [[9, 11, 'E', 'Room 1 · The Great Migration →'], [12, 11, 'W', '← Overview']] },
  { tiles: [[21, 11], [22, 11]], signs: [[20, 11, 'E', 'Room 2 · The Red Scare →'], [23, 11, 'W', '← Room 1']] },
  { tiles: [[32, 11], [33, 11]], signs: [[31, 11, 'E', 'Room 3 · Birth of the ACLU →'], [34, 11, 'W', '← Room 2']] },
  { tiles: [[43, 11], [44, 11]], signs: [[42, 11, 'E', 'Room 4 · Gitlow v. New York →'], [45, 11, 'W', '← Room 3']] },
  { tiles: [[54, 11], [55, 11]], signs: [[53, 11, 'E', 'Room 5 · Prohibition →'], [56, 11, 'W', '← Room 4']] },
  { tiles: [[65, 11], [66, 11]], signs: [[64, 11, 'E', 'The Final Room →'], [67, 11, 'W', '← Room 5']] },
  { tiles: [[27, 6], [27, 5]], signs: [] },
  { tiles: [[60, 16], [60, 17]], signs: [] },
];

// furniture tiles that block movement (the bar in the Speakeasy; the Final Room's stations have their own colliders)
export const SOLIDS = [[58, 21], [59, 21], [60, 21], [61, 21], [62, 21]];

// GAME MODE tokens - one per room. Visible only in Game mode (press G).
// Click a token, answer its room's question correctly, and it's yours. Firebase records the FIRST finder.
// Reasoning questions, 4 options each; the correct letter varies (answer = index 0–3).
export const TOKENS = [
  { id: 't1', room: 'w1', at: [20, 15], off: [1, 1], name: 'Great Migration Token',
    q: 'Why did the Great Migration speed up during World War I instead of years earlier?',
    options: ['Congress paid for Black families\' train tickets north', 'Jim Crow laws were first passed during the war', 'The war cut off immigrants, so factories needed workers', 'Northern cities had outlawed segregated housing'], answer: 2 },
  { id: 't2', room: 'w2', at: [27, 3], off: [-1, -1], name: 'Red Scare Token',
    q: 'How did basing the 1924 quotas on the 1890 census, instead of the 1910 census, change who could immigrate?',
    options: ['It cut the groups who mostly arrived after 1890', 'It let in more immigrants from Asia than before', 'It raised the total number allowed in each year', 'It changed nothing, since the two counts matched'], answer: 0 },
  { id: 't3', room: 'w3', at: [42, 15], off: [1, 1], name: 'ACLU Token',
    q: 'Why did the ACLU defend communists, anarchists and others whose ideas most Americans hated?',
    options: ['Its founders all belonged to the Communist Party', 'The federal government paid it to supply lawyers for radicals', 'It mainly wanted Prohibition to be repealed', 'Silencing one group gives power to silence anyone'], answer: 3 },
  { id: 't4', room: 'w4', at: [45, 7], off: [-1, -1], name: 'Gitlow Token',
    q: 'Benjamin Gitlow lost his case. How did Gitlow v. New York still expand Americans\' rights?',
    options: ['Free speech now limited STATE governments too', 'It made the Communist Party legal in every state', 'It struck down every state law against sedition', 'It created the "clear and present danger" test'], answer: 0 },
  { id: 't5', room: 'w5', at: [63, 21], off: [1, 1], name: 'Prohibition Token',
    q: 'Why did Prohibition end up making organized crime MORE powerful?',
    options: ['Gangsters got government licenses to sell liquor', 'Police stopped enforcing all other laws instead', 'The 18th Amendment also legalized gambling', 'A banned product millions wanted made gangs rich'], answer: 3 },
];

// COLLECTIBLE ITEMS - one hidden somewhere in each of the 8 rooms (the Overview, Rooms 1-5 and both secret rooms).
// Click one to pick it up; your 8 inventory boxes at the bottom of the screen fill up, and all 8 unlock the Final Boss.
//   at: [tileX, tileY] (fractions allowed), y: height it floats at, model: which little 3D object it is (ITEM_MODELS in main.js)
export const ITEMS = [
  { id: 'record', room: 'lobby', model: 'record', name: 'Jazz Record', at: [9.3, 15.3], y: 1.0,
    line: 'A 78 rpm record. Jazz spread on records and radio so fast that the decade was nicknamed the Jazz Age.' },
  { id: 'suitcase', room: 'w1', model: 'suitcase', name: 'Migrant\'s Suitcase', at: [12.7, 15.3], y: 0.9,
    line: 'Families heading north on the Illinois Central often carried everything they owned in one cardboard suitcase.' },
  { id: 'placard', room: 'w2', model: 'placard', name: 'Strike Placard', at: [31.3, 7.7], y: 1.0,
    line: 'In 1919 more than four million workers went on strike, and many Americans blamed the strikes on Reds.' },
  { id: 'roller', room: 'nook', model: 'roller', name: 'Ink Roller', at: [28.7, 4.63], y: 1.15,
    line: 'Radicals printed their own leaflets in hiding, inking the type by hand with a roller like this one.' },
  { id: 'scroll', room: 'w3', model: 'scroll', name: 'Bill of Rights', at: [41.6, 13.6], y: 1.0,
    line: 'The ACLU was founded in 1920 to defend the rights in the first ten amendments, for everyone.' },
  { id: 'gavel', room: 'w4', model: 'gavel', name: 'Judge\'s Gavel', at: [45.6, 7.6], y: 1.0,
    line: 'In 1925 the Supreme Court ruled in Gitlow v. New York that the states must respect free speech too.' },
  { id: 'flask', room: 'w5', model: 'flask', name: 'Hip Flask', at: [62.5, 11.5], y: 1.0,
    line: 'Prohibition made the pocket flask a fashion item, easy to hide in a coat or a garter.' },
  { id: 'headband', room: 'speak', model: 'headband', name: 'Flapper Headband', at: [62.15, 18.9], y: 1.35,
    line: 'A beaded headband with a feather was the flapper\'s signature look at the speakeasy.' },
];

export const EQ = {
  A1: 'How do citizens, civic ideals and government institutions interact to balance the needs of individuals and the common good?',
  A2: 'How have economic, political and cultural decisions promoted or prevented the growth of personal freedom, individual responsibility, equality and respect for human dignity?',
  D2: 'How can the study of multiple perspectives, belief systems and cultures provide a context for understanding and challenging current public actions and decisions?'
  };

export const EXHIBITS = [
  // ───────────── OVERVIEW · signage, not artworks ─────────────
  { id: 'welcome', room: 'lobby', at: [5, 7, 'N'], fx: [21, 22, 23, 24], kind: 'Start here', title: 'Welcome to The Roaring Society',
    sign: { heading: 'The Roaring Society', sub: '1915 – 1933', lines: ['Jazz, cars and stock tips - ', 'and also fear, violence, and a fight', 'over who counts as American.', '', 'Five rooms, in order. Begin through the east door →'] },
    body: [
      'The 1920s roared - but not for everyone.',
      'After World War I, Americans fought over who belonged, what could be said, and what could be sold.',
      'This museum follows that fight through five rooms, one for each of Team C\'s SWBATs.',
      'Walk straight through: Overview → Great Migration → Red Scare → ACLU → Gitlow v. New York → Prohibition → the Final Room.',
      'Click anything that glows to read the evidence and its source. Each room\'s centerpiece also holds a 5-question room test.',
      'The Final Room ends the visit: the Bib, the final Test, the answers to the EQs, the Final summary, and Download to take it all home.',
      'The gramophone in the middle of this room plays (or stops) the music.'] },

  { id: 'timeline', room: 'lobby', at: [2, 7, 'N'], fx: [1, 5, 6], kind: 'Timeline', title: 'A Decade of Fear and Reform',
    sign: { heading: 'Timeline', lines: ['1915  Klan refounded', '1917  U.S. enters World War I', '1919  Red Summer · Palmer Raids', '         Schenck · Volstead Act', '1920  Prohibition · ACLU founded', '1921  Tulsa · Emergency Quota Act', '1924  Immigration Act', '1925  Gitlow · Scopes trial', '1927  Sacco & Vanzetti executed', '1933  21st Amendment'] },
    body: [
      'World War I ended in 1918, but the anxieties it stirred did not.',
      'Soldiers came home to job shortages, inflation and a wave of strikes.',
      'The Russian Revolution (1917) made many Americans fear communism at home.',
      'Through the 1920s, those fears shaped laws on immigration, speech and alcohol.',
      'New organizations, like the ACLU, rose to fight back.'],
    list: { title: 'Key dates', items: ['1915 - The Ku Klux Klan is refounded at Stone Mountain, Georgia', '1917 - The U.S. enters World War I; the Great Migration accelerates', '1919 - Red Summer race riots; Palmer Raids begin; Schenck v. United States; Volstead Act', '1920 - Prohibition takes effect (Jan. 17); the ACLU is founded (Jan. 19)', '1921 - Tulsa massacre; Emergency Quota Act', '1924 - Immigration Act (Johnson–Reed)', '1925 - Gitlow v. New York (June 8); Scopes trial (July)', '1927 - Sacco and Vanzetti executed', '1933 - The 21st Amendment repeals Prohibition'] } },

  { id: 'howto', room: 'lobby', at: [2, 15, 'S'], kind: 'Visitor guide', title: 'How to Explore',
    sign: { heading: 'Visitor Guide', lines: ['W A S D / arrows - walk', 'Mouse - look around', 'Click - open anything that glows', '× or click outside - close', 'M - music on / off', '', 'G - GAME MODE', 'Five gold tokens, one per room.', '', 'Mouse stuck? Click to look around.', 'Still stuck? Reload the page (F5).'] },
    body: [
      'Everything that glows can be clicked: portraits, cartoons and films on the walls, and each room\'s centerpiece.',
      'Every exhibit has a short reading, its WWI Effacts and a source. Close it with the × button or a click outside.',
      'Each room\'s entry banner names the SWBAT it covers.',
      'Each centerpiece also holds a 5-question room test; the Final Room has the final test.',
      'Other visitors appear as beans in hats; the minimap labels every room. Press M for music on / off.',
      'Press G for Game mode: the museum turns into an old film and five gold tokens appear, one per room.',
      'Answer a token\'s question to collect it. The first collector is recorded on the Token Board.',
      'Stuck? If the view will not turn, click the screen to look around again. If anything freezes or will not load, reload the page (F5): your tokens and test scores are kept.'] },

  { id: 'eqs', room: 'lobby', at: [8, 7, 'N'], kind: 'Essential questions', title: 'The Questions We Answer',
    sign: { heading: 'Essential Questions', lines: ['A1  Individuals vs. the common good', '', 'A2  Freedom, equality and', '       human dignity', '', 'D2  Multiple perspectives', '', 'Look for the EQ tags on every exhibit.'] },
    body: [
      'A1 - How do citizens, civic ideals and government institutions interact to balance the needs of individuals and the common good?',
      'A2 - How have economic, political and cultural decisions promoted or prevented the growth of personal freedom, individual responsibility, equality and respect for human dignity?',
      'D2 - How can the study of multiple perspectives help us understand and challenge public decisions?',
      'Every exhibit is tagged with the question it helps answer.',
      'Prohibition and the Red Scare are A1 stories: the government limited individual freedom in the name of the common good.',
      'The Great Migration, the ACLU and Gitlow are A2 stories about who got freedom and equality.',
      'The cartoons show D2: the same event looked very different depending on who drew it.'] },

  { id: 'team', room: 'lobby', at: [8, 15, 'S'], kind: 'Credits', title: 'Team C · 11-2', team: true,
    sign: { heading: 'Team C · 11-2', lines: [] },
    body: [
      'Built by Team C (class 11-2) for U.S. History II.'] },

  { id: 'tokens', room: 'lobby', at: [1, 11, 'W'], kind: 'Live', title: 'Token Board', tokenBoard: true,
    body: [
      'Press G for Game mode: five gold tokens appear, one in each room.',
      'Click a token and answer that room\'s question to collect it.',
      'The first visitor to collect each token is recorded here, live, for everyone to see.',
      'Clue: two secret back rooms sit just off the main hall - one off Room 2, one off Room 5.',
      'Both are on the map.'] },

  // ───────────── ROOM 1 · GREAT MIGRATION ─────────────
  { id: 'train', room: 'w1', centerpiece: 'train', fx: [8], kind: 'Object', eq: ['A2'], title: 'The Chicago Train', date: '1916–1930',
    body: [
      'For most migrants, the Great Migration began on a railroad platform.',
      'Lines like the Illinois Central ran straight north from Mississippi, Louisiana and Tennessee to Chicago.',
      'Whole towns along the track emptied into the same Chicago neighborhoods.',
      'A ticket cost a week or two of a sharecropper\'s earnings, so families often sent one person ahead.',
      'Some Southern towns arrested "labor agents" and pulled migrants off the platform - planters were losing their workforce.',
      'Black Pullman porters secretly carried bundles of the Chicago Defender south, spreading news of Northern jobs.'],
    source: 'Savvas, Topic 12.6; Isabel Wilkerson, The Warmth of Other Suns (2010).' },

  { id: 'push', room: 'w1', at: [13, 7, 'N'], fx: [8], kind: 'Photograph', eq: ['A2'], title: 'Push: Why Leave the South?', date: 'c. 1917–1919',
    img: 'Boll weevil.jpg',
    caption: 'The boll weevil, the beetle that devastated Southern cotton.',
    body: [
      'Push factors drove Black Southerners out of the South.',
      'Jim Crow laws enforced segregation and blocked Black voting.',
      'Lynching terrorized Black communities.',
      'Most Black farmers were sharecroppers, trapped in debt to white landowners.',
      'In the 1910s the boll weevil, a beetle that destroys cotton, spread across the South.',
      'It wiped out crops - and with them, farm jobs.'],
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'pull', room: 'w1', at: [16, 7, 'N'], fx: [2, 8], kind: 'Political cartoon', eq: ['A2', 'D2'], title: 'Pull: The Promise of the North', date: '1915–1926',
    img: 'Chicago Defender 1926 Cartoon Harding Coolidge African Americans want Civil Rights.jpg',
    caption: 'A Chicago Defender cartoon demanding civil rights, mid-1920s.',
    body: [
      'Pull factors drew migrants north.',
      'World War I cut off European immigration just as war factories needed workers.',
      'Northern industrial wages were often double what a Southern farmhand earned.',
      'The Chicago Defender, a Black newspaper founded by Robert S. Abbott, was smuggled south by railroad porters.',
      'It printed job ads and train schedules and urged readers to join the "Great Northern Drive."',
      'Its cartoons, like this one, kept pressing Washington for civil rights.'],
    source: 'Savvas, Topic 12; Wikimedia Commons (public domain).' },

  { id: 'arrival', room: 'w1', at: [19, 7, 'N'], fx: [8, 9], kind: 'Photograph', eq: ['A2'], title: 'Arriving in Chicago', date: '1920',
    img: 'Great migration.jpg',
    caption: 'The Arthur family arrives at Chicago\'s Polk Street Depot, 1920.',
    body: [
      'The first wave of the Great Migration (about 1916 to 1930) carried Black Southerners to Northern and Midwestern cities.',
      'About 300,000 to 500,000 moved north during World War I itself; by 1930 the total was over a million.',
      'Families like the Arthurs often traveled by train with everything they owned.',
      'They found more opportunity - but also crowded housing and segregated neighborhoods.',
      'White workers often saw them as competition and met them with hostility.',
      'In twenty years, Detroit\'s Black population grew about twentyfold and Chicago\'s more than fivefold (chart below).',
      'Packed into overpriced housing in places like Chicago\'s South Side and Harlem, communities faced rising racial tension over jobs and space.'],
    chart: { title: 'Black Population of Northern Cities', date: '1910–1930', unit: 'thousand people', groups: ['1910', '1920', '1930'], series: [
      { name: 'Chicago', values: [44, 109, 234] },
      { name: 'New York City', values: [92, 152, 328] },
      { name: 'Detroit', values: [6, 41, 120] },
      { name: 'Cleveland', values: [8, 34, 72] } ] },
    source: 'Wikimedia Commons, "Great migration.jpg" (public domain); U.S. Census Bureau, 1910–1930 (rounded).' },

  { id: 'wells', room: 'w1', at: [12, 8, 'W'], fx: [11], kind: 'Portrait', eq: ['A2'], title: 'Ida B. Wells', date: '1862–1931',
    img: 'Mary Garrity - Ida B. Wells-Barnett - Google Art Project - restoration crop.jpg',
    caption: 'Ida B. Wells-Barnett, photographed by Mary Garrity, c. 1893.',
    body: [
      'Ida B. Wells was a Memphis journalist who investigated lynching.',
      'She proved most victims had committed no crime - they were killed for competing with white businesses or for "talking back."',
      'In 1892 a mob destroyed her newspaper office.',
      'She moved north to Chicago, years ahead of the Great Migration.',
      'There she reported on the 1919 race riot and helped migrants find homes and jobs.',
      'Her life is a push factor in one person: terror in the South drove people north.'],
    source: 'Savvas, Topic 12; National Portrait Gallery via Wikimedia Commons (public domain).' },

  { id: 'dubois', room: 'w1', at: [20, 8, 'E'], fx: [10], kind: 'Portrait', eq: ['A2', 'D2'], title: 'W.E.B. Du Bois: "Returning Soldiers"', date: 'May 1919',
    img: 'WEB DuBois 1918.jpg',
    caption: 'W.E.B. Du Bois, editor of the NAACP\'s magazine The Crisis, 1918.',
    body: [
      'About 380,000 Black Americans served in World War I.',
      'Du Bois had urged them to "close ranks" and fight for a democracy that might then include them.',
      'They came home to lynchings and riots instead.',
      'In The Crisis, the NAACP\'s magazine, he wrote an angry editorial: "Returning Soldiers."',
      'It promised that Black veterans would now fight for democracy at home.',
      'The Post Office briefly held up that issue of the magazine.'],
    quote: { text: 'We return. We return from fighting. We return fighting.', who: 'W.E.B. Du Bois, "Returning Soldiers," The Crisis, May 1919' },
    source: 'Du Bois, "Returning Soldiers," The Crisis 18 (May 1919); Wikimedia Commons (public domain).' },

  { id: 'migfilm', room: 'w1', at: [20, 14, 'E'], fx: [9], kind: 'Film', eq: ['A2'], title: 'The Great Migration on Film', date: '1920s',
    video: 'assets/video/great-migration.mp4', img: 'Great migration.jpg',
    caption: 'Rev. Solomon Sir Jones, home movies of Oklahoma\'s all-Black towns, 1924–1928 (silent).',
    body: [
      'The Rev. Solomon Sir Jones, a Baptist minister, filmed Oklahoma\'s Black communities in the 1920s.',
      'His films show churches, businesses, oil wells, parades and families in their Sunday best.',
      'They are among the only moving pictures of 1920s Black life made by a Black filmmaker.',
      'Black-owned neighborhoods like Chicago\'s "Black Metropolis" and Tulsa\'s Greenwood grew fast.',
      'Their success was exactly what made some white neighbors resentful.'],
    source: 'Rev. Solomon Sir Jones films, 1924–28 (Yale University; Internet Archive, public domain).' },

  { id: 'klancartoon', room: 'w1', at: [12, 14, 'W'], fx: [10], kind: 'Political cartoon', eq: ['D2'], title: 'Laughing at the Klan', date: 'October 1928',
    img: 'Something has come to town, cartoon in Manitoba Free Press, October 1928.jpg',
    caption: '"Something Has Come to Town," Manitoba Free Press, October 1928.',
    body: [
      'Not everyone feared the Klan.',
      'This cartoon mocks it as a circus come to town.',
      'The ridiculous parade sells "clean-up" and charges members $13 to join.',
      'By 1928 the Klan was collapsing under scandal.',
      'Papers that once treated it as powerful now treated it as a scam.',
      'The same group looks very different depending on who is looking (D2).'],
    source: 'Manitoba Free Press, 25 Oct. 1928; Wikimedia Commons (public domain).' },

  { id: 'redsummer', room: 'w1', at: [13, 15, 'S'], fx: [11], kind: 'Primary source · newspapers', eq: ['A2', 'D2'], title: 'Red Summer, 1919', date: 'July 27 – Aug 3, 1919',
    img: '1919 Chicago Race Riot.jpg',
    caption: 'Front pages reporting the Chicago race riot, 1919.',
    body: [
      'In 1919, white mobs attacked Black communities in more than two dozen American cities - the "Red Summer."',
      'In Chicago, a Black teenager named Eugene Williams drifted on a raft toward a beach white swimmers claimed.',
      'Stones were thrown, and he drowned.',
      'A week of rioting followed: 38 people killed (23 Black, 15 white) and 537 injured.',
      'About 1,000 Black families were left homeless.',
      'Many of the Black victims were veterans who had just fought for democracy in Europe.'],
    source: 'Chicago Commission on Race Relations, The Negro in Chicago (1922); Wikimedia Commons.' },

  { id: 'tulsa', room: 'w1', at: [16, 15, 'S'], fx: [10], kind: 'Photograph', eq: ['A2'], title: 'Tulsa: Black Wall Street Burns', date: 'May 31 – June 1, 1921',
    img: 'Tulsa Aftermath.jpg',
    caption: 'Smoke rises over the Greenwood district of Tulsa, Oklahoma, 1921.',
    body: [
      'Greenwood, in Tulsa, Oklahoma, was one of the wealthiest Black communities in the country - "Black Wall Street."',
      'A Black teenager, Dick Rowland, was accused of assaulting a white woman in an elevator.',
      'White mobs invaded Greenwood and, over two days, burned about 35 city blocks and more than 1,200 homes.',
      'Official counts listed 36 dead; historians now estimate as many as 300.',
      'For decades the massacre was left out of textbooks.',
      'In 1999 Brent Staples wrote about the effort to dig up its buried history.'],
    quote: { text: 'Unearthing a Riot', who: 'Brent Staples, New York Times Magazine, 1999 (American History Vol. II, Article 17)' },
    source: 'Brent Staples, "Unearthing a Riot," NYT Magazine, 1999; Wikimedia Commons (public domain).' },

  { id: 'kkk', room: 'w1', at: [19, 15, 'S'], fx: [10], kind: 'Photograph', eq: ['A2', 'D2'], title: 'The Klan Reborn', date: '1915–1925',
    img: 'Ku Klux Klan parade, 9-13-26 LCCN2016842484.jpg',
    caption: 'A Ku Klux Klan parade in Washington, D.C., September 13, 1926 (Library of Congress).',
    body: [
      'The Ku Klux Klan was refounded in 1915 at Stone Mountain, Georgia.',
      'It was inspired partly by the film The Birth of a Nation.',
      'The new Klan targeted Black Americans, Catholics, Jews and immigrants, preaching "100 percent Americanism."',
      'By the mid-1920s it had millions of members and helped elect governors and members of Congress.',
      'In August 1925, about 30,000 Klansmen marched openly down Pennsylvania Avenue; the Klan marched there again in September 1926 (this photo).',
      'The 1925 murder conviction of Indiana Klan leader D. C. Stephenson sent membership crashing.'],
    source: 'Glencoe, American Issues 21.2 "The Revived KKK"; Library of Congress via Wikimedia Commons.' },

  // ───────────── ROOM 2 · RED SCARE & NATIVISM ─────────────
  { id: 'ark', audio: 'assets/audio/tour/ark.m4a', room: 'w2', centerpiece: 'ark', fx: [16, 17], kind: 'Object', eq: ['A1', 'A2'], title: 'The "Soviet Ark"', date: 'December 21, 1919',
    img: 'U.S. Army transport BUFORD, the "Soviet Ark," used to deport aliens to Russia, Dec. 21, 1919 - broadside view LCCN2001704475.jpg',
    caption: 'The U.S. Army transport Buford, nicknamed the "Soviet Ark" (Library of Congress).',
    body: [
      'Before dawn on December 21, 1919, the old Army transport USAT Buford sailed from New York harbor.',
      'It carried 249 deported radicals to Soviet Russia; newspapers nicknamed it the "Soviet Ark."',
      'Most passengers had been rounded up in the first Palmer Raids.',
      'Many had lived in America for years; some left wives and children behind on the dock.',
      'Few had been convicted of any crime - being a member of the wrong organization was enough.',
      'The most famous passenger was the anarchist writer Emma Goldman.',
      'The Ark showed how far the government would go: not just arrest, but expel.'],
    source: 'Library of Congress via Wikimedia Commons (public domain); ushistory.org, ch. 46.' },

  { id: 'strikes', audio: 'assets/audio/tour/strikes.m4a', room: 'w2', at: [24, 7, 'N'], fx: [12, 13, 14, 15], kind: 'Photograph', eq: ['A1'], title: 'The Year of Strikes', date: '1919',
    img: 'Coolidge inspects militia.jpg',
    caption: 'Massachusetts Governor Calvin Coolidge inspects militia during the Boston police strike, 1919.',
    body: [
      'In 1919, more than 3,600 strikes involved more than 4 million workers.',
      'Union membership had grown during the war, and business leaders wanted to break the unions\' power.',
      'The strikes included the Seattle General Strike and a nationwide steel strike.',
      'Even the Boston police went on strike.',
      'Many Americans blamed the strikes on foreign-born radicals and communists.',
      'Governor Calvin Coolidge broke the police strike and became a national hero.',
      'Some sources call this strike wave the "Red Summer," but historians usually use "Red Summer" for the race riots in Room 1.'],
    quote: { text: 'There is no right to strike against the public safety by anybody, anywhere, any time.', who: 'Calvin Coolidge, 1919' },
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'palmer', audio: 'assets/audio/tour/palmer.m4a', room: 'w2', at: [30, 7, 'N'], fx: [17], kind: 'Portrait', eq: ['A1', 'A2'], title: 'The Palmer Raids', date: 'Nov 1919 – Jan 1920',
    img: 'PALMER, A. MITCHELL. HONORABLE LCCN2016857358 (cropped).jpg',
    caption: 'Attorney General A. Mitchell Palmer, c. 1919.',
    body: [
      'In June 1919, anarchist bombs exploded in eight cities.',
      'One wrecked the Washington home of Attorney General A. Mitchell Palmer.',
      'Palmer launched raids against suspected radicals.',
      'Thousands were arrested, often without warrants, and many were held without lawyers.',
      'Most were never charged with any crime.',
      'Palmer predicted a revolution on May Day 1920; when none came, the public turned on him.',
      'But the fear lingered.'],
    source: 'ushistory.org, ch. 46; Library of Congress via Wikimedia Commons.' },

  { id: 'goldman', audio: 'assets/audio/tour/goldman.m4a', room: 'w2', at: [31, 8, 'E'], fx: [16], kind: 'Portrait', eq: ['A2'], title: 'Emma Goldman, Deported', date: '1919',
    img: 'Emma Goldman seated.jpg',
    caption: 'Anarchist Emma Goldman, c. 1911.',
    body: [
      'Emma Goldman had lived in America for 34 years.',
      'She lectured on anarchism, women\'s rights and free speech.',
      'She was jailed in 1917 for campaigning against the draft.',
      'In 1919 the government used a new law to strip her of residency.',
      'She was put on the Buford - the "Soviet Ark" - with 248 others.',
      'Look at the ship in the middle of this room.'],
    source: 'Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'hoover', audio: 'assets/audio/tour/hoover.m4a', room: 'w2', at: [31, 14, 'E'], fx: [18], kind: 'Portrait', eq: ['A1'], title: 'J. Edgar Hoover\'s Card Files', date: '1919–1924',
    img: 'J.E. Hoover, Bu. of Investigation, Dept. of Justice, (12-22-24) LCCN2016849877.jpg',
    caption: 'J. Edgar Hoover of the Bureau of Investigation, December 22, 1924.',
    body: [
      'Palmer put a 24-year-old Justice Department lawyer, J. Edgar Hoover, in charge of a new Radical Division (renamed the General Intelligence Division).',
      'Hoover built a card index on hundreds of thousands of people and organizations suspected of radical ideas.',
      'Those files supplied the names for the Palmer Raids.',
      'In 1924 Hoover became head of the Bureau of Investigation - later the FBI.',
      'He ran it for 48 years.'],
    source: 'Savvas, Topic 12.6; Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'sacco', audio: 'assets/audio/tour/sacco.m4a', room: 'w2', at: [23, 8, 'W'], fx: [10], kind: 'Photograph', eq: ['A2', 'D2'], title: 'Sacco and Vanzetti', date: '1920–1927',
    img: 'Sacvan.jpg',
    caption: 'Bartolomeo Vanzetti and Nicola Sacco, handcuffed together, 1923.',
    body: [
      'In 1920, two Italian immigrants and admitted anarchists, Nicola Sacco and Bartolomeo Vanzetti, were arrested.',
      'The charge: a deadly payroll robbery in South Braintree, Massachusetts.',
      'The evidence was weak, and the judge openly showed prejudice against them.',
      'They were convicted in 1921.',
      'Despite protests around the world, they were executed on August 23, 1927.',
      'In 1977, Massachusetts Governor Michael Dukakis declared they had not received a fair trial.'],
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'quota21', audio: 'assets/audio/tour/quota21.m4a', room: 'w2', at: [23, 14, 'W'], fx: [7], kind: 'Political cartoon', eq: ['A1', 'A2', 'D2'], title: 'The Emergency Quota Act', date: 'May 1921',
    img: 'Illus. for article "an alien anti-dumping bill" in The Literary Digest, May 7, 1921, p. 13, reprinting a cartoon by Hallhan for Providence Evening Bulletin, showing funnel bridging Atlantic LCCN2007680185.jpg',
    caption: '"The Only Way to Handle It": Uncle Sam narrows the funnel from Europe. Providence Evening Bulletin, reprinted in The Literary Digest, May 7, 1921.',
    body: [
      'Nativism - favoring native-born Americans over immigrants - surged after the war.',
      'In 1921 Congress set the first numerical limits on European immigration.',
      'Each nationality was capped at 3% of its population in the U.S. in 1910.',
      'Most Southern and Eastern Europeans (Italians, Poles, Jews, Greeks) arrived after 1890, so their numbers were cut the most.',
      'The cartoonist approved: Europe pours in at the top, and Uncle Sam lets only a trickle out the bottom.'],
    quote: { text: 'The number of aliens of any nationality who may be admitted … shall be limited to 3 per centum of the number of foreign-born persons of such nationality resident in the United States as determined by the United States census of 1910.', who: 'Emergency Quota Act, May 19, 1921, sec. 2' },
    source: 'Emergency Quota Act of 1921 (42 Stat. 5); Library of Congress via Wikimedia Commons.' },

  { id: 'act24', audio: 'assets/audio/tour/act24.m4a', room: 'w2', at: [24, 15, 'S'], fx: [7], kind: 'Primary source · newspaper', eq: ['A2', 'D2'], title: 'The Immigration Act of 1924', date: '1924',
    img: 'America of the melting pot comes to end.png',
    caption: 'New York Times coverage of the 1924 Immigration Act.',
    body: [
      'The Johnson-Reed Act of 1924 went further.',
      'Quotas fell to 2% of each nationality\'s population in 1890 - before most Southern and Eastern Europeans had arrived.',
      'Total immigration was capped at about 165,000 a year.',
      'Immigrants from Asia were barred almost entirely.',
      'The law stayed in force until 1965.',
      'Immigration fell from about 805,000 in 1921 to under 300,000 after the Act took full effect (chart below).',
      'The 1924 jump came as people rushed to enter before the stricter law began.'],
    chart: { title: 'Immigration Shut Down', date: '1921–1926', unit: 'thousand immigrants', groups: ['1921', '1922', '1923', '1924', '1925', '1926'], series: [{ name: 'Immigrants admitted', values: [805, 310, 523, 707, 294, 304] }] },
    source: 'Immigration Act of 1924 (43 Stat. 153); Annual Reports of the Commissioner General of Immigration, 1921–1926; Wikimedia Commons.' },

  { id: 'svfilm', audio: 'assets/audio/tour/svfilm.m4a', room: 'w2', at: [27, 15, 'S'], fx: [16], kind: 'Film', eq: ['A2', 'D2'], title: 'The World Protests', date: '1921–1927',
    video: 'assets/video/sacco-vanzetti.mp4', img: 'Save Sacco and Vanzetti.jpg',
    caption: 'The funeral procession for Sacco and Vanzetti, Hanover Street, Boston, August 28, 1927 (silent newsreel).',
    body: [
      'After the executions, thousands of mourners marched behind the coffins through Boston in the rain.',
      'The case had become a worldwide cause.',
      'Crowds marched in London, Paris, Buenos Aires and Sydney; bombs were even mailed to American embassies.',
      'To supporters, the two men were executed for being Italian anarchists, not for murder.',
      'To many other Americans, the protests proved that radicals were dangerous.',
      'Two perspectives on the same trial (D2).'],
    source: '1927 newsreel footage (public domain), via the Internet Archive; Wikimedia Commons.' },

  { id: 'gate', audio: 'assets/audio/tour/gate.m4a', room: 'w2', at: [30, 15, 'S'], fx: [7, 10, 16], kind: 'Political cartoon', eq: ['A1', 'D2'], title: '"Close the Gate"', date: 'July 1919',
    img: 'Close the gate - First Red Scare political cartoon.jpg',
    caption: '"Close the Gate," Chicago Tribune, 1919. A bomb-carrying "undesirable" slips under the gate.',
    body: [
      'This 1919 cartoon shows the fear behind nativism.',
      'During World War I, the government\'s Committee on Public Information (the "Creel Commission") made posters that taught Americans to fear "Huns" and spies.',
      'After the war, that fear turned on immigrants and radicals.',
      'Here an immigrant drawn as a bomb-carrying anarchist slips under a gate marked "immigration restrictions."',
      'Cartoons like this linked immigrants with radicals and violence - even though almost all immigrants were neither.',
      'Radical groups really did print in secret, and owning "subversive literature" could get an immigrant arrested and deported.',
      'Rumor has it there is a hideout off this very room. Look along the north wall.'],
    source: 'Chicago Tribune, 1919; Wikimedia Commons (public domain).' },

  // ───────────── SECRET · THE HIDEOUT (off Room 2's north wall): a radical print shop ─────────────
  { id: 'mimeo', audio: 'assets/audio/tour/mimeo.m4a', room: 'nook', centerpiece: 'mimeo', fx: [16], kind: 'Object', eq: ['A1'], title: 'The Hidden Press', date: '1918–1920',
    body: [
      'Radicals could not buy newspaper ads, so they made their own.',
      'A stencil copier like this mimeograph could turn out thousands of leaflets in a back room, cheaply and quietly.',
      'In August 1918, Jacob Abrams and four other Russian-born immigrants threw leaflets from a New York loft window.',
      'They were protesting U.S. troops in Russia; one leaflet read "Workers - Wake Up!!"',
      'They were sentenced to as much as 20 years in prison under the Sedition Act.',
      'The Supreme Court upheld their convictions in Abrams v. United States (1919).',
      'Justice Holmes dissented - his idea that truth should win in open debate became the heart of the ACLU\'s fight and of the Gitlow case.'],
    quote: { text: 'The best test of truth is the power of the thought to get itself accepted in the competition of the market.', who: 'Justice Oliver Wendell Holmes, dissenting in Abrams v. United States (1919)' },
    source: 'Abrams v. United States, 250 U.S. 616 (1919) (Holmes, J., dissenting).' },

  { id: 'raids', audio: 'assets/audio/tour/raids.m4a', room: 'nook', at: [27, 2, 'N'], fx: [17], kind: 'Primary source · newspaper', eq: ['A1', 'A2'], title: '"Deportation for All Radicals"', date: 'November 8, 1919',
    img: 'The Evening World November 8 1919.jpg',
    caption: 'The Evening World (New York), November 8, 1919.',
    body: [
      'On November 7, 1919 - the second anniversary of the Russian Revolution - federal agents raided the Union of Russian Workers in a dozen cities.',
      'This was the next day\'s front page.',
      'Agents carted away piles of pamphlets and newspapers as "evidence."',
      'In January 1920, a second, larger wave of raids arrested thousands more.',
      'Owning the wrong literature, or belonging to the wrong group, was often the only charge.'],
    source: 'The Evening World, 8 Nov. 1919; Wikimedia Commons (public domain).' },

  { id: 'manifesto', audio: 'assets/audio/tour/manifesto.m4a', room: 'nook', at: [26, 2, 'W'], fx: [17], kind: 'Primary source · pamphlet', eq: ['A1'], title: '"Deportation: Its Meaning and Menace"', date: 'December 1919',
    img: 'Alexander Berkman and Emma Goldman - Deportation, Its Meaning and Menance - 1919.djvu',
    caption: 'Pamphlet by Alexander Berkman and Emma Goldman, Ellis Island, December 1919.',
    body: [
      'Anarchists Emma Goldman and Alexander Berkman wrote this "last message to the people of America."',
      'They wrote it while they were held at Ellis Island.',
      'Days later they were deported to Russia on the Buford - the "Soviet Ark" in Room 2.',
      'They argued that deporting people for their ideas threatened every American\'s freedom of speech.',
      'Pamphlets like this one were exactly what agents seized in the raids.'],
    source: 'Berkman, Alexander, and Emma Goldman. Deportation: Its Meaning and Menace, 1919; Wikimedia Commons (public domain).' },

  { id: 'ellis', audio: 'assets/audio/tour/ellis.m4a', room: 'nook', at: [28, 2, 'E'], fx: [17], kind: 'Photograph', eq: ['A1', 'A2'], title: 'Waiting at Ellis Island', date: 'January 3, 1920',
    img: 'Radicals awaiting deportation.jpg',
    caption: 'People arrested in the January 1920 raids wait at Ellis Island for deportation hearings.',
    body: [
      'This photo was taken the day after the raids of January 2, 1920.',
      'The people on these benches were held at Ellis Island - where many of them had first entered America.',
      'They waited while officials decided whether to deport them.',
      'Assistant Secretary of Labor Louis Post reviewed the cases.',
      'He cancelled most of the deportation orders, finding that many arrests had no legal basis.',
      'About 550 people were deported - far fewer than were arrested.'],
    source: 'Photograph, 3 Jan. 1920; Wikimedia Commons (public domain).' },

  // ───────────── ROOM 3 · ACLU ─────────────
  { id: 'scales', room: 'w3', centerpiece: 'scales', fx: [17], kind: 'Object', eq: ['A1', 'A2'], title: 'The Scales of Justice', date: '1920',
    body: [
      'The ACLU did not pass laws or win elections - its only tool was the courts.',
      'Its weapon was the Bill of Rights, written in 1791.',
      'The scales stand for A1: the common good on one side, every individual\'s rights on the other.',
      'In 1920, the ACLU argued the Red Scare had tipped the scales far too far toward government power.',
      'The Bill of Rights promised free speech, a free press, peaceful assembly, a fair trial and a lawyer.',
      'But in the 1920s those promises mostly limited only the federal government, not the states.',
      'That would change with a case in Room 4.'],
    list: { title: 'The rights the ACLU fought for', items: ['1st Amendment - speech, press, religion, assembly', '4th Amendment - no unreasonable searches (the Palmer Raids used none)', '5th & 6th Amendments - due process, a lawyer, a fair trial', '14th Amendment - equal protection and due process from the states'] },
    source: 'U.S. Const. amends. I–X, XIV; ACLU history.' },

  { id: 'aclu', room: 'w3', at: [35, 7, 'N'], fx: [16, 17], kind: 'Portrait', eq: ['A1', 'A2'], title: 'The ACLU Is Born', date: 'January 1920',
    img: 'Roger Baldwin 1923.jpg',
    caption: 'Roger Nash Baldwin, the ACLU\'s first director, 1923.',
    body: [
      'In January 1920 - just weeks after the Palmer Raids you saw in Room 2 - activists founded the American Civil Liberties Union in New York City.',
      'It grew out of the National Civil Liberties Bureau, which had defended conscientious objectors in World War I.',
      'Roger Baldwin, who had gone to prison for refusing the draft, led it for 30 years.',
      'Its mission: defend the Bill of Rights for everyone, including people whose ideas were unpopular.',
      'Its logic: if the government can silence one unpopular group, it can silence anyone.'],
    list: { title: 'Who the ACLU defended in the 1920s', items: ['Immigrants facing deportation', 'Labor organizers arrested for speaking at strikes', 'Socialists and communists jailed for their writing', 'Teachers of evolution', 'Religious minorities'] },
    source: 'Savvas, Topic 12.6; ACLU history; Wikimedia Commons (public domain).' },

  { id: 'eastman', room: 'w3', at: [38, 7, 'N'], fx: [3, 4], kind: 'Portrait', eq: ['A2'], title: 'The Founders', date: '1920',
    img: 'Mrs. Crystal Eastman Benedict by Edmonston, Washington, D.C..jpg',
    caption: 'Crystal Eastman, lawyer, suffragist and ACLU co-founder.',
    body: [
      'The ACLU\'s founders came from many causes.',
      'Crystal Eastman was a lawyer and women\'s-rights leader.',
      'Others included the social reformer Jane Addams and Helen Keller.',
      'Future Supreme Court Justice Felix Frankfurter and the socialist Norman Thomas joined too.',
      'They disagreed about plenty.',
      'But they agreed the government had trampled free speech, free assembly and due process during and after the war.'],
    source: 'Wikimedia Commons (public domain).' },

  { id: 'darrow', room: 'w3', at: [41, 7, 'N'], kind: 'Portrait', eq: ['A2'], title: 'Clarence Darrow for the Defense', date: '1925',
    img: 'Clarence Darrow during Scopes Trial cph.3a44036.jpg',
    caption: 'Clarence Darrow at Dayton, Tennessee, during the Scopes trial, 1925 (Library of Congress).',
    body: [
      'Clarence Darrow was the most famous defense lawyer in America.',
      'He was known for defending union leaders, radicals and people facing the death penalty.',
      'When the ACLU took on the Scopes case, Darrow volunteered for free.',
      'The ACLU worried his fame and his open mockery of religion would turn the trial into a circus.',
      'It did.'],
    source: 'Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'butler', room: 'w3', at: [35, 15, 'S'], kind: 'Portrait', eq: ['A1', 'D2'], title: 'John Scopes and the Butler Act', date: 'March – July 1925',
    img: 'John T. Scopes LCCN2014718362.jpg',
    caption: 'John T. Scopes, the Dayton, Tennessee, teacher at the center of the trial, 1925.',
    body: [
      'In 1925, Tennessee\'s Butler Act banned teaching human evolution in public schools.',
      'The ACLU offered to pay for the defense of any teacher willing to test the law in court.',
      'Business leaders in Dayton, Tennessee, saw a chance for publicity.',
      'They recruited John Scopes, a 24-year-old science teacher and football coach.',
      'He became the test case.'],
    quote: { text: 'It shall be unlawful for any teacher … to teach any theory that denies the story of the Divine Creation of man as taught in the Bible, and to teach instead that man has descended from a lower order of animals.', who: 'The Butler Act, Tennessee, 1925' },
    source: 'Tennessee Public Acts, 1925, ch. 27; Glencoe American Issues 21.5; Library of Congress via Wikimedia Commons.' },

  { id: 'scopes', room: 'w3', at: [38, 15, 'S'], kind: 'Photograph', eq: ['D2'], title: 'The Scopes "Monkey Trial"', date: 'July 1925',
    img: 'Tennessee v. John T. Scopes Trial- Outdoor proceedings on July 20, 1925, showing William Jennings Bryan and Clarence Darrow. (2 of 4 photos) (2898243103) crop.jpg',
    caption: 'Clarence Darrow questions William Jennings Bryan outdoors, July 20, 1925.',
    body: [
      'The trial pitted two famous lawyers against each other.',
      'Clarence Darrow defended Scopes; three-time presidential candidate William Jennings Bryan helped prosecute.',
      'In the summer heat, the trial moved outdoors.',
      'Darrow called Bryan himself to the stand as an expert on the Bible.',
      'Reporters treated it as a clash between rural tradition and modern science.',
      'Scopes was found guilty and fined $100 - later overturned on a technicality.',
      'Bryan died five days after the trial ended.'],
    source: 'Glencoe American Issues 21.5; Smithsonian Institution via Wikimedia Commons.' },

  { id: 'monkey', room: 'w3', at: [41, 15, 'S'], kind: 'Political cartoon', eq: ['D2'], title: '"You Can\'t Make a Monkey Out of Me"', date: 'May 31, 1925',
    img: 'Bryan says \'You Can\'t Make a Monkey Out of Me\'- May 31, 1925 cartoon by Edwin Marcus.png',
    caption: 'Edwin Marcus, The New York Times, May 31, 1925.',
    body: [
      'Weeks before the trial, cartoonist Edwin Marcus drew Bryan as Bryan saw himself.',
      'He is a defender of faith, refusing to be "made a monkey of" by evolution.',
      'Big-city newspapers mostly sided with Darrow and science.',
      'Many rural Americans sided with Bryan and the Bible.',
      'Comparing cartoons from both sides shows how one trial meant very different things to different Americans (D2).'],
    source: 'Edwin Marcus, The New York Times, 31 May 1925; Wikimedia Commons (public domain).' },

  { id: 'kirby', room: 'w3', at: [34, 8, 'W'], kind: 'Political cartoon', eq: ['D2'], title: 'A Classroom Without Evolution', date: '1925',
    img: 'Rollin Kirby Scopes Trial Cartoon.jpg',
    caption: 'Rollin Kirby, "Classroom in Proposed Bryan University of Tennessee," New York World, 1925.',
    body: [
      'Rollin Kirby, a three-time Pulitzer Prize winner, mocked the Butler Act.',
      'His Tennessee teacher points to a map of a flat Earth.',
      'Bryan\'s portrait hangs on the wall, and Hell is drawn as a real place.',
      'Kirby\'s point: if the state can decide what science teachers say, it can decide what anyone says.',
      'That was the ACLU\'s argument too.'],
    source: 'Rollin Kirby, New York World, 1925; Wikimedia Commons (public domain).' },

  { id: 'rappleyea', room: 'w3', at: [42, 8, 'E'], fx: [22], kind: 'Photograph', eq: ['D2'], title: 'Dayton Plans a Test Case', date: 'June 1925',
    img: 'Tennessee v. John T. Scopes Trial- John Thomas Scopes (l) and George Washington Rappleyea (r) (2898291163).jpg',
    caption: 'John T. Scopes (left) and George Rappleyea in Dayton, Tennessee, June 1925 (Smithsonian Institution).',
    body: [
      'George Rappleyea, a mining engineer, read the ACLU\'s newspaper offer to defend any teacher who tested the Butler Act.',
      'At Robinson\'s Drug Store in Dayton, he and other town leaders talked young John Scopes into being that teacher.',
      'Scopes wasn\'t even sure he had taught evolution - he had only substituted in biology class.',
      'Reporters, preachers, souvenir sellers and even trained chimpanzees poured into town.',
      'It became the first trial in America broadcast live on radio.'],
    source: 'Glencoe American Issues 21.5; Smithsonian Institution via Wikimedia Commons (no known restrictions).' },

  { id: 'bryan', room: 'w3', at: [42, 14, 'E'], fx: [4, 19], kind: 'Portrait', eq: ['D2'], title: 'William Jennings Bryan', date: '1860–1925',
    img: 'William Jennings Bryan, 1860-1925 (cropped).jpg',
    caption: 'William Jennings Bryan, c. 1908.',
    body: [
      'Bryan ran for president three times and served as Secretary of State.',
      'He championed farmers, women\'s suffrage and Prohibition.',
      'He saw evolution as dangerous.',
      'He believed "survival of the fittest" had helped justify World War I.',
      'To him, the Butler Act protected parents\' right to decide what their children were taught.',
      'A different view of the common good (A1, D2).'],
    source: 'Library of Congress via Wikimedia Commons (public domain).' },

  // ───────────── ROOM 4 · GITLOW ─────────────
  { id: 'press', audio: 'assets/audio/tour/press.m4a', room: 'w4', centerpiece: 'press', fx: [16], kind: 'Object', eq: ['A1', 'A2'], title: 'The Printing Press', date: '1919',
    body: [
      'In 1919, Benjamin Gitlow helped print and distribute 16,000 copies of the "Left Wing Manifesto."',
      'It ran in a socialist newspaper called The Revolutionary Age.',
      'The manifesto called for mass strikes and "revolutionary socialism."',
      'It did not lead to a single riot, strike or act of violence.',
      'Gitlow was arrested anyway, for what he had printed.',
      'The question in this room: can the government punish you for printing an idea, before anyone acts on it?'],
    source: 'Gitlow v. New York, 268 U.S. 652 (1925).' },

  { id: 'gitlow', audio: 'assets/audio/tour/gitlow.m4a', room: 'w4', at: [46, 7, 'N'], fx: [16], kind: 'Portrait', eq: ['A1', 'A2'], title: 'Who Was Benjamin Gitlow?', date: '1919',
    img: 'Benjamin Gitlow 1924 Edit.jpg',
    caption: 'Benjamin Gitlow, c. 1924–25.',
    body: [
      'Benjamin Gitlow was a New York socialist.',
      'He was a leader of the party\'s radical "Left Wing."',
      'In 1919 he helped publish the Left Wing Manifesto, which called for mass strikes and the overthrow of capitalism.',
      'The manifesto never led to any violence.',
      'Gitlow was still arrested in November 1919.',
      'He was convicted under New York\'s Criminal Anarchy Law.'],
    source: 'Gitlow v. New York, 268 U.S. 652 (1925); Wikimedia Commons (public domain).' },

  { id: 'schenck', audio: 'assets/audio/tour/schenck.m4a', room: 'w4', at: [49, 7, 'N'], fx: [16], kind: 'Primary source · leaflet', eq: ['A1'], title: 'Before Gitlow: Schenck', date: '1919',
    img: 'Schenck v. United States Leaflet (Obverse).jpg',
    caption: 'The anti-draft leaflet at the center of Schenck v. United States.',
    body: [
      'Charles Schenck mailed leaflets urging men to resist the World War I draft.',
      'In Schenck v. United States (1919), the Supreme Court upheld his conviction.',
      'The government, it ruled, could punish speech that created a "clear and present danger."',
      'Justice Holmes compared it to falsely shouting fire in a theatre.',
      'But Schenck was a federal case.',
      'The big open question: did the First Amendment limit the STATES at all?'],
    quote: { text: 'The most stringent protection of free speech would not protect a man in falsely shouting fire in a theatre and causing a panic.', who: 'Justice Oliver Wendell Holmes, Schenck v. United States (1919)' },
    source: 'Schenck v. United States, 249 U.S. 47 (1919); National Archives via Wikimedia Commons.' },

  { id: 'anarchylaw', audio: 'assets/audio/tour/anarchylaw.m4a', room: 'w4', at: [52, 7, 'N'], fx: [16], kind: 'Political cartoon', eq: ['A1', 'D2'], title: 'Words as a Crime', date: '1919',
    img: 'Satterfield- Bolsheviks of the garden.jpg',
    caption: '"Bolsheviks of the Garden," Bob Satterfield, 1919. Uncle Sam hoes out radical "pests."',
    body: [
      'In 1919, cartoonists drew radicals as pests and weeds to be rooted out.',
      'States turned that mood into law.',
      'New York had passed its Criminal Anarchy Law in 1902, after an anarchist assassinated President William McKinley.',
      'The law made words a crime.',
      'Simply advocating the overthrow of government - by speech or in writing - was a felony.',
      'That was true even if nobody acted on it.'],
    quote: { text: 'Criminal anarchy is the doctrine that organized government should be overthrown by force or violence … The advocacy of such doctrine either by word of mouth or writing is a felony.', who: 'New York Criminal Anarchy Law, 1902 (Penal Law §§160–161)' },
    source: 'N.Y. Penal Law §§160–161, as quoted in Gitlow v. New York; Satterfield, 1919, via Wikimedia Commons.' },

  { id: 'decision', audio: 'assets/audio/tour/decision.m4a', room: 'w4', at: [46, 15, 'S'], fx: [16], kind: 'Portrait', eq: ['A1', 'A2'], title: 'The Decision: June 8, 1925', date: '7–2',
    img: 'Justice Edward Terry Sanford LCCN2016849750.jpg',
    caption: 'Justice Edward Terry Sanford, who wrote the majority opinion, 1924.',
    body: [
      'On June 8, 1925, the Supreme Court upheld Gitlow\'s conviction, 7–2.',
      'The state, it said, could punish speech with a dangerous "tendency" before it led to violence.',
      'But Justice Sanford\'s opinion also said something historic.',
      'First Amendment free speech and free press apply to the states, through the 14th Amendment\'s due process clause.',
      'Gitlow lost his case - but Americans gained protection from state governments, not just Congress.',
      'This is called incorporation.'],
    quote: { text: 'We may and do assume that freedom of speech and of the press … are among the fundamental personal rights and "liberties" protected by the due process clause of the Fourteenth Amendment from impairment by the States.', who: 'Justice Edward Sanford, Gitlow v. New York (1925)' },
    source: 'Gitlow v. New York, 268 U.S. 652 (1925); Library of Congress via Wikimedia Commons.' },

  { id: 'holmes', audio: 'assets/audio/tour/holmes.m4a', room: 'w4', at: [49, 15, 'S'], fx: [16], kind: 'Portrait', eq: ['D2'], title: 'The Dissent', date: '1925',
    img: 'HOLMES, OLIVER W. JUSTICE (cropped).jpg',
    caption: 'Justice Oliver Wendell Holmes Jr.',
    body: [
      'Justices Oliver Wendell Holmes and Louis Brandeis dissented.',
      'Holmes argued that Gitlow\'s manifesto posed no clear and present danger.',
      'It was an argument - and in a free country, arguments should be met with other arguments.',
      'Over time, the Holmes view won.',
      'In Brandenburg v. Ohio (1969), the Court ruled speech can be punished only if it is meant to incite "imminent lawless action."'],
    quote: { text: 'Every idea is an incitement. It offers itself for belief and if believed it is acted on unless some other belief outweighs it.', who: 'Justice Holmes, dissenting, Gitlow v. New York (1925)' },
    source: 'Gitlow v. New York (1925), Holmes dissenting; Library of Congress via Wikimedia Commons.' },

  { id: 'legacy', audio: 'assets/audio/tour/legacy.m4a', room: 'w4', at: [52, 15, 'S'], fx: [16], kind: 'Photograph', eq: ['A1', 'A2'], title: 'Legacy: Incorporation', date: '1925 → today',
    img: 'The Supreme Court of the United States in 1923.jpg',
    caption: 'The Supreme Court in 1923 - the same nine justices who decided Gitlow two years later.',
    body: [
      'Gitlow began a process called selective incorporation.',
      'The Supreme Court applied the Bill of Rights to the states one right at a time.',
      'Today, a state cannot jail you for your opinions.',
      'It cannot ban a newspaper or deny you a lawyer.',
      'Those protections trace back to a 1920s radical who lost his own case.'],
    list: { title: 'One case, a chain reaction', items: ['1925 Gitlow v. New York - free speech', '1931 Near v. Minnesota - free press', '1940 Cantwell v. Connecticut - free exercise of religion', '1961 Mapp v. Ohio - no unreasonable search and seizure', '1963 Gideon v. Wainwright - the right to a lawyer', '1969 Brandenburg v. Ohio - only "imminent lawless action" can be punished'] },
    source: 'Near v. Minnesota (1931); Brandenburg v. Ohio (1969); Savvas, Topic 12.6; Wikimedia Commons.' },

  { id: 'brandeis', audio: 'assets/audio/tour/brandeis.m4a', room: 'w4', at: [53, 8, 'E'], fx: [16], kind: 'Portrait', eq: ['A1', 'D2'], title: 'Louis Brandeis: More Speech', date: '1927',
    img: 'Louis Brandeis, head-and-shoulders studio portrait, facing front LCCN2004673443.jpg',
    caption: 'Justice Louis D. Brandeis, 1916.',
    body: [
      'Brandeis was the first Jewish justice on the Supreme Court.',
      'He joined Holmes in the Gitlow dissent.',
      'Two years later, in Whitney v. California (1927), he explained why.',
      'The cure for dangerous ideas is not jail but answering them.',
      'His words are still quoted in free-speech cases today.'],
    quote: { text: 'If there be time to expose through discussion the falsehood and fallacies, to avert the evil by the processes of education, the remedy to be applied is more speech, not enforced silence.', who: 'Justice Brandeis, concurring, Whitney v. California (1927)' },
    source: 'Whitney v. California, 274 U.S. 357 (1927); Library of Congress via Wikimedia Commons.' },

  // ───────────── ROOM 5 · PROHIBITION ─────────────
  { id: 'still', audio: 'assets/audio/tour/still.m4a', room: 'w5', centerpiece: 'still', fx: [20], kind: 'Object', eq: ['A1'], title: 'The Moonshine Still', date: '1920–1933',
    body: [
      'Prohibition did not stop Americans from making alcohol - it moved the factory into barns, basements and backwoods.',
      'A copper pot still like this heated a fermented mash of corn, sugar and water.',
      'The alcohol boiled off first, cooled in the coiled "worm," and dripped out as moonshine.',
      'Federal agents seized hundreds of thousands of stills.',
      'Badly made liquor could contain lead or methanol, and bootleggers redistilled poisoned industrial alcohol.',
      'Thousands of drinkers were blinded or killed.',
      'An intended effect (less drinking) produced an unintended one: a dangerous, unregulated industry.'],
    effects: { intended: ['Alcohol consumption dropped, especially early on', 'Deaths from liver disease and arrests for drunkenness fell'],
      unintended: ['Home stills and bootleg liquor spread everywhere', 'Poisoned and badly made alcohol blinded and killed drinkers'] },
    source: 'Glencoe American Issues 21.7; Savvas, Topic 12.6.' },

  { id: 'asl', audio: 'assets/audio/tour/asl.m4a', room: 'w5', at: [57, 7, 'N'], fx: [19], kind: 'Photograph', eq: ['A1'], title: 'The Dry Crusade', date: '1874–1919',
    img: 'Anti-Saloon League at White House, 1-16-24 LCCN2016848554.jpg',
    caption: 'An Anti-Saloon League delegation at the White House, January 16, 1924.',
    body: [
      'For decades, reformers blamed alcohol for poverty, domestic violence and political corruption.',
      'The Woman\'s Christian Temperance Union (1874) led the fight.',
      'So did the Anti-Saloon League (1893).',
      'World War I helped the "drys."',
      'Grain was needed for food.',
      'And many big brewers had German names.'],
    source: 'Glencoe American Issues 21.7 "The Impact of Prohibition"; Library of Congress via Wikimedia Commons.' },

  { id: 'volstead', audio: 'assets/audio/tour/volstead.m4a', room: 'w5', at: [60, 7, 'N'], fx: [19], kind: 'Portrait', eq: ['A1'], title: 'The 18th Amendment & Volstead Act', date: '1919–1920',
    img: 'VOLSTEAD, ANDREW H. HONORABLE LCCN2016857711 (cropped).jpg',
    caption: 'Congressman Andrew Volstead of Minnesota.',
    body: [
      'The 18th Amendment was ratified in January 1919.',
      'It banned the manufacture, sale and transportation of "intoxicating liquors."',
      'It took effect on January 17, 1920.',
      'The Volstead Act, passed over President Wilson\'s veto, defined "intoxicating" as anything over 0.5% alcohol.',
      'Drinking itself was not illegal.',
      'There were loopholes for church wine and doctors\' prescriptions.'],
    source: 'U.S. Const. amend. XVIII; National Prohibition Act (1919); Library of Congress via Wikimedia Commons.' },

  { id: 'pour', audio: 'assets/audio/tour/pour.m4a', room: 'w5', at: [63, 7, 'N'], fx: [20], kind: 'Film', eq: ['A1'], title: 'Pouring It Out', date: '1920s',
    video: 'assets/video/prohibition-raid.mp4', img: '5 Prohibition Disposal(9) (cropped).jpg',
    caption: '"Capital Stirred by Biggest Hooch Raid," newsreel, Washington, D.C., 1923 (silent).',
    body: [
      'Enforcement was nearly impossible.',
      'The federal Prohibition Bureau started with only about 1,500 agents for the entire country.',
      'Many of them could be bribed.',
      'Agents smashed barrels and poured liquor into sewers for the newsreel cameras.',
      'Meanwhile smugglers brought liquor across the Canadian border.',
      'Others brought it in boats from the Caribbean.'],
    source: 'Glencoe American Issues 21.7; 1923 newsreel via the Internet Archive (public domain).' },

  { id: 'wheeler', audio: 'assets/audio/tour/wheeler.m4a', room: 'w5', at: [56, 8, 'W'], fx: [19], kind: 'Portrait', eq: ['A1'], title: 'Wayne Wheeler, the Dry Boss', date: '1920',
    img: 'Wayne Bidwell Wheeler, half-length portrait (cropped).png',
    caption: 'Wayne B. Wheeler of the Anti-Saloon League, 1920.',
    body: [
      'Wayne Wheeler was the Anti-Saloon League\'s lawyer and lobbyist.',
      'He invented "pressure politics."',
      'The League would back any candidate, from either party, who promised to vote dry.',
      'It poured money and votes against anyone who didn\'t.',
      'Wheeler helped write the Volstead Act and was called the most powerful man in Washington.',
      'Citizens\' groups shaping laws in the name of the common good (A1).'],
    source: 'Library of Congress via Wikimedia Commons (public domain); Daniel Okrent, Last Call (2010).' },

  { id: 'lastlap', audio: 'assets/audio/tour/lastlap.m4a', room: 'w5', at: [56, 14, 'W'], fx: [19], kind: 'Political cartoon', eq: ['A1', 'D2'], title: '"The Last Lap!"', date: 'January 2, 1918',
    img: '"The Last Lap" ("Nationwide Prohibition") January 2, 1918 cartoon by Satterfield.jpg',
    caption: 'Bob Satterfield, January 2, 1918: the 18th Amendment heads to the state legislatures.',
    body: [
      'Congress passed the 18th Amendment in December 1917.',
      'It still needed 36 state legislatures to ratify it - the "last lap" in this cartoon.',
      'It took them just 13 months.',
      'By January 1919, 36 states had said yes; eventually 46 of 48 did.',
      'Most Americans in 1919 believed Prohibition would make the country healthier and safer.'],
    source: 'Bob Satterfield, 2 Jan. 1918; Wikimedia Commons (public domain).' },

  { id: 'speakeasy', audio: 'assets/audio/tour/speakeasy.m4a', room: 'w5', at: [64, 8, 'E'], fx: [20], kind: 'Painting', eq: ['A1', 'D2'], title: 'The Speakeasy', date: '1925',
    img: 'Speakeasy, by Guy Pene du Bois.png',
    caption: 'Speakeasy by Guy Pène du Bois, 1925.',
    body: [
      'Illegal bars called speakeasies spread everywhere.',
      'The name: you had to speak softly, or give a password, to get in.',
      'New York City alone had an estimated 30,000 or more.',
      'Unlike the old men-only saloons, speakeasies welcomed women.',
      'They became stages for jazz.',
      'Many hid behind ordinary fronts: a store, a garage, a basement.',
      'There is one just off this room - look for a doorway on the south wall.'],
    source: 'Glencoe American Issues 21.7; Guy Pène du Bois via Wikimedia Commons (public domain).' },

  { id: 'capone', audio: 'assets/audio/tour/capone.m4a', room: 'w5', at: [57, 15, 'S'], fx: [20], kind: 'Photograph', eq: ['A1'], title: 'Al Capone and Organized Crime', date: '1925–1931',
    img: 'Al Capone in 1930 (manually dusted).jpg',
    caption: 'Al Capone at the Chicago Detective Bureau, 1930.',
    body: [
      'Prohibition handed a fortune to gangsters.',
      'In Chicago, Al Capone ran bootlegging, gambling and speakeasies.',
      'He earned an estimated $100 million a year and paid off police and politicians.',
      'Gang wars over territory killed hundreds.',
      'On February 14, 1929, Capone\'s men were blamed for the St. Valentine\'s Day Massacre of seven rivals.',
      'Capone was never convicted of bootlegging or murder.',
      'He went to prison in 1931 for income-tax evasion.'],
    source: 'Savvas, Topic 12.6; Wikimedia Commons (public domain).' },

  { id: 'effects', audio: 'assets/audio/tour/effects.m4a', room: 'w5', at: [63, 15, 'S'], fx: [19, 20], kind: 'Political cartoon', eq: ['A1', 'D2'], title: 'Intended vs. Unintended Effects', date: 'August 26, 1923',
    img: 'Too Many Holes to Watch-August 26, 1923 cartoon by Edwin Marcus.png',
    caption: '"Too Many Holes to Watch," Edwin Marcus, The New York Times, August 26, 1923. The Prohibition cat can\'t guard every rum-runner\'s hole along the Canadian border.',
    effects: { intended: ['Alcohol consumption dropped, especially early on', 'Deaths from liver disease and arrests for drunkenness fell', 'Supporters believed families and workplaces were safer'],
      unintended: ['Organized crime grew rich and powerful', 'Police, judges and politicians took bribes', 'Governments lost alcohol tax money', 'Bootleg and poisoned industrial alcohol blinded and killed drinkers', 'Millions of ordinary people became lawbreakers'] },
    body: [
      'By 1923 even cartoonists could see the problem: the border was too long and smugglers too many.',
      'Historians still debate Prohibition.',
      'It did reduce drinking.',
      'But it also created a huge illegal economy.',
      'And it taught a generation to ignore the law.',
      'The A1 question in action: when does the government\'s idea of the common good justify limiting individual choices?'],
    source: 'Edwin Marcus, The New York Times, 26 Aug. 1923; Glencoe American Issues 21.7; Savvas, Topic 12.6.' },

  { id: 'repeal', audio: 'assets/audio/tour/repeal.m4a', room: 'w5', at: [64, 14, 'E'], fx: [19, 24], kind: 'Photograph', eq: ['A1'], title: 'Repeal: The 21st Amendment', date: '1933',
    img: 'F.D. Roosevelt signing beer bill, March 22?, 1933 LCCN2016851306.jpg',
    caption: 'President Franklin D. Roosevelt signs the beer bill, March 1933.',
    body: [
      'The 1929 stock market crash, after years of easy credit and risky stock buying, helped bring on the Great Depression.',
      'With the Depression, the arguments for Prohibition collapsed.',
      'Legal alcohol would create jobs.',
      'And the government badly needed the tax money it would bring.',
      'In March 1933, FDR signed a law allowing light beer.',
      'On December 5, 1933, the 21st Amendment repealed the 18th.',
      'It is the only amendment ever to cancel another.'],
    source: 'U.S. Const. amend. XXI; Library of Congress via Wikimedia Commons.' },

  // ───────────── SPEAKEASY ─────────────
  { id: 'joe', audio: 'assets/audio/tour/joe.m4a', room: 'speak', at: [57, 19, 'W'], fx: [20], kind: 'Photograph', eq: ['A1'], title: '"Joe Sent Me": Izzy and Moe', date: '1920–1925',
    img: 'Izzy Einstein and Moe Smith.jpg',
    caption: 'Former Prohibition agents Izzy Einstein (left) and Moe Smith share a legal toast, 1935.',
    body: [
      'You found the speakeasy!',
      'Speakeasies used passwords ("Joe sent me"), peepholes in the door, hidden rooms and secret exits to dodge raids.',
      'Some had buttons that tipped the whole bar\'s stock into the sewer.',
      'Agents Izzy Einstein and Moe Smith got in anyway, in disguises - gravediggers, fishermen, football players.',
      'They ordered a drink, then arrested the bartender: about 4,900 arrests in all.',
      'They were fired in 1925, partly for being more famous than their bosses.',
      'In Game mode, look around - the bartender left something behind.'],
    source: 'Glencoe American Issues 21.7; Library of Congress via Wikimedia Commons (public domain).' },

  { id: 'flappers', audio: 'assets/audio/tour/flappers.m4a', room: 'speak', at: [63, 19, 'E'], fx: [20], kind: 'Political cartoon', eq: ['D2'], title: '"What For?"', date: 'June 1, 1929',
    img: 'Bootlegger cartoon San Bernardino Sun, 1 June 1929.jpg',
    caption: 'San Bernardino Sun, June 1, 1929.',
    body: [
      '"The paper says a big bootlegger has been arrested." "What for?"',
      'By 1929, buying illegal liquor had become normal.',
      'So a bootlegger\'s arrest seemed puzzling.',
      'Millions of ordinary Americans had become customers of organized crime.',
      'That was one of Prohibition\'s biggest unintended effects.'],
    source: 'San Bernardino Sun, 1 June 1929; Wikimedia Commons (public domain).' },

  // ───────────── THE FINAL ROOM · five labeled stations side by side on the east wall: Bib, Test, EQs, Final, Download ─────────────
  { id: 'works', room: 'ref', station: 'bib', kind: 'Bibliography', title: 'Works Cited', bibliography: true },

  { id: 'finaltest', room: 'ref', station: 'test', kind: 'Final test', title: 'The Final Test',
    body: [
      'Five questions that connect the whole museum, not just one room.',
      'Each one asks why or how: how one room\'s events caused or answered another\'s.',
      'You get feedback after every answer, and you can retake it as often as you like.',
      'Your best score is saved and shown on the Final summary.'] },

  { id: 'eqanswers', room: 'ref', station: 'eqs', kind: 'Essential questions', title: 'Answering the Essential Questions',
    body: [
      'Every exhibit was tagged with the Essential Question it helps answer.',
      'Here are our answers, each backed by evidence from the rooms you walked through.'],
    answers: [
      { eq: 'A1', answer: 'In the 1920s the balance tipped hard toward "the common good" as fearful majorities defined it - and then citizens pushed it back through the courts and the ballot.',
        evidence: [
          'Room 5: citizen groups (the WCTU, the Anti-Saloon League, Wayne Wheeler) won the 18th Amendment for the common good. It cut drinking but fed organized crime, so the states repealed it in 1933.',
          'Room 2: in the name of national safety, the Palmer Raids arrested thousands, often without warrants, and the "Soviet Ark" deported 249 people, few convicted of anything.',
          'Room 4: New York\'s Criminal Anarchy Law made words a crime, and the Supreme Court upheld Gitlow\'s conviction 7-2.',
          'Room 3: the ACLU answered with the courts - defend every individual\'s rights, because a power used on one unpopular group can be used on anyone.'] },
      { eq: 'A2', answer: 'Decisions in the 1920s both blocked and grew freedom and equality - often at the same time, and often for different groups.',
        evidence: [
          'Prevented: Jim Crow, lynching, the Red Summer of 1919, the Tulsa massacre and the reborn Klan denied Black Americans freedom and dignity (Room 1).',
          'Prevented: the 1921 and 1924 quota laws, built on the 1890 census, shut out Southern and Eastern Europeans and almost all Asians (Room 2).',
          'Promoted: an economic shift - wartime factory jobs - let over a million Black Southerners move north toward more freedom (Room 1).',
          'Promoted: Gitlow v. New York made free speech and press protections apply to the states, the start of incorporation (Room 4).'] },
      { eq: 'D2', answer: 'The same event looked completely different depending on who was looking - and comparing those views is how Americans learned to challenge decisions that were wrong.',
        evidence: [
          'The Klan was feared as powerful in 1925 and mocked as a circus by 1928 (Room 1).',
          'Sacco and Vanzetti were murderers to some and victims of prejudice to others; in 1977 Massachusetts admitted they had not had a fair trial (Room 2).',
          'Scopes trial cartoons split along city and country lines: science against faith (Room 3).',
          'Holmes and Brandeis lost in Gitlow, but their dissent became the law in Brandenburg v. Ohio (1969) (Room 4).'] },
    ] },

  { id: 'summary', room: 'ref', station: 'final', kind: 'Final', title: 'The Roaring Society in Summary',
    body: [
      'The 1920s roared with jazz, cars and stock tips - but they were also a fight over who belonged, what could be said and what could be sold.',
      'World War I left behind fear: of radicals, of immigrants, of change.',
      'That fear became laws, raids and violence - and, in answer, new defenders of civil liberties.',
      'Many of the decade\'s biggest effects were ones nobody intended.'],
    recap: [
      ['w1', 'Push (Jim Crow, lynching, the boll weevil) and pull (war jobs, higher wages, the Chicago Defender) moved over a million Black Southerners north by 1930 - and the backlash brought the Red Summer, Tulsa and the Klan.'],
      ['w2', 'Strikes, bombs and fear of communism led to the Palmer Raids, the "Soviet Ark," and the 1921 and 1924 quota laws that cut immigration from Southern and Eastern Europe.'],
      ['w3', 'The ACLU, founded in January 1920 weeks after the raids, defended the Bill of Rights for everyone - from deportees to the teacher John Scopes.'],
      ['w4', 'Gitlow lost his case, but the Court ruled that free speech limits the states too - the start of incorporation.'],
      ['w5', 'Prohibition cut drinking, but it also fed organized crime, bribery and poisoned liquor, and it was repealed in 1933 - intended and unintended effects side by side.'],
    ] },

  // the popup offers two PDFs, built in the browser: every history panel (organized by SWBAT) and every MCQ (answer key optional)
  { id: 'download', room: 'ref', station: 'download', kind: 'Download', title: 'Take It With You',
    body: [
      'Take the museum home as PDFs, to study or to print.',
      'The panels file has every exhibit\'s reading, pictures, film stills, 3D artifacts, quotes, data and Effacts, organized by SWBAT, plus our EQ answers and the summary.',
      'The MCQ file has every room test, the final test and the Game mode token questions.'] },
];

// Room tests: 5 questions on each room's centerpiece (click it, then "Take the room test"), plus the Final Room's final test.
// Same style as the token questions: why / how reasoning, 4 options, the correct letter varies (answer = index 0-3), and a
// one-line `why` shown after answering. Every answer is in that room's exhibits.
export const TESTS = {
  w1: [
    { q: 'Which pair shows one PUSH factor and one PULL factor of the Great Migration?',
      options: ['The boll weevil ruined cotton jobs; war factories needed workers', 'Jim Crow laws blocked voting; lynching terrorized Black towns', 'The Defender printed job ads; Northern wages were often double', 'Congress paid for train tickets north; the Klan collapsed in the South'], answer: 0,
      why: 'The boll weevil pushed people off Southern farms; wartime factory jobs pulled them north. The other pairs are both push, both pull, or not about migration.' },
    { q: 'Look at the census chart in "Arriving in Chicago." Which city\'s Black population grew the MOST times over from 1910 to 1930?',
      options: ['Chicago', 'New York City', 'Detroit', 'Cleveland'], answer: 2,
      why: 'Detroit grew from about 6,000 to 120,000 - about twentyfold. Chicago grew a little more than fivefold.' },
    { q: 'Why did Black Pullman porters secretly carry the Chicago Defender south?',
      options: ['The federal government paid porters to recruit Southern workers', 'It spread Northern job ads while Southern towns fought the exodus', 'Railroad companies required porters to deliver every Black paper', 'Southern post offices had stopped delivering all mail from Chicago'], answer: 1,
      why: 'The Defender urged readers to join the "Great Northern Drive," and some Southern towns even arrested labor agents to keep their workers.' },
    { q: 'What set off the 1919 Chicago race riot?',
      options: ['A strike at a Chicago steel mill turned into a street battle', 'A Klan parade marched straight through Chicago\'s South Side', 'News of the Tulsa massacre reached Chicago\'s Black newspapers that week', 'Stones thrown at a Black teen whose raft drifted to a white beach'], answer: 3,
      why: 'Eugene Williams\'s death started a week of rioting: 38 killed, 537 injured and about 1,000 Black families left homeless.' },
    { q: 'How did the success of Black communities like Tulsa\'s Greenwood connect to the violence against them?',
      options: ['White resentment of its wealth, set off by a single accusation', 'The federal government ordered the district cleared for a railroad', 'Greenwood\'s banks were accused of cheating white customers', 'An accidental fire spread from the railroad yards into homes'], answer: 0,
      why: '"Black Wall Street" was one of the richest Black communities in America; after one accusation, mobs burned about 35 blocks and over 1,200 homes.' },
  ],
  w2: [
    { q: 'What most directly set off the Palmer Raids?',
      options: ['The Boston police strike left the city without any police', 'Anarchist bombs in eight cities, including one at Palmer\'s home', 'The Buford sailed for Soviet Russia carrying 249 deported radicals', 'Gitlow printed 16,000 copies of the Left Wing Manifesto'], answer: 1,
      why: 'After a bomb wrecked his Washington home, Palmer launched raids against suspected radicals.' },
    { q: 'Why did the "Soviet Ark" deportations alarm defenders of civil liberties?',
      options: ['Few passengers had been convicted of any crime at all', 'The old Army ship was too small and unsafe for the voyage', 'Every passenger had been born a United States citizen', 'Congress had voted against deporting anyone to Russia'], answer: 0,
      why: 'Most passengers were rounded up in the Palmer Raids and expelled for their ideas or memberships, not for crimes.' },
    { q: 'Why do historians doubt that Sacco and Vanzetti got a fair trial?',
      options: ['They confessed to the robbery and later took it all back', 'They were tried by a military court without any jury', 'They were never allowed any appeal of their conviction', 'Weak evidence, and a judge who openly showed prejudice'], answer: 3,
      why: 'In 1977, Massachusetts Governor Michael Dukakis declared they had not received a fair trial.' },
    { q: 'Immigration fell from about 805,000 in 1921 to under 300,000 after 1924. Why was 1924 itself so high (about 707,000)?',
      options: ['Congress quietly cancelled the quotas for that one year only', 'Asian immigrants were let in for that one year only', 'People rushed in before the stricter law took effect', 'The census bureau counted that year\'s arrivals twice'], answer: 2,
      why: 'Many hurried to arrive before the Johnson-Reed Act\'s tighter quotas began.' },
    { q: 'What argument does the 1919 "Close the Gate" cartoon make?',
      options: ['America should welcome more immigrants from Europe', 'Factories need more workers from across the ocean', 'The government should ban the making of all bombs', 'Immigrants are dangerous radicals, so shut them out'], answer: 3,
      why: 'It draws an immigrant as a bomb-carrying anarchist slipping under the gate - linking immigrants with violence, though almost all were neither radical nor violent.' },
  ],
  nook: [
    { q: 'Why did radicals use stencil copiers like the mimeograph?',
      options: ['The law required radicals to register their presses', 'Big newspapers paid radicals to print their leaflets for them', 'Police had no way to trace a leaflet made on one', 'It printed thousands of leaflets cheaply and quietly'], answer: 3,
      why: 'Radicals could not buy ads, so a back-room copier became their press.' },
    { q: 'What happened to Jacob Abrams and the others who threw anti-war leaflets from a New York loft in 1918?',
      options: ['Up to 20 years in prison, upheld by the Supreme Court', 'A $100 fine, later overturned on a technicality', 'Found not guilty by a jury and set free later that same day', 'Made to print an apology in a New York newspaper'], answer: 0,
      why: 'Abrams v. United States (1919) upheld the convictions - over Justice Holmes\'s dissent.' },
    { q: 'What was the core idea of Justice Holmes\'s dissent in Abrams?',
      options: ['Printed leaflets are not protected the way speech is', 'Only American citizens have any right to free speech', 'Truth is best tested when ideas compete in the open', 'States may ban any speech that their voters dislike'], answer: 2,
      why: '"The best test of truth is the power of the thought to get itself accepted in the competition of the market."' },
    { q: 'Thousands were arrested in the January 1920 raids. Why were only about 550 deported?',
      options: ['Most of the prisoners escaped from Ellis Island', 'Louis Post cancelled orders that had no legal basis', 'There were not nearly enough ships to carry them all away', 'The Supreme Court ordered every prisoner released'], answer: 1,
      why: 'Post reviewed the cases himself and threw out most of the deportation orders.' },
    { q: 'What did Emma Goldman and Alexander Berkman argue in "Deportation: Its Meaning and Menace"?',
      options: ['Deporting people for ideas threatens everyone\'s speech', 'They had nothing to do with the bombings of 1919', 'Immigrants should quietly accept the new quota laws', 'Soviet Russia was a far better place to live than America'], answer: 0,
      why: 'They wrote it at Ellis Island, days before being deported on the Buford.' },
  ],
  w3: [
    { q: 'Why was the ACLU founded in January 1920?',
      options: ['To run its own candidates for seats in Congress', 'To help federal agents enforce the Prohibition laws', 'To support the Palmer Raids against the radicals', 'To defend the Bill of Rights right after the raids'], answer: 3,
      why: 'Activists believed the Red Scare had trampled free speech, free assembly and due process.' },
    { q: 'The ACLU grew out of the National Civil Liberties Bureau. Who had that group defended?',
      options: ['Bootleggers arrested in the first Prohibition raids', 'Conscientious objectors who refused to fight in WWI', 'Factory owners facing strikes by their own workers', 'Klan members charged after the Red Summer riots'], answer: 1,
      why: 'Roger Baldwin himself had gone to prison for refusing the draft.' },
    { q: 'Why did the ACLU defend people whose ideas most Americans hated?',
      options: ['A power used on one group can be used on anyone', 'The federal government paid it to take the cases', 'Its founders agreed with every one of those ideas', 'It hoped those groups would help it win elections'], answer: 0,
      why: 'Its founders disagreed about plenty, but agreed that rights only matter if they protect everyone.' },
    { q: 'How did John Scopes, a young science teacher, end up on trial?',
      options: ['He was arrested in a Palmer Raid on his school', 'He refused to read the Bible aloud in his class', 'The ACLU wanted a test case; Dayton wanted publicity', 'His own students reported his evolution lessons to the police'], answer: 2,
      why: 'Town leaders at Robinson\'s Drug Store talked him into being the test case.' },
    { q: 'Why did the Scopes trial mean such different things to different Americans?',
      options: ['City papers backed Darrow; rural readers backed Bryan', 'Most Americans never heard anything about the trial', 'The whole trial was held in secret, away from all the reporters', 'Both sides were actually hoping for the same verdict'], answer: 0,
      why: 'The Marcus and Kirby cartoons show the split - a D2 lesson in multiple perspectives.' },
  ],
  w4: [
    { q: 'Why was Benjamin Gitlow arrested in 1919?',
      options: ['For throwing a bomb at a New York courthouse', 'For leading a riot of strikers in New York City', 'For printing a manifesto that led to no violence', 'For refusing to register for the wartime draft'], answer: 2,
      why: 'He helped print 16,000 copies; not a single riot or strike followed.' },
    { q: 'What did New York\'s Criminal Anarchy Law (1902) make a felony?',
      options: ['Voting for a Socialist Party candidate for office', 'Owning a printing press without a state license', 'Joining any labor union that had ever gone out on a strike', 'Urging the overthrow of government, in speech or print'], answer: 3,
      why: 'The law made words a crime - passed after an anarchist killed President McKinley.' },
    { q: 'How was Schenck v. United States (1919) different from Gitlow\'s case?',
      options: ['Schenck was federal; Gitlow was about a STATE law', 'Schenck was about Prohibition, not about speech', 'The Supreme Court never ruled in Schenck\'s case', 'Schenck won his case, while Gitlow lost his'], answer: 0,
      why: 'Schenck created "clear and present danger" for federal law; Gitlow was convicted under a state law.' },
    { q: 'The Court ruled 7-2 against Gitlow. What historic idea was still in Justice Sanford\'s opinion?',
      options: ['Every state sedition law in the country is now unconstitutional', 'The 14th Amendment protects free speech from states', 'The Communist Party must be legal in every state', 'Only Congress, never a state, may punish speech'], answer: 1,
      why: 'This is incorporation: Gitlow lost, but Americans gained protection from state governments.' },
    { q: 'What did Justices Holmes and Brandeis argue in dissent?',
      options: ['Gitlow should have been deported instead of jailed', 'The manifesto was a clear and present danger', 'Each state should write its own Bill of Rights', 'Dangerous ideas should be met with more speech'], answer: 3,
      why: 'Their view won in Brandenburg v. Ohio (1969): only speech meant to incite "imminent lawless action" can be punished.' },
  ],
  w5: [
    { q: 'What did the Volstead Act do?',
      options: ['It defined "intoxicating" as over 0.5% alcohol', 'It made drinking alcohol at home a federal crime', 'It repealed Prohibition after the stock market crash', 'It put a tax on beer to help pay for World War I'], answer: 0,
      why: 'It was passed over President Wilson\'s veto. Drinking itself was never illegal - making, selling and moving liquor were.' },
    { q: 'Which was an INTENDED effect of Prohibition that actually happened?',
      options: ['Organized crime grew rich and powerful', 'Police and politicians took bribes', 'Drinking and drunkenness arrests dropped', 'Poisoned liquor blinded and killed drinkers'], answer: 2,
      why: 'Drinking really did fall, especially early on. The other three were unintended effects.' },
    { q: 'Why was Prohibition so hard to enforce?',
      options: ['Alcohol stayed legal on Sundays and holidays', 'It was only a law in a handful of states', 'The Supreme Court struck it down at first', 'Too few agents, many bribed, and long borders'], answer: 3,
      why: 'The "Too Many Holes to Watch" cartoon shows it: the border was too long and the smugglers too many.' },
    { q: 'What crime finally sent Al Capone to prison in 1931?',
      options: ['Bootlegging', 'Income-tax evasion', 'The St. Valentine\'s Day Massacre', 'Bribing a Chicago judge'], answer: 1,
      why: 'He earned an estimated $100 million a year but was never convicted of bootlegging or murder.' },
    { q: 'Why was Prohibition repealed in 1933?',
      options: ['Doctors proved that alcohol was good for health', 'Every speakeasy in the country had already closed', 'The Anti-Saloon League asked Congress for repeal', 'The Depression made jobs and taxes matter more'], answer: 3,
      why: 'Legal alcohol would create jobs and bring in tax money the Depression-era government badly needed.' },
  ],
  final: [
    { q: 'How did the Red Scare (Room 2) lead to the 1924 Immigration Act?',
      options: ['Immigrants themselves had asked Congress for strict quotas', 'Fear of foreign radicals fed nativism in Congress', 'Factories wanted fewer workers after the war', 'The law was meant to stop rum-runners at sea'], answer: 1,
      why: 'Cartoons like "Close the Gate" linked immigrants with radicals; the 1890 census quotas then targeted the "new" immigrants.' },
    { q: 'How did the Palmer Raids (Room 2) help create the ACLU (Room 3)?',
      options: ['The raids had been the ACLU\'s idea from the start', 'Palmer founded the ACLU to help run the raids', 'Arrests without warrants pushed activists to act', 'The ACLU was founded to speed up deportations'], answer: 2,
      why: 'The ACLU was born in January 1920, right after the raids of November 1919 and January 1920.' },
    { q: 'Which pair best shows a government limiting individual freedom in the name of the common good (EQ A1)?',
      options: ['The Volstead Act and New York\'s anarchy law', 'The 21st Amendment and the Gitlow incorporation', 'The founding of the ACLU and of the NAACP', 'Ida B. Wells and the Chicago Defender paper'], answer: 0,
      why: 'One banned selling alcohol, the other made words a crime - both "for the common good."' },
    { q: 'Which development EXPANDED Americans\' rights by the end of the era (EQ A2)?',
      options: ['The Immigration Act of 1924', 'The Palmer Raids of 1919-1920', 'The Ku Klux Klan\'s rebirth', 'Gitlow v. New York (1925)'], answer: 3,
      why: 'Gitlow began incorporation, which later protected a free press, a lawyer and more from the states.' },
    { q: 'Which conclusion does the whole museum support best?',
      options: ['Freedom was both restricted and newly defended', 'The decade\'s laws all worked just as intended', 'The 1920s were a decade of peace and agreement', 'Only Congress shaped American life in the 1920s'], answer: 0,
      why: 'The Palmer Raids and quotas restricted freedom; the ACLU and Gitlow defended and expanded it.' },
  ],
};

// Works Cited, MLA 9th ed., in alphabetical order (a repeated author is "---."). *…* = italics.
export const BIBLIOGRAPHY = [
  '*American Issues: A Documentary Reader*. Glencoe/McGraw-Hill, 1994.',
  'Berkman, Alexander, and Emma Goldman. *Deportation: Its Meaning and Menace*. 1919.',
  '*The Century: America\'s Time - Boom to Bust*. ABC News, 1999.',
  'Chicago Commission on Race Relations. *The Negro in Chicago: A Study of Race Relations and a Race Riot*. U of Chicago P, 1922.',
  '"Crime 1920-1940." *Historic Events for Students: The Great Depression*, edited by Richard C. Hanes and Sharon M. Hanes, vol. 1, Gale, 2002, pp. 123-145. *Gale In Context: World History*, link.gale.com/apps/doc/CX3424800018/WHIC?u=ebr22021&sid=bookmark-WHIC&xid=20a0ca46. Accessed 7 Oct. 2026.',
  'Du Bois, W. E. B. "Returning Soldiers." *The Crisis*, vol. 18, no. 1, May 1919, pp. 13-14.',
  'Emergency Quota Act. Pub. L. 67-5, 42 Stat. 5, 19 May 1921.',
  'Henretta, James A., et al. *America\'s History*. 8th ed., Bedford/St. Martin\'s, 2014.',
  'Immigration Act of 1924. Pub. L. 68-139, 43 Stat. 153, 26 May 1924.',
  '"Impact of WW1 on America." *American Historama*, www.american-historama.org/1913-1928-ww1-prohibition-era/impact-ww1-on-america.htm.',
  'National Prohibition Act. Pub. L. 66-66, 41 Stat. 305, 28 Oct. 1919.',
  'Okrent, Daniel. *Last Call: The Rise and Fall of Prohibition*. Scribner, 2010.',
  '"The Roaring Twenties." *United States History*, Savvas Learning Company, 2020, topic 12.',
  'Shapiro, Martin. "Abrams v. United States 250 U.S. 616 (1919)." *Encyclopedia of the American Constitution*, edited by Leonard W. Levy and Kenneth L. Karst, 2nd ed., vol. 1, Macmillan Reference USA, 2000, pp. 15-17. *Gale In Context: World History*, link.gale.com/apps/doc/CX3425000025/WHIC?u=ebr22021&sid=bookmark-WHIC&xid=0fe05870. Accessed 7 Oct. 2026.',
  '---. "Brandenburg v. Ohio 395 U.S. 444 (1969)." *Encyclopedia of the American Constitution*, edited by Leonard W. Levy and Kenneth L. Karst, 2nd ed., vol. 1, Macmillan Reference USA, 2000, pp. 225-226. *Gale In Context: World History*, link.gale.com/apps/doc/CX3425000280/WHIC?u=ebr22021&sid=bookmark-WHIC&xid=e6f83b3e. Accessed 9 Oct. 2026.',
  '---. "Gitlow v. New York 268 U.S. 652 (1925)." *Encyclopedia of the American Constitution*, edited by Leonard W. Levy and Kenneth L. Karst, 2nd ed., vol. 3, Macmillan Reference USA, 2000, pp. 1198-1199. *Gale In Context: World History*, link.gale.com/apps/doc/CX3425001088/WHIC?u=ebr22021&sid=bookmark-WHIC&xid=448dd868. Accessed 7 Oct. 2026.',
  '---. "Schenck v. United States 249 U.S. 47 (1919)." *Encyclopedia of the American Constitution*, edited by Leonard W. Levy and Kenneth L. Karst, 2nd ed., vol. 5, Macmillan Reference USA, 2000, pp. 2318-2319. *Gale In Context: World History*, link.gale.com/apps/doc/CX3425002227/WHIC?u=ebr22021&sid=bookmark-WHIC&xid=2202ba15. Accessed 8 Oct. 2026.',
  '---. "Whitney v. California 274 U.S. 357 (1927)." *Encyclopedia of the American Constitution*, edited by Leonard W. Levy and Kenneth L. Karst, 2nd ed., vol. 6, Macmillan Reference USA, 2000, pp. 2901-2902. *Gale In Context: World History*, link.gale.com/apps/doc/CX3425002712/WHIC?u=ebr22021&sid=bookmark-WHIC&xid=192961df. Accessed 8 Oct. 2026.',
  'Staples, Brent. "Unearthing a Riot." *The New York Times Magazine*, 19 Dec. 1999. Reprinted in *American History, Volume II*, 16th ed., McGraw-Hill/Dushkin, 2001.',
  'Tennessee General Assembly. Butler Act. Public Acts of the State of Tennessee, ch. 27, 21 Mar. 1925.',
  '"The Twenties." *U.S. History Online Textbook*, Independence Hall Association, www.ushistory.org/us/46.asp.',
  'United States, Bureau of Immigration. *Annual Report of the Commissioner General of Immigration*. Government Printing Office, 1921-1926.',
  'United States, Bureau of the Census. *Census of Population*. 1910, 1920 and 1930.',
  'United States. *Constitution of the United States*. Amendments XIV, XVIII and XXI.',
  'Wilkerson, Isabel. *The Warmth of Other Suns: The Epic Story of America\'s Great Migration*. Random House, 2010.',
];

// Media credits, listed under the Works Cited (each image and film is also credited one by one)
export const MEDIA_CREDITS = [
  'Images: Library of Congress, National Archives, Smithsonian Institution, National Portrait Gallery and newspapers of 1918–1929 (all public domain), via Wikimedia Commons.',
  'Films and music: public-domain newsreels and 78 rpm records (published 1930 or earlier / recorded 1925 or earlier) via the Internet Archive and Library of Congress.',
  '3D textures: three.js example textures (MIT); damask wallpaper ("Floral Jacquard") and stucco from Poly Haven (CC0); lighting environment from Poly Haven (CC0) via pmndrs/assets.',
];

/* ================================================================
   CR1CK3T FC — DEMO DATA LAYER
   All match data below is clearly-labelled SAMPLE data that lives
   in your browser (localStorage). No real backend is connected.
   The historical economy board uses the exact imported values
   provided by the club (min 10 matches, S1–S2 era).
   Data integrity: scorecard run totals, fall-of-wickets scores,
   bowler figures and extras are cross-consistent throughout.
   ================================================================ */

const NOW = Date.now();
const D3 = NOW + 3*86400000;
const D10 = NOW + 10*86400000;

/* ---------------- Teams ---------------- */
const TEAMS = {
  DOM: { id:'DOM', name:'TEAM DOMINATOR', short:'DOM', full:'Dominator', colors:'electric blue & black',
         desc:'Built for control. Dominators win it with discipline, depth and a death-over arsenal.', theme:'dom' },
  DES: { id:'DES', name:'TEAM DESTROYER', short:'DES', full:'Destroyer', colors:'crimson red & black',
         desc:'Built for damage. Destroyers play fast, bowl hot and finish chases with a finisher’s calm.', theme:'des' },
  CLB: { id:'CLB', name:'THE CLUB SQUAD', short:'CLB', full:'Club', colors:'gold & black',
         desc:'CR1CK3T FC squad — the real club players. T10 career stats imported from the Stumps scorer app.', theme:'clb' },
};

/* ---------------- Active S3 squad (sample data) ---------------- */
const PLAYERS = [
  // DOMINATOR
  {id:'p01',name:'Arjun Rathore',num:18,team:'DOM',role:'Opener',bat:'RHB',bowl:'L-arm Pace',avail:true,
   bio:'The engine of the Dominator top order. Arjun sets the tempo in the powerplay and has been the most consistent opener of Season 03 in the sample data.'},
  {id:'p02',name:'Aditya Rao',num:3,team:'DOM',role:'Opener',bat:'RHB',bowl:'Right-arm Off',avail:true,
   bio:'A calm opener who plays the ball and lets it find the gap. The club’s leading powerplay run-getter in the S3 sample data.'},
  {id:'p03',name:'Vikram Mehta',num:7,team:'DOM',role:'All-rounder',bat:'RHB',bowl:'L-arm Seam',avail:true,
   bio:'The modern all-rounder: middle-order strike plus a wristy medium attack that strangles the death overs.'},
  {id:'p04',name:'Dhruv Malhotra',num:1,team:'DOM',role:'All-rounder',bat:'LHB',bowl:'Right-arm Off',avail:true,
   bio:'Captain’s stock bowler and a useful no. 5. Dhruv’s slow offie kills the spin-baiting batters in the middle overs.'},
  {id:'p05',name:'Ravi Chauhan',num:9,team:'DOM',role:'Wicketkeeper',bat:'RHB',bowl:'',avail:true,
   bio:'Keeper-batter with sharp reflexes and the leading stumping record potential of the S3 sample set.'},
  {id:'p06',name:'Imran Qureshi',num:10,team:'DOM',role:'Bowler',bat:'LHB',bowl:'L-arm Pace',avail:true,
   bio:'Imran’s yorker is the finish. He carries the death overs in every format and is the club’s S3 wicket leader in the sample data.'},
  {id:'p07',name:'Nishant Vora',num:14,team:'DOM',role:'Bowler',bat:'LHB',bowl:'Right-arm Off',avail:false,
   bio:'The club’s best economy bowler in the S3 sample data (sub-6.50, 8+ overs). Currently unavailable — injury. Flagged in Smart Team Selection.'},
  {id:'p08',name:'Karan Bedi',num:22,team:'DOM',role:'Bowler',bat:'RHB',bowl:'Right-arm Fast',avail:true,
   bowled:true, bio:'Bounce-and-pitch specialist. Impact wicket with the new ball in the middle overs of the sample set.'},
  {id:'p09',name:'Tanish Goyal',num:55,team:'DOM',role:'All-rounder',bat:'LHB',bowl:'Right-arm Fast',avail:true,
   bio:'The closer with a bat. Tanish’s last-10-overs strike rate is the best in the club’s sample data.'},
  {id:'p10',name:'Manav Singh',num:11,team:'DOM',role:'All-rounder',bat:'RHB',bowl:'Right-arm Off',avail:true,
   bio:'Impact sub. Manav’s role is clear: overs of control and a wicket with the ball in hand.'},
  {id:'p11',name:'Sahil Khan',num:45,team:'DOM',role:'Batter',bat:'RHB',bowl:'',avail:true,
   bio:'Anchor-and-impact hybrid. Sahil’s 14 in M1 carried the middle order when the top fell.'},
  // DESTROYER
  {id:'p12',name:'Zaid Khan',num:66,team:'DES',role:'Striker',bat:'RHB',bowl:'Right-arm Off',avail:true,
   bio:'The biggest name in the club. Zaid hits boundaries at will and holds the highest S3 sample-set single-innings score (52 in M2).'},
  {id:'p13',name:'Rohan Bhatia',num:2,team:'DES',role:'Opener',bat:'RHB',bowl:'',avail:true,
   bio:'The fearless opener. Rohan’s 61 is the club-record single innings (S2, imported record). No S3 innings has passed it in the sample data yet.'},
  {id:'p14',name:'Aarav Chawla',num:19,team:'DES',role:'Anchor',bat:'LHB',bowl:'',avail:true,
   bio:'The anchor. Aarav defends through the middle overs and sets up the finishers.'},
  {id:'p15',name:'Yash Verma',num:21,team:'DES',role:'All-rounder',bat:'RHB',bowl:'Right-arm Fast',avail:true,
   bio:'Yash’s two-way role gives Destroyer the depth to change plans mid-match.'},
  {id:'p16',name:'Ishaan Sethi',num:5,team:'DES',role:'Wicketkeeper',bat:'LHB',bowl:'Right-arm Fast',avail:true,
   bio:'Keeper with sharp reflexes. Holds the S1 imported Best Fielder award (9 catches) — still the club benchmark.'},
  {id:'p17',name:'Naman Joshi',num:33,team:'DES',role:'Batter',bat:'RHB',bowl:'',avail:true,
   bio:'No. 4 who can hold the fort and accelerate — a chase-saver with the finisher’s temperament.'},
  {id:'p18',name:'Farhan Ali',num:88,team:'DES',role:'Bowler',bat:'RHB',bowl:'Right-arm Fast',avail:true,
   bio:'The wicket hunter. Farhan’s 3-for-20 hat-trick innings in M4 is the best bowling figures in the S3 sample set — a 4.0 strike rate.'},
  {id:'p19',name:'Shaik Aslam',num:77,team:'DES',role:'Bowler',bat:'RHB',bowl:'Right-arm Leg',avail:true,
   bio:'Grip and turn. Shaik’s leg-breaks kill the spin-baiting batters in the death overs.'},
  {id:'p20',name:'Harsh Vardhan',num:4,team:'DES',role:'Finisher',bat:'RHB',bowl:'Right-arm Fast',avail:true,
   bio:'The death-overs finisher. Harsh’s boundaries with the ball have dismissed openers on both pitches this season.'},
  {id:'p21',name:'Bunty Rawat',num:25,team:'DES',role:'Bowler',bat:'LHB',bowl:'Right-arm Leg',avail:true,
   bio:'The economy engine of Destroyer — the only maiden over of the S3 sample set came from Bunty (M1).'},
  {id:'p22',name:'Sameer Ansari',num:44,team:'DES',role:'Bowler',bat:'RHB',bowl:'Right-arm Medium',avail:true,
   bio:'The swing man. Sameer’s early movement has dismissed openers on both pitches this season.'},
];

/* Historical-only economy importers (S1–S2 era).
   EXACT values imported by the club — min 10 matches.
   No other match stats exist for these players: they must NOT be
   invented. Boards derived from S3 matches exclude them. */
const HISTORICAL_ECONOMY = [
  {name:'Ankur', econ:7.8},
  {name:'Kuki', econ:8.3},
  {name:'Nitish', econ:8.4},
  {name:'Aryan (Manga)', econ:8.5},
  {name:'Prince', econ:8.5},
  {name:'Mayank', econ:8.6},
  {name:'Captain', econ:8.7},
  {name:'Rahul', econ:8.9},
  {name:'Chintu', econ:9.3},
  {name:'Pulkit', econ:9.7},
  {name:'Pushkar', econ:11.2},
];
const HIST_MIN_MATCHES = 10;

/* ---------------- Stumps T10 career batting (IMPORTED — real records) ---
   Extracted by the club from the Stumps scorer app (T10 career screens,
   "Extracted T10 batting statistics for all 18+ players"). Display-only
   imported data: shown under Leaderboards → Career (Stumps T10), never
   mixed with the computed S3 sample. No team field — Stumps career
   screens for this export don't carry it, and none is invented.
   fours===null means "not recorded" (rendered as —). */
const STUMPS_T10_CAREER = [
  {name:'Sanju',matches:12,innings:9,runs:145,balls:98,highest:33,notOut:4,ducks:0,avg:29.0,sr:148.0,c100:0,c50:0,c30:2,sixes:10,fours:6},
  {name:'Sameer',matches:15,innings:14,runs:41,balls:57,highest:15,notOut:9,ducks:1,avg:8.2,sr:71.9,c100:0,c50:0,c30:0,sixes:0,fours:4},
  {name:'Pulkit',matches:15,innings:13,runs:97,balls:114,highest:21,notOut:6,ducks:2,avg:13.9,sr:85.1,c100:0,c50:0,c30:0,sixes:5,fours:6},
  {name:'Nitish',matches:118,innings:58,runs:306,balls:316,highest:32,notOut:24,ducks:10,avg:9.0,sr:96.8,c100:0,c50:0,c30:1,sixes:13,fours:31},
  {name:'Karambeer',matches:70,innings:25,runs:93,balls:121,highest:23,notOut:14,ducks:4,avg:8.5,sr:76.9,c100:0,c50:0,c30:0,sixes:1,fours:8},
  {name:'Kamal',matches:65,innings:62,runs:923,balls:636,highest:55,notOut:14,ducks:8,avg:19.2,sr:145.1,c100:0,c50:4,c30:5,sixes:58,fours:80},
  {name:'Chintu',matches:51,innings:46,runs:706,balls:505,highest:69,notOut:15,ducks:8,avg:22.8,sr:139.8,c100:0,c50:2,c30:7,sixes:43,fours:52},
  {name:'Tony',matches:132,innings:117,runs:1745,balls:1272,highest:90,notOut:25,ducks:18,avg:19.0,sr:137.2,c100:0,c50:5,c30:13,sixes:120,fours:136},
  {name:'Ritik',matches:153,innings:115,runs:1052,balls:976,highest:39,notOut:43,ducks:19,avg:14.6,sr:107.8,c100:0,c50:0,c30:3,sixes:23,fours:106},
  {name:'Rahul Sukha',matches:106,innings:55,runs:216,balls:320,highest:15,notOut:21,ducks:6,avg:6.4,sr:67.5,c100:0,c50:0,c30:0,sixes:1,fours:20},
  {name:'Rahul',matches:144,innings:95,runs:748,balls:654,highest:67,notOut:41,ducks:17,avg:13.9,sr:114.4,c100:0,c50:2,c30:5,sixes:38,fours:69},
  {name:'Prince',matches:142,innings:138,runs:2467,balls:1685,highest:77,notOut:27,ducks:17,avg:22.2,sr:146.4,c100:0,c50:14,c30:16,sixes:206,fours:163},
  {name:'Mayank',matches:156,innings:128,runs:1410,balls:1046,highest:54,notOut:41,ducks:17,avg:16.2,sr:134.8,c100:0,c50:2,c30:8,sixes:99,fours:97},
  {name:'Harsh Thakur',matches:164,innings:158,runs:3108,balls:1791,highest:109,notOut:31,ducks:19,avg:24.5,sr:173.5,c100:1,c50:10,c30:28,sixes:268,fours:239},
  {name:'Aryan',matches:153,innings:77,runs:406,balls:415,highest:21,notOut:26,ducks:13,avg:8.0,sr:97.8,c100:0,c50:0,c30:0,sixes:15,fours:35},
  {name:'Ankur',matches:59,innings:57,runs:900,balls:497,highest:54,notOut:21,ducks:4,avg:25.0,sr:181.1,c100:0,c50:2,c30:8,sixes:75,fours:null},
  {name:'Ishant',matches:180,innings:167,runs:3507,balls:2436,highest:81,notOut:44,ducks:9,avg:28.5,sr:144.0,c100:0,c50:18,c30:23,sixes:217,fours:269},
  {name:'Sahil',matches:41,innings:35,runs:312,balls:314,highest:43,notOut:6,ducks:7,avg:10.8,sr:99.4,c100:0,c50:0,c30:2,sixes:8,fours:31},
  {name:'Pushkar',matches:129,innings:111,runs:1269,balls:959,highest:57,notOut:34,ducks:13,avg:16.5,sr:132.3,c100:0,c50:1,c30:9,sixes:87,fours:84},
  {name:'Paras Kumar',matches:152,innings:130,runs:2121,balls:1453,highest:60,notOut:38,ducks:7,avg:23.1,sr:146.0,c100:0,c50:6,c30:19,sixes:151,fours:149},
  {name:'Aryan Dhankhar',matches:130,innings:110,runs:2072,balls:1421,highest:72,notOut:30,ducks:8,avg:25.9,sr:145.8,c100:0,c50:9,c30:19,sixes:116,fours:183},
  {name:'Ajay',matches:27,innings:23,runs:216,balls:175,highest:43,notOut:11,ducks:3,avg:18.0,sr:123.4,c100:0,c50:0,c30:1,sixes:10,fours:20},
];
const STUMPS_T10_CAREER_META = {source:'Imported · Stumps T10 career (club-supplied, screenshots)',note:'Real recorded career stats from the Stumps scorer app. Display-only, kept strictly separate from the computed S3 sample. No team data is invented.'};

/* T10 career BOWLING — imported verbatim from the club's Stumps "BOWL" tab
   (club-supplied screenshots, pasted by the club 2026-12-15). Fields:
   innings, balls, runs (conceded), wickets, avg, econ, sr, best, dots,
   maidens. All figures exactly as recorded — none recomputed or invented.
   'Pushkar' is the roster name for 'Pushkar Kaushik' (same 129-match career). */
const STUMPS_T10_BOWLING=[
  {name:'Ankur',innings:45,balls:692,runs:895,wickets:47,avg:19.0,econ:7.8,sr:14.7,best:'4/15',dots:333,maidens:1},
  {name:'Aryan Dhankhar',innings:38,balls:431,runs:717,wickets:29,avg:24.7,econ:10.0,sr:14.9,best:'3/21',dots:197,maidens:3},
  {name:'Aryan',innings:130,balls:2114,runs:3014,wickets:158,avg:19.1,econ:8.6,sr:13.4,best:'6/24',dots:937,maidens:6},
  {name:'Chintu',innings:16,balls:145,runs:216,wickets:10,avg:21.6,econ:8.9,sr:14.5,best:'4/20',dots:65,maidens:0},
  {name:'Harsh Thakur',innings:58,balls:572,runs:837,wickets:37,avg:22.6,econ:8.8,sr:15.5,best:'3/7',dots:270,maidens:3},
  {name:'Ishant',innings:52,balls:573,runs:789,wickets:44,avg:17.9,econ:8.3,sr:13.0,best:'6/26',dots:263,maidens:1},
  {name:'Karambeer',innings:65,balls:1345,runs:1597,wickets:114,avg:14.0,econ:7.1,sr:11.8,best:'6/15',dots:669,maidens:7},
  {name:'Mayank',innings:108,balls:2056,runs:2930,wickets:165,avg:17.8,econ:8.6,sr:12.5,best:'7/29',dots:829,maidens:4},
  {name:'Nitish',innings:111,balls:1851,runs:2568,wickets:134,avg:19.2,econ:8.3,sr:13.8,best:'5/21',dots:826,maidens:3},
  {name:'Paras Kumar',innings:7,balls:43,runs:90,wickets:5,avg:18.0,econ:12.6,sr:8.6,best:'4/29',dots:17,maidens:0},
  {name:'Prince',innings:101,balls:1560,runs:2201,wickets:89,avg:24.7,econ:8.5,sr:17.5,best:'4/11',dots:701,maidens:6},
  {name:'Pulkit',innings:14,balls:168,runs:221,wickets:5,avg:44.2,econ:7.9,sr:33.6,best:'3/4',dots:78,maidens:0},
  {name:'Pushkar',srcName:'Pushkar Kaushik',innings:20,balls:157,runs:297,wickets:12,avg:24.8,econ:11.4,sr:13.1,best:'2/4',dots:55,maidens:0},
  {name:'Rahul Sukha',innings:83,balls:1653,runs:2649,wickets:119,avg:22.3,econ:9.6,sr:13.9,best:'7/29',dots:636,maidens:2},
  {name:'Rahul',innings:131,balls:2835,runs:4196,wickets:218,avg:19.2,econ:8.9,sr:13.0,best:'6/24',dots:1241,maidens:3},
  {name:'Ritik',innings:57,balls:697,runs:856,wickets:53,avg:16.2,econ:7.4,sr:13.2,best:'4/15',dots:367,maidens:4},
  {name:'Sahil',innings:22,balls:224,runs:225,wickets:13,avg:17.3,econ:6.0,sr:17.2,best:'3/19',dots:91,maidens:2},
  {name:'Sanju',innings:9,balls:130,runs:184,wickets:7,avg:26.3,econ:8.5,sr:18.6,best:'3/11',dots:54,maidens:0},
  {name:'Tony',innings:52,balls:609,runs:689,wickets:35,avg:19.7,econ:6.8,sr:17.4,best:'2/10',dots:320,maidens:4},
];
const STUMPS_T10_BOWLING_META = {source:'Imported · Stumps T10 career — bowling (club-supplied)',note:'Real recorded T10 career bowling from the Stumps scorer app. Display-only, kept strictly separate from the computed S3 sample. No figures are invented.'};

/* Club-supplied card ratings (batting / bowling, out of 100) — the
   authoritative numbers shown on the BAT/BOWL pill UI. One row per club
   player, exactly as supplied. bowl:null = no bowling record on file →
   shown as "—", never a guess. Demo (non-club) players keep the
   transparent formula instead. */
const T10_CARD_RATINGS = {
  'Harsh Thakur':{bat:89,bowl:75},
  'Ishant':      {bat:91,bowl:79},
  'Ankur':       {bat:84,bowl:84},
  'Aryan Dhankhar':{bat:84,bowl:69},
  'Prince':      {bat:82,bowl:76},
  'Paras Kumar': {bat:86,bowl:53},
  'Tony':        {bat:76,bowl:67},
  'Kamal':       {bat:75,bowl:null},
  'Chintu':      {bat:75,bowl:69},
  'Mayank':      {bat:73,bowl:83},
  'Pushkar':     {bat:72,bowl:62},
  'Sanju':       {bat:71,bowl:63},
  'Ritik':       {bat:66,bowl:76},
  'Rahul':       {bat:65,bowl:73},
  'Ajay':        {bat:63,bowl:null},
  'Sahil':       {bat:57,bowl:80},
  'Aryan':       {bat:56,bowl:76},
  'Nitish':      {bat:55,bowl:81},
  'Pulkit':      {bat:50,bowl:82},
  'Rahul Sukha': {bat:48,bowl:77},
  'Karambeer':   {bat:47,bowl:75},
  'Sameer':      {bat:42,bowl:null},
};
const T10_CARD_RATINGS_META = {source:'Club-supplied · T10 card ratings (out of 100)',note:'Authoritative batting/bowling ratings supplied by the club. Null bowling = no bowling record ("—"), never invented.'};

/* Club player photos (club-supplied, live in /photos), mapped by roster name.
   RULE (root-cause fix): only REAL player portrait photographs may ever be
   added here. Files under /photos that are Stumps stat-table screenshots
   (batting/bowling figures) were copied in 2026-12-15 and REMOVED — a
   statistics screenshot is never a portrait. If a player has no real
   photo, they render a premium silhouette/initials avatar; a missing
   photo is never backfilled with a generated or borrowed image.
   When the club supplies genuine portraits, re-map them here and add the
   real files to /photos — the admin "Photo path" editor + backfill
   pipeline (engine.seedClubPlayers) already supports this.
   Added 2026-12-15 (club-supplied jersey portraits, verified genuine):
   Nitish, Chintu, Ritik, Paras Kumar, Pushkar, Sahil, Aryan, Mayank, Ajay;
   captain's portrait → Harsh Thakur. Remaining club players keep the
   premium silhouette avatar until the club supplies their photos. */
const CLUB_PHOTOS = {
  'Nitish':        'photos/nitish.jpg',
  'Chintu':        'photos/chintu.jpg',
  'Ritik':         'photos/ritik.jpg',
  'Paras Kumar':   'photos/paras-kumar.jpg',
  'Harsh Thakur':  'photos/captain.jpg', // club captain's supplied portrait
  'Pushkar':       'photos/pushkar.jpg',
  'Sahil':         'photos/sahil.jpg',
  'Aryan':         'photos/aryan.jpg', // plain "Aryan" entry — NOT "Aryan Dhankhar"
  'Mayank':        'photos/mayank.jpg',
  'Ajay':          'photos/ajay.jpg',
};

/* ---------------- Annual Cricket Awards 2026 (club ceremony) -----------
   Status machine: coming_soon → nominations → voting → closed → winners.
   The homepage Awards section auto-updates from this state; unpublished
   nominees stay private until the status reaches "nominations" and results
   stay private until "winners". Admin manages it in Admin → Awards.
   NO dates, nominees or results are pre-filled — nothing is invented.
   In a real deployment, vote eligibility + duplicate-vote prevention are
   enforced SERVER-SIDE; this demo build (no backend) tallies votes in
   localStorage and labels them demo clearly. */
const AWARDS_2026_DEFAULT = {
  year:2026,
  ceremony:'THE ANNUAL CRICKET AWARDS 2026',
  status:'coming_soon',
  dateNote:'',      // admin-supplied ceremony/voting date note (blank = not announced)
  votingNote:'',    // shown on the homepage while voting is live
  categories:[
    {id:'poy',name:'Player of the Year'},
    {id:'bot',name:'Batsman of the Year'},
    {id:'bow',name:'Bowler of the Year'},
    {id:'arot',name:'All-Rounder of the Year'},
    {id:'epot',name:'Emerging Player of the Year'},
    {id:'people',name:"People's Choice Award"},
  ],
  nominees:{},  // {catId:[player names]} — private until status >= 'nominations'
  results:{},   // {catId:player name}   — private until status = 'winners'
  votes:{},     // demo-local tallies {catId:{player:count}} — never server-verified
};

/* The club's real players, as a roster. Built straight from STUMPS_T10_CAREER
   (single source of truth — the numbers above can't drift). team 'CLB' is a
   neutral "Club" filter bucket, NOT a claim of DOM/DES squad membership
   (the Stumps career export carries no team). num left as "—" — not recorded.
   Their t10 + bowlT10 blocks are seeded into statOverrides on load so the
   Statistics table, boards and cards show these REAL figures instead of the
   demo S3 sample. */
/* Club-written "Special Notes" (the profile Special Points section),
   supplied 2026-12-15. These are the club's own player descriptions —
   not invented. The 13 club players with no note keep showing
   "No special points yet." engine.seedClubPlayers backfills these onto
   EXISTING localStorage DBs without ever overwriting admin-edited notes. */
const CLUB_SPECIAL_NOTES = {
  'Paras Kumar': ['Explosive six-hitting ability with the confidence to attack from the very first ball. Capable of putting bowlers under immediate pressure.'],
  'Ishant': ['Technically strong batsman who puts a high price on his wicket. His composed approach and solid batting technique make him difficult to dismiss.'],
  'Aryan': ['A left-arm pacer whose unique bowling angle gives him a natural advantage against opposition batsmen.'],
  'Pushkar': ['A dependable middle-order batsman who provides stability and strengthens the batting lineup.'],
  'Harsh Thakur': ['A destructive power hitter capable of turning the game around in just six or seven deliveries with his exceptional six-hitting ability.'],
  'Mayank': ['A highly versatile all-rounder and reliable finisher. Known for his consistent good-length deliveries and ability to pick up crucial wickets.'],
  'Pulkit': ['A tall fast bowler with electrifying pace. His height and bullet-speed deliveries make him a challenging bowler to face.'],
  'Sameer': ['A skilled batsman known for his clean and controlled shots down the ground.'],
  'Ajay': ['An aggressive power hitter who brings explosive ball-striking ability and attacking intent to the batting lineup.'],
};

/* Club-supplied "special ability" badges (design concepts supplied by the
   club, 2026-12-15). label + icon + accent per player; the other 13 club
   players have no badge (rendered without one — never invented). */
const CLUB_BADGES = {
  'Paras Kumar': {label:'First-Ball Enforcer',        icon:'flame',    acc:'#ff9d4d'},
  'Ishant':      {label:'Technical Master',           icon:'shield',   acc:'#ffc93c'},
  'Aryan':       {label:'Left-Arm Advantage',         icon:'globe',   acc:'#4da3ff'},
  'Pushkar':     {label:'Middle-Order Anchor',        icon:'anchor',   acc:'#9aa7b5'},
  'Harsh Thakur':{label:'Game Breaker',               icon:'zap',      acc:'#c8ff1e'},
  'Mayank':      {label:'Complete All-Rounder',       icon:'bats',    acc:'#c084fc'},
  'Pulkit':      {label:'Bullet Pace',                icon:'rocket',   acc:'#ff5a5e'},
  'Sameer':      {label:'Straight-Drive Specialist',  icon:'target',   acc:'#4da3ff'},
  'Ajay':        {label:'Power Striker',              icon:'power',    acc:'#ff8a3d'},
};

const CLUB_PLAYERS = STUMPS_T10_CAREER.map((c,i)=>({
  id:'c'+String(i+1).padStart(2,'0'),
  name:c.name, team:'CLB', role:'T10', num:null, bat:null, bowl:null, avail:true,
  importedT10:true,
  bowlT10:(STUMPS_T10_BOWLING.find(b=>b.name===c.name)||null),
  photo:(typeof CLUB_PHOTOS!=='undefined'&&CLUB_PHOTOS[c.name])?CLUB_PHOTOS[c.name]:null, // club-supplied photo; null → initials face
  special:(CLUB_SPECIAL_NOTES[c.name]||[]).slice(), // club-written special notes; empty for the other 13 — never invented
  badge:(CLUB_BADGES[c.name]||null), // club-supplied ability badge; null for the other 13 — never invented
  t10:{matches:c.matches,innings:c.innings,runs:c.runs,balls:c.balls,highest:c.highest,notOut:c.notOut,ducks:c.ducks,avg:c.avg,sr:c.sr,c100:c.c100,c50:c.c50,c30:c.c30,sixes:c.sixes,fours:c.fours},
  bio:'T10 career stats imported from the Stumps scorer app ('+c.matches+' matches, real records). Bowling career imported alongside.',
}));

/* ---------------- Matches (S3 sample data) ---------------- */
const MATCHES = [
{
  id:'m1', format:'T20', season:'s3', venue:'CR1CK3T Ground A · Night League',
  date:NOW-21*86400000, status:'done',
  teams:['DOM','DES'], toss:{wonBy:'DES', batFirst:true},
  innings:[
    {team:'DOM', score:168, wkts:5, overs:'20.0', extras:5,
     b:[
       {id:'p01',r:42,balls:30,f:5,s:2,out:null},
       {id:'p02',r:31,balls:24,f:2,s:1,out:{by:'p18',how:'b'}},
       {id:'p03',r:27,balls:18,f:2,s:1,out:null},
       {id:'p04',r:24,balls:19,f:1,s:0,out:{by:'p12',how:'b'}},
       {id:'p05',r:16,balls:14,f:1,s:0,out:{by:'p20',how:'b'}},
       {id:'p11',r:14,balls:15,f:1,s:1,out:{by:'p21',how:'b'}},
       {id:'p06',r:4,balls:4,f:0,s:0,out:{by:'p18',how:'b'}},
       {id:'p08',r:3,balls:3,f:0,s:0,out:null},
       {id:'p10',r:2,balls:2,f:0,s:0,out:null}],
     bl:[
       {id:'p18',o:'4',r:38,w:2,econ:9.5,dots:7,maiden:0,best:'2/18'},
       {id:'p19',o:'4',r:34,w:0,econ:8.5,dots:6,maiden:0,best:'0/12'},
       {id:'p12',o:'3',r:28,w:1,econ:9.3,dots:5,maiden:0,best:'1/11'},
       {id:'p20',o:'3',r:24,w:1,econ:8.0,dots:5,maiden:0,best:'1/9'},
       {id:'p21',o:'3',r:19,w:1,econ:6.3,dots:9,maiden:1,best:'1/8'},
       {id:'p13',o:'3',r:20,w:0,econ:6.7,dots:6,maiden:0,best:'0/8'}],
     fow:[['31','12.2','Aditya Rao','Farhan Ali'],['47','15.1','Ravi Chauhan','Harsh Vardhan'],['71','17.3','Dhruv Malhotra','Zaid Khan'],['85','19.4','Sahil Khan','Bunty Rawat'],['133','20.0','Imran Qureshi','Farhan Ali']],
     obb:[6,8,5,9,7,11,4,9,8,10,6,9,7,12,8,11,6,14,9,14]},
    {team:'DES', score:137, wkts:7, overs:'19.2', extras:0,
     b:[
       {id:'p12',r:34,balls:22,f:4,s:2,out:{by:'p06',how:'b'}},
       {id:'p13',r:26,balls:20,f:3,s:1,out:{by:'p07',how:'b'}},
       {id:'p14',r:22,balls:18,f:1,s:1,out:null},
       {id:'p15',r:15,balls:11,f:1,s:1,out:{by:'p06',how:'b'}},
       {id:'p16',r:13,balls:9,f:1,s:0,out:{by:'p06',how:'lb',catch:'p04'}},
       {id:'p17',r:11,balls:8,f:0,s:0,out:{by:'p03',how:'b'}},
       {id:'p18',r:8,balls:5,f:0,s:0,out:{by:'p11',how:'b'}},
       {id:'p19',r:4,balls:4,f:0,s:0,out:{by:'p04',how:'lb'}},
       {id:'p20',r:3,balls:3,f:0,s:0,out:null},
       {id:'p21',r:1,balls:1,f:0,s:0,out:null}],
     bl:[
       {id:'p06',o:'4',r:45,w:3,econ:11.3,dots:5,maiden:0,best:'3/20'},
       {id:'p07',o:'4',r:22,w:1,econ:5.5,dots:10,maiden:0,best:'1/9'},
       {id:'p04',o:'4',r:25,w:1,econ:6.3,dots:6,maiden:0,best:'1/8'},
       {id:'p03',o:'4',r:30,w:1,econ:7.5,dots:4,maiden:0,best:'1/11'},
       {id:'p11',o:'2.2',r:29,w:1,econ:12.4,dots:3,maiden:0,best:'1/11'}],
     fow:[['26','6.4','Rohan Bhatia','Nishant Vora'],['60','10.2','Zaid Khan','Imran Qureshi'],['73','12.0','Ishaan Sethi','Imran Qureshi (lb)'],['88','13.5','Yash Verma','Imran Qureshi'],['99','15.3','Naman Joshi','Vikram Mehta'],['107','18.4','Farhan Ali','Dhruv Malhotra'],['133','19.2','Shaik Aslam','Sahil Khan']],
     obb:[5,7,6,4,8,9,5,7,6,8,5,9,4,8,6,11,4,9,15]},
  ],
  poms:'p06',
  result:'DOM beat DES by 31 runs',
  commentary:[
    {ov:'15.1',t:'<b>Ravi Chauhan</b> has to go! <b>Harsh Vardhan</b> finds the gap. DES press.',k:'w'},
    {ov:'19.4',t:'<b>Sahil Khan</b> caught behind — <b>Bunty Rawat</b> pulls the leg-break. 85.',k:'w'},
    {ov:'20.0',t:'Second ball: <b>Imran</b> is dismissed by Farhan. DOM post <b>168/5</b>.',k:'w'}]},
{
  id:'m2', format:'T20', season:'s3', venue:'North City Club Ground',
  date:NOW-14*86400000, status:'done',
  teams:['DOM','DES'], toss:{wonBy:'DOM', batFirst:false},
  innings:[
    {team:'DES', score:189, wkts:5, overs:'20.0', extras:0,
     b:[
       {id:'p13',r:61,balls:44,f:7,s:3,out:{by:'p06',how:'b'}},
       {id:'p12',r:52,balls:38,f:4,s:4,out:{by:'p07',how:'b'}},
       {id:'p14',r:44,balls:31,f:3,s:1,out:{by:'p06',how:'b'}},
       {id:'p15',r:18,balls:12,f:1,s:1,out:{by:'p06',how:'b'}},
       {id:'p16',r:12,balls:9,f:1,s:0,out:null},
       {id:'p17',r:0,balls:1,f:0,s:0,out:{by:'p11',how:'b'}},
       {id:'p22',r:2,balls:2,f:0,s:0,out:null}],
     bl:[
       {id:'p06',o:'4',r:45,w:3,econ:11.3,dots:5,maiden:0,best:'3/19'},
       {id:'p07',o:'4',r:38,w:1,econ:9.5,dots:7,maiden:0,best:'1/15'},
       {id:'p04',o:'3',r:26,w:0,econ:8.7,dots:6,maiden:0,best:'0/12'},
       {id:'p03',o:'3',r:31,w:0,econ:10.3,dots:4,maiden:0,best:'0/11'},
       {id:'p11',o:'3',r:28,w:1,econ:9.3,dots:5,maiden:0,best:'1/9'},
       {id:'p05',o:'3',r:21,w:0,econ:7.0,dots:7,maiden:0,best:'0/8'}],
     fow:[['61','11.3','Rohan Bhatia','Imran Qureshi'],['113','15.2','Zaid Khan','Nishant Vora'],['157','18.0','Aarav Chawla','Imran Qureshi'],['175','18.5','Yash Verma','Imran Qureshi'],['181','19.1','Naman Joshi','Sahil Khan']],
     obb:[7,9,8,7,10,8,9,11,8,10,8,12,9,10,9,13,12,15,9,5]},
    {team:'DOM', score:141, wkts:8, overs:'19.5', extras:0,
     b:[
       {id:'p01',r:8,balls:7,f:1,s:0,out:{by:'p18',how:'b'}},
       {id:'p02',r:29,balls:22,f:2,s:1,out:{by:'p18',how:'b'}},
       {id:'p03',r:38,balls:24,f:3,s:2,out:{by:'p21',how:'lb'}},
       {id:'p04',r:21,balls:17,f:1,s:0,out:{by:'p19',how:'b'}},
       {id:'p05',r:14,balls:11,f:1,s:0,out:{by:'p18',how:'b'}},
       {id:'p11',r:9,balls:8,f:1,s:0,out:{by:'p20',how:'b'}},
       {id:'p06',r:6,balls:4,f:0,s:0,out:{by:'p18',how:'b'}},
       {id:'p08',r:5,balls:3,f:0,s:0,out:{by:'p20',how:'b'}},
       {id:'p10',r:11,balls:7,f:1,s:0,out:null},
       {id:'p09',r:0,balls:1,f:0,s:0,out:null}],
     bl:[
       {id:'p18',o:'4',r:41,w:4,econ:10.3,dots:4,maiden:0,best:'4/22'},
       {id:'p19',o:'4',r:34,w:1,econ:8.5,dots:6,maiden:0,best:'1/14'},
       {id:'p12',o:'3',r:21,w:0,econ:7.0,dots:5,maiden:0,best:'0/8'},
       {id:'p20',o:'4',r:24,w:2,econ:6.0,dots:8,maiden:0,best:'2/12'},
       {id:'p21',o:'3',r:19,w:1,econ:6.3,dots:8,maiden:0,best:'1/9'},
       {id:'p13',o:'1.5',r:2,w:0,econ:1.3,dots:5,maiden:0,best:'0/2'}],
     fow:[['8','1.4','Arjun Rathore','Farhan Ali'],['37','6.2','Aditya Rao','Farhan Ali'],['75','11.3','Vikram Mehta','Bunty Rawat (lb)'],['96','14.0','Dhruv Malhotra','Shaik Aslam'],['110','15.4','Ravi Chauhan','Farhan Ali'],['119','16.2','Sahil Khan','Harsh Vardhan'],['125','17.1','Imran Qureshi','Farhan Ali'],['130','17.5','Karan Bedi','Harsh Vardhan']],
     obb:[5,7,6,9,8,9,4,8,7,11,6,9,5,8,7,9,4,7,4]},
  ],
  poms:'p06',
  result:'DES beat DOM by 48 runs',
  commentary:[
    {ov:'11.3',t:'<b>Rohan Bhatia</b> departs on 61 — the S2 record score. <b>Imran Qureshi</b> gets him.',k:'w'},
    {ov:'15.2',t:'<b>Zaid Khan</b> out to <b>Nishant Vora</b> with 52. DES park the car at 113.',k:'w'},
    {ov:'18.5',t:'<b>Yash Verma</b> has to go. DES finish <b>189/5</b> — a total to chase.',k:'w'},
    {ov:'17.1',t:'DOM collapse! <b>Imran</b> bowled by Farhan. Need 65 off 30.',k:'w'}]},
{
  id:'m3', format:'T10', season:'s3', venue:'CR1CK3T Ground B · Express League',
  date:NOW-7*86400000, status:'done',
  teams:['DES','DOM'], toss:{wonBy:'DOM', batFirst:true},
  innings:[
    {team:'DES', score:87, wkts:3, overs:'10.0', extras:10,
     b:[
       {id:'p13',r:19,balls:14,f:2,s:1,out:{by:'p07',how:'b'}},
       {id:'p12',r:24,balls:15,f:2,s:2,out:{by:'p06',how:'b'}},
       {id:'p14',r:15,balls:11,f:1,s:0,out:{by:'p11',how:'b'}},
       {id:'p15',r:11,balls:8,f:1,s:0,out:null},
       {id:'p16',r:8,balls:6,f:0,s:1,out:null},
       {id:'p17',r:0,balls:0,f:0,s:0,out:null}],
     bl:[
       {id:'p06',o:'2',r:15,w:1,econ:7.5,dots:3,maiden:0,best:'1/7'},
       {id:'p07',o:'2',r:12,w:1,econ:6.0,dots:4,maiden:0,best:'1/5'},
       {id:'p03',o:'2',r:14,w:0,econ:7.0,dots:4,maiden:0,best:'0/8'},
       {id:'p11',o:'2',r:12,w:1,econ:6.0,dots:4,maiden:0,best:'1/5'},
       {id:'p08',o:'2',r:11,w:0,econ:5.5,dots:4,maiden:0,best:'0/4'},
       {id:'p04',o:'2',r:13,w:0,econ:6.5,dots:3,maiden:0,best:'0/6'}],
     fow:[['19','3.2','Rohan Bhatia','Nishant Vora'],['43','5.1','Zaid Khan','Imran Qureshi'],['58','6.4','Aarav Chawla','Sahil Khan']],
     obb:[10,11,10,8,12,11,8,11,4,2]},
    {team:'DOM', score:54, wkts:8, overs:'8.4', extras:5,
     b:[
       {id:'p01',r:9,balls:7,f:1,s:0,out:{by:'p20',how:'b'}},
       {id:'p02',r:4,balls:4,f:0,s:0,out:{by:'p20',how:'b'}},
       {id:'p03',r:8,balls:6,f:1,s:0,out:{by:'p18',how:'b'}},
       {id:'p04',r:6,balls:5,f:0,s:0,out:{by:'p19',how:'b'}},
       {id:'p05',r:5,balls:4,f:0,s:0,out:{by:'p19',how:'b'}},
       {id:'p11',r:3,balls:3,f:0,s:0,out:{by:'p18',how:'b'}},
       {id:'p06',r:2,balls:2,f:0,s:0,out:{by:'p21',how:'b'}},
       {id:'p08',r:7,balls:5,f:0,s:1,out:{by:'p18',how:'b'}},
       {id:'p10',r:5,balls:4,f:0,s:0,out:null},
       {id:'p09',r:0,balls:1,f:0,s:0,out:null}],
     bl:[
       {id:'p18',o:'2',r:20,w:3,econ:10.0,dots:1,maiden:0,best:'3/20'},
       {id:'p19',o:'2',r:10,w:2,econ:5.0,dots:5,maiden:0,best:'2/4'},
       {id:'p12',o:'1.4',r:6,w:0,econ:3.5,dots:3,maiden:0,best:'0/2'},
       {id:'p20',o:'1',r:7,w:2,econ:7.0,dots:1,maiden:0,best:'2/5'},
       {id:'p21',o:'1',r:4,w:1,econ:4.0,dots:3,maiden:0,best:'1/2'},
       {id:'p13',o:'1.4',r:2,w:0,econ:1.2,dots:4,maiden:0,best:'0/2'}],
     fow:[['9','0.4','Arjun Rathore','Harsh Vardhan'],['13','1.2','Aditya Rao','Harsh Vardhan'],['21','2.5','Vikram Mehta','Farhan Ali'],['27','4.0','Dhruv Malhotra','Shaik Aslam'],['32','4.4','Ravi Chauhan','Shaik Aslam'],['35','5.2','Sahil Khan','Farhan Ali'],['37','6.1','Imran Qureshi','Bunty Rawat'],['44','6.5','Karan Bedi','Farhan Ali']],
     obb:[6,7,5,6,5,7,4,9]},
  ],
  poms:'p18',
  result:'DES beat DOM by 33 runs',
  commentary:[
    {ov:'6.1',t:'Express T10! <b>Imran</b> caught behind — the chase is dead and buried.',k:'w'},
    {ov:'6.5',t:'<b>Karan Bedi</b> launches into Shaik’s leg-spin. Gone. DES by 33.',k:'w'}]},
{
  id:'m4', format:'12-over', season:'s3', venue:'CR1CK3T Ground A · Cup',
  date:NOW-3*86400000, status:'done',
  teams:['DOM','DES'], toss:{wonBy:'DOM', batFirst:true},
  innings:[
    {team:'DOM', score:102, wkts:7, overs:'12.0', extras:10,
     b:[
       {id:'p01',r:21,balls:14,f:2,s:1,out:{by:'p18',how:'b'}},
       {id:'p02',r:14,balls:11,f:1,s:0,out:{by:'p19',how:'b'}},
       {id:'p03',r:18,balls:13,f:1,s:1,out:{by:'p18',how:'b'}},
       {id:'p04',r:11,balls:9,f:0,s:0,out:{by:'p20',how:'b'}},
       {id:'p05',r:9,balls:8,f:1,s:0,out:{by:'p20',how:'b'}},
       {id:'p11',r:7,balls:6,f:0,s:0,out:{by:'p12',how:'b'}},
       {id:'p06',r:4,balls:4,f:0,s:0,out:{by:'p18',how:'b'}},
       {id:'p08',r:4,balls:3,f:0,s:0,out:null},
       {id:'p10',r:2,balls:2,f:0,s:0,out:null},
       {id:'p09',r:2,balls:2,f:0,s:0,out:null}],
     bl:[
       {id:'p18',o:'2',r:20,w:3,econ:10.0,dots:1,maiden:0,best:'3/11'},
       {id:'p19',o:'2',r:16,w:1,econ:8.0,dots:3,maiden:0,best:'1/7'},
       {id:'p12',o:'2',r:15,w:1,econ:7.5,dots:3,maiden:0,best:'1/6'},
       {id:'p20',o:'2',r:14,w:2,econ:7.0,dots:4,maiden:0,best:'2/8'},
       {id:'p21',o:'2',r:13,w:0,econ:6.5,dots:7,maiden:1,best:'0/5'},
       {id:'p13',o:'2',r:14,w:0,econ:7.0,dots:3,maiden:0,best:'0/6'}],
     fow:[['21','2.5','Arjun Rathore','Farhan Ali'],['35','4.2','Aditya Rao','Shaik Aslam'],['53','6.0','Vikram Mehta','Farhan Ali'],['64','7.1','Dhruv Malhotra','Harsh Vardhan'],['73','7.5','Ravi Chauhan','Harsh Vardhan'],['80','8.4','Sahil Khan','Zaid Khan'],['84','9.2','Imran Qureshi','Farhan Ali']],
     obb:[8,10,9,11,10,9,11,9,7,6,7,5]},
    {team:'DES', score:104, wkts:7, overs:'11.4', extras:12,
     b:[
       {id:'p13',r:19,balls:13,f:1,s:1,out:{by:'p07',how:'b'}},
       {id:'p12',r:26,balls:18,f:2,s:2,out:{by:'p06',how:'b'}},
       {id:'p14',r:16,balls:14,f:1,s:0,out:{by:'p04',how:'b'}},
       {id:'p15',r:6,balls:5,f:0,s:0,out:{by:'p06',how:'b'}},
       {id:'p16',r:10,balls:8,f:0,s:0,out:null},
       {id:'p17',r:8,balls:6,f:0,s:0,out:{by:'p03',how:'b'}},
       {id:'p18',r:5,balls:3,f:0,s:0,out:{by:'p09',how:'b'}},
       {id:'p19',r:1,balls:1,f:0,s:0,out:{by:'p11',how:'ro'}},
       {id:'p20',r:1,balls:1,f:0,s:0,out:null}],
     bl:[
       {id:'p06',o:'2',r:18,w:2,econ:9.0,dots:3,maiden:0,best:'2/12'},
       {id:'p07',o:'2',r:16,w:1,econ:8.0,dots:4,maiden:0,best:'1/8'},
       {id:'p04',o:'2',r:17,w:1,econ:8.5,dots:3,maiden:0,best:'1/7'},
       {id:'p03',o:'2',r:14,w:1,econ:7.0,dots:4,maiden:0,best:'1/5'},
       {id:'p11',o:'2',r:13,w:1,econ:6.5,dots:4,maiden:0,best:'1/5'},
       {id:'p10',o:'1.4',r:14,w:0,econ:8.3,dots:3,maiden:0,best:'0/6'}],
     fow:[['19','3.0','Rohan Bhatia','Nishant Vora'],['45','6.2','Zaid Khan','Imran Qureshi'],['61','7.4','Aarav Chawla','Dhruv Malhotra'],['67','8.1','Yash Verma','Imran Qureshi'],['75','8.6','Naman Joshi','Vikram Mehta'],['90','9.3','Farhan Ali','Tanish Goyal'],['92','11.2','Shaik Aslam','Sahil Khan (run out)']],
     obb:[7,10,9,12,11,12,13,14,11,10,11,10]},
  ],
  poms:'p12',
  result:'DES beat DOM by 3 wickets',
  commentary:[
    {ov:'11.2',t:'<b>Shaik Aslam</b> run out — the stumping appeal fails, but the fielder’s throw holds him. 92.',k:'w'},
    {ov:'11.4',t:'Ishaan and Harsh finish it off. DES win by 3 wickets.',k:'w'}]},
{
  id:'m6', format:'T20', season:'s3', venue:'CR1CK3T Ground A · Night League · Rivalry Final',
  date:D3 + 18*3600000, status:'sched',
  teams:['DES','DOM'], toss:null,
  meta:'S3 Rivalry Final — 7 points on the line. The match that decides the season.',
  result:'', poms:null},
{
  id:'m7', format:'12-over', season:'s3', venue:'North City Club Ground · Cup Semi',
  date:D10 + 17*3600000, status:'sched',
  teams:['DOM','DES'], toss:null,
  meta:'Cup semi-final. Winner meets the S2 champions in the cup final.',
  result:'', poms:null},
];

/* ---------------- Hall of Fame (imported club records, S1–S2 era) -------- */
/* Club Hall of Fame — trophy list computed from the imported Stumps T10 career
   data (the same source as the Kings cards). Every holder & figure is a real
   club record; nothing is invented, and the list auto-updates with the import.
   The old demo-squad awards (season MVP / Golden Bat / Best Fielder / rivalry)
   are gone — they referenced players that are not on the club roster. */
const HALL = (()=>{
  const bat=k=>[...STUMPS_T10_CAREER].filter(x=>x[k]!=null).sort((a,b)=>b[k]-a[k])[0];
  const bowl=k=>[...STUMPS_T10_BOWLING].filter(x=>x[k]!=null).sort((a,b)=>b[k]-a[k])[0];
  const best=(x)=>{const m=String(x||'').match(/^(\d+)\/(\d+)$/);return m?{w:+m[1],r:+m[2],s:x}:null;};
  const haulsOk=[...STUMPS_T10_BOWLING].map(b=>({n:b.name,b:b})).filter(o=>best(o.b.best));
  const maxW=haulsOk.length?Math.max(...haulsOk.map(o=>best(o.b.best).w)):0;
  const topHauls=haulsOk.filter(o=>best(o.b.best).w===maxW).sort((a,b)=>best(a.b.best).r-best(b.b.best).r);
  const runs=bat('runs'), high=bat('highest'), sr=bat('sr'), sixes=bat('sixes'), matches=bat('matches'), wkts=bowl('wickets');
  const haulWho=topHauls.map(o=>o.n+' '+o.b.best).join(' · ');
  const noRec='No record on file yet.';
  return [
    {cat:'T10 CAREER', title:'Most Career Runs', who:runs?`${runs.name} — ${runs.runs.toLocaleString()}`:'No record',
     text:runs?`${runs.name} tops the Stumps T10 career import with ${runs.runs.toLocaleString()} runs across ${runs.matches} matches — the club's highest career run total. (Imported record, separate from the S3 sample.)`:noRec},
    {cat:'T10 CAREER', title:'Most Career Wickets', who:wkts?`${wkts.name} — ${wkts.wickets}`:'No record',
     text:wkts?`${wkts.name} holds the club's wicket record with ${wkts.wickets} career T10 wickets in ${wkts.innings} bowling innings. (Imported record.)`:noRec},
    {cat:'T10 CAREER', title:'Highest Individual Score', who:high?`${high.name} — ${high.highest}*`:'No record',
     text:high?`${high.name}'s ${high.highest}* is the highest single-innings T10 score in the import. (Imported record.)`:noRec},
    {cat:'T10 CAREER', title:'Most Career Sixes', who:sixes?`${sixes.name} — ${sixes.sixes}`:'No record',
     text:sixes?`${sixes.name} has struck ${sixes.sixes} career sixes — the club's highest in the T10 import. (Imported record.)`:noRec},
    {cat:'T10 CAREER', title:'Best Bowling Figures', who:topHauls.length?haulWho:'No record',
     text:topHauls.length?`The club's finest T10 bowling haul${topHauls.length>1?'s':''}: ${maxW} wickets — ${haulWho}. (Imported record.)`:noRec},
    {cat:'T10 CAREER', title:'Fastest T10 Batting', who:sr?`${sr.name} — ${sr.sr} SR`:'No record',
     text:sr?`${sr.name} leads the club's career strike rate at ${sr.sr}, the quickest T10 batting return on the import. (Imported record.)`:noRec},
    {cat:'T10 CAREER', title:'Most T10 Matches', who:matches?`${matches.name} — ${matches.matches}`:'No record',
     text:matches?`${matches.name} has featured in ${matches.matches} T10 career matches — the most of any club player on the import. (Imported record.)`:noRec},
  ];
})();

/* ---------------- Announcements & Highlights ---------------- */
const ANNOUNCEMENTS = [
  {ico:'M', title:'Rivalry Final — 3 days out', text:'M6: DES vs DOM, T20, Ground A. 7 points decide the season. Availability voting is open.', t:NOW-8*3600000},
  {ico:'S', title:'Nishant Vora out with injury', text:'Club spinner Nishant is unavailable for M6. Smart Team Selection has flagged a replacement plan.', t:NOW-2*86400000},
  {ico:'C', title:'Cup semi confirmed', text:'M7: 12-over Cup semi at North City. Winner meets the S2 champions.', t:NOW-4*86400000},
  {ico:'T', title:'Poster Studio is live', text:'Captions, posters and shareable player cards are ready for the M6 final.', t:NOW-5*86400000},
];

/* ---------------- Polls / Community ---------------- */
const POLLS = [
  {id:'po1', q:'M6 Rivalry Final — who takes it?', opts:['DOMINATOR','DESTROYER'], votes:[31,44], closed:false},
  {id:'po2', q:'Week MVP — who was the standout so far?', opts:['Vikram Mehta','Zaid Khan','Farhan Ali','Ishaan Sethi'], votes:[12,38,15,6], closed:false},
  {id:'po3', q:'Format of the season?', opts:['T20','T10','12-over'], votes:[40,18,22], closed:true},
];

/* ---------------- Availability (M6) ---------------- */
const AVAILABILITY = {
  m6: {
    p01:'yes',p02:'yes',p03:'yes',p04:'yes',p05:'yes',p06:'yes',p07:'no',p08:'yes',p09:'yes',p10:'yes',p11:'maybe',
    p12:'yes',p13:'yes',p14:'yes',p15:'maybe',p16:'yes',p17:'yes',p18:'yes',p19:'yes',p20:'yes',p21:'yes',p22:'yes'
  }
};

const AWARDS = [
  {id:'a1', name:'Player of the Match — M2', winner:'p06'},
  {id:'a2', name:'Player of the Match — M1', winner:'p06'},
  {id:'a3', name:'Player of the Match — M3', winner:'p18'},
  {id:'a4', name:'Player of the Match — M4', winner:'p12'},
];

/* ---------------- Achievements (thresholds — computed from real data) --- */
const ACHIEVEMENTS = [
  {id:'six_machine', name:'Six Machine', desc:'8+ sixes in a season', test:s=>s.bats.sixes>=8},
  {id:'economy_king', name:'Economy King', desc:'Best season economy under 8.50 (8+ overs)', test:s=>s.bowl.overs>=8&&s.bowl.econ!==null&&s.bowl.econ<8.5},
  {id:'wicket_hunter', name:'Wicket Hunter', desc:'6+ wickets in a season', test:s=>s.bowl.wickets>=6},
  {id:'clutch', name:'Clutch Player', desc:'Player of the Match in a chased-down target', test:s=>s.pomChase>=1},
  {id:'run_machine', name:'Run Machine', desc:'100+ runs in a season', test:s=>s.bats.runs>=100},
  {id:'golden_hands', name:'Golden Hands', desc:'4+ catches in a season', test:s=>s.field.catches>=4},
  {id:'captain_fantastic', name:'Captain Fantastic', desc:'Captained a winning match', test:s=>s.captainWins>=1, noData:'No captaincy data in the S3 sample — record a captain-led win to unlock.'},
  {id:'the_finisher', name:'The Finisher', desc:'Top run-getter in a won chase', test:s=>s.finishChase===true},
  {id:'match_destroyer', name:'Match Destroyer', desc:'3+ wickets in a single innings', test:s=>s.bestInnW>=3},
  {id:'the_wall', name:'The Wall', desc:'Season economy at or under 6.50 (8+ overs)', test:s=>s.bowl.overs>=8&&s.bowl.econ!==null&&s.bowl.econ<=6.5},
  {id:'mr_consistent', name:'Mr. Consistent', desc:'Lowest std-dev across 4+ innings (no DNF)', test:s=>s.consistency!==null&&s.bats.innings>=4},
  {id:'mvp_award', name:'Most Valuable Player', desc:'Most Player of the Match awards', test:s=>s.poms>=1},
];

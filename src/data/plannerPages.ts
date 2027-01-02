/**
 * The words around each planner on /tools/<id>/: how to measure, how the
 * answer is worked out, and where the numbers come from.
 *
 * The quick-answer tables hold no figures of their own. Every cell comes out of
 * the planner, in both units, so a table can never disagree with the tool.
 *
 * Sources are pages that were opened and read, with what they say. Anything
 * without a source here is a rule of thumb and is called one.
 */
import { planners } from '../planners/index.ts';
import type { Planner, Preset, Result, Values } from '../planners/types.ts';
import { len, rule, type Unit } from '../planners/units.ts';

type Cell = (values: Values, result: Result, unit: Unit, planner: Planner) => string;

export interface QuickTable {
  caption: string;
  /** What stays the same in every row. */
  note?: string;
  head: string[];
  rows: Preset[];
  cells: Cell[];
}

export interface Source {
  label: string;
  url: string;
  says: string;
}

/** What every page under /tools/ has. */
export interface ToolPage {
  title: string;
  description: string;
  /** One line for the cards on /tools/ and the homepage. */
  blurb: string;
  lede: string;
  /** Planners with the same one are linked to each other. */
  group: 'Rooms' | 'Furniture' | 'Walls and windows' | 'Storage';
  measure: string[];
  method: Array<[rule: string, why: string]>;
  sources: Source[];
  /** Posts to read next. */
  guides: string[];
}
export interface PlannerPage extends ToolPage {
  tables: QuickTable[];
}

const n = (values: Values, id: string) => Number(values[id]);
const field = (id: string): Cell => (values, _result, unit) => len(n(values, id), unit);
const stat = (index: number): Cell => (_values, result) => result.stats[index].value;
/** The same sizes with one answer changed, for a table that compares choices. */
const withChoice = (change: Values, index: number): Cell => (values, _result, unit, planner) => planner.calc({ ...values, ...change }, unit).stats[index].value;

/** The one planner that is a whole room instead of one question. */
export const ROOM = 'room-planner';
export const roomPage: ToolPage = {
  title: 'Free Room Planner: Will It All Fit?',
  description: 'Set the size of your room and drag the furniture in. The plan shows where you can walk and warns about blocked doors, stuck drawers and tight gaps.',
  blurb: 'Drag furniture around your own room and see what blocks a door, a drawer or the way through.',
  lede: 'Set the size of your room and drag the furniture in. The plan shows where you can still walk, and says so when a door hits the bed, a drawer cannot open or a gap is too narrow.',
  group: 'Rooms',
  measure: [
    'Measure from wall to wall at the floor, both ways. Do it in two places each way and use the smaller number, because old rooms are rarely square.',
    'Measure the door and how far it is from the nearest corner. Look which way it opens and where the hinges are.',
    'Measure furniture at its widest point: the arms of the sofa, the headboard, the handle on the oven.',
    'For a radiator, a chimney or a pillar, add any piece from the list and give it the right size.',
  ],
  method: [
    ['Green is where you can walk', 'Everywhere you can get to from the door with 60 cm (24 in) of width, which is enough to pass between furniture. If the only way to a piece is 50 cm (20 in) wide, the plan says you would turn sideways.'],
    ['Room to use each piece', '90 cm (36 in) in front of a dresser, a wardrobe, a refrigerator or a stove, 75 cm (30 in) behind a desk, and 60 cm (24 in) in front of a bookcase. Beside a bed it looks for 45 cm (18 in), on both sides if two people sleep in it. These are rules of thumb.'],
    ['The whole swing of the door', 'A door needs the quarter circle it moves through, not only the place where it ends up. Anything inside that quarter circle gets a warning.'],
    ['Light from the window', 'A wardrobe or a bookcase in front of the window gets a warning. A bed or a desk does not.'],
    ['More room for a wheelchair', 'The US ADA Standards ask for a clear width of at least 36 inches (91.5 cm). They are written for public buildings, but they show what a wheelchair needs. Look for that number next to “Narrowest way through”.'],
    ['What it cannot see', 'The height of the ceiling, outlets, and the way in. Measure the front door, the hall and the turn on the stairs before you buy something large. Anything tall also has to be fixed to the wall.'],
  ],
  sources: [
    { label: 'US Access Board: ADA Standards, 403.5.1', url: 'https://www.access-board.gov/ada/', says: 'a minimum clear width of 36 inches (915 mm) for walking surfaces' },
    { label: 'Anchor It!', url: 'https://www.anchorit.gov/', says: 'anchor furniture with drawers, doors and shelves to prevent tip-over injuries' },
  ],
  guides: ['how-to-arrange-furniture-in-a-small-room', 'small-studio-apartment-ideas', 'small-apartment-living-room-ideas', 'guest-bedroom-office-combo'],
};

/** Ready-made rooms shown on the room planner's page, with what makes each one work. */
export const SAMPLE_ROOMS = [
  {
    id: 'bedroom',
    title: 'Bedroom, 3 × 3.6 m (10 × 12 ft)',
    why: 'The bed stands in the middle of its wall, so both sides get 70 cm (30 in). The dresser is at the foot, away from the door, with 115 cm (46 in) in front of it: enough to pull a drawer out and stand behind it.',
  },
  {
    id: 'kids',
    title: 'Kid’s room, 2.4 × 3 m (8 × 10 ft)',
    why: 'The bed goes into the corner and the desk takes the window. With the chair pushed in, about 150 × 150 cm (58 × 60 in) of floor stays open to play on.',
  },
  {
    id: 'living',
    title: 'Living room, 3.6 × 4.2 m (12 × 14 ft)',
    why: 'The sofa stands 95 cm (37 in) off the wall, so people coming in walk behind it and not past the TV. The coffee table is 43 cm (17 in) from the seat: room for knees, and still within reach.',
  },
];

export const plannerPages: Record<string, PlannerPage> = {
  'desk-fit': {
    title: 'Will a Desk Fit? Free Planner for Small Rooms',
    description: 'Type in your free wall and the floor in front of it. See the largest desk that fits, drawn to scale, with room left to push the chair back.',
    blurb: 'The largest desk your wall takes, with room to push the chair back.',
    lede: 'Two measurements decide it: the free wall, and the floor from that wall to whatever is behind your chair.',
    group: 'Furniture',
    measure: [
      'Measure the wall at the floor, at desk height and at eye level. A baseboard, a window sill or a door frame can take a little off, and the smallest number is the one that counts.',
      'Measure straight out from the wall to the bed, the sofa or the opposite wall. That is the depth.',
      'Open every door and drawer near the spot. If one swings into it, measure to the edge of the swing.',
    ],
    method: [
      ['At least 75 cm (30 in) wide, or 120 cm (48 in) for two screens', 'Two 24-inch screens side by side are about 108 cm (43 in) wide before the gap between them.'],
      ['60 cm (24 in) deep for a screen on its own stand', 'Canada’s center for occupational health puts a screen 40 to 74 cm from your eyes. On a 60 cm desk, a screen near the back edge lands inside that range. A laptop, or a screen on an arm, manages with less.'],
      ['75 cm (30 in) behind the desk', 'Enough to push the chair back and stand up. If people walk behind you, the planner keeps 110 cm (44 in): about 50 cm for someone seated and 60 cm to get past. Both are rules of thumb.'],
      ['Always rounded down', 'To 5 cm or a whole inch, so the answer is never wider than your wall.'],
    ],
    tables: [
      {
        caption: 'Deepest desk for the floor you have',
        note: 'For a wall 120 cm (48 in) wide and one screen, with nobody walking behind the chair.',
        head: ['Wall to whatever is behind you', 'Deepest desk', 'What works on it'],
        rows: [[115, 46], [120, 48], [130, 52], [135, 54], [150, 60], [155, 62]].map(([cm, inch]) => ({ depth: [cm, inch] })),
        cells: [
          field('depth'),
          (_v, r, unit) => (r.plan.ok ? len(r.plan.d, unit) : 'none'),
          (_v, r, unit) => !r.plan.ok
            ? 'A fold-down wall desk'
            : r.plan.d >= rule(60, 24, unit) - 0.1 ? 'A screen on its own stand' : r.plan.d >= rule(50, 20, unit) - 0.1 ? 'A laptop, or a screen on an arm' : 'A screen on an arm',
        ],
      },
    ],
    sources: [
      { label: 'Canadian Centre for Occupational Health and Safety: positioning the monitor', url: 'https://www.ccohs.ca/oshanswers/ergonomics/office/monitor_positioning.html', says: 'a screen 40 to 74 cm from your eyes, with an arm’s length as a good estimate' },
      { label: 'Western University: office ergonomics tips', url: 'https://www.uwo.ca/hr/safety/well_being/ergonomics/office/tips.html', says: 'the same range, 16 to 30 in' },
    ],
    guides: ['small-home-office-ideas', 'guest-bedroom-office-combo', 'home-office-lighting-ideas'],
  },

  'hallway-table': {
    title: 'What Fits in a Narrow Hallway? Free Planner',
    description: 'Type in the width of your hall. See how deep a console, shoe cabinet or bench can be while people, a stroller or a wheelchair still get past.',
    blurb: 'How deep a console or shoe cabinet can be before people turn sideways.',
    lede: 'Hall furniture is a question of depth. This works out how deep a piece can be before people have to turn sideways to get past it.',
    group: 'Furniture',
    measure: [
      'Measure from baseboard to baseboard, not from wall to wall, at the narrowest point. A radiator counts as the wall.',
      'Open every door along the hall. Furniture has to stay out of the swing.',
      'If a stroller, a bike or a wheelchair comes through, choose that option. Wheels need a wider path than a person does.',
    ],
    method: [
      ['75 cm (30 in) for people, 90 cm (36 in) in comfort', 'The first is one person with a bag. The second is one person with shopping in both hands. These two are rules of thumb.'],
      ['91.5 cm (36 in) for wheels', 'This is the minimum width of an accessible route in the US ADA Standards. They are written for public buildings, not for homes, but they show what a wheelchair needs.'],
      ['Depths are typical, not exact', 'A slim console is about 25 cm (10 in) deep and a standard one about 35 cm (14 in). Check the product page, and remember that handles and table edges stick out.'],
      ['Anything tall is fixed to the wall', 'Anchor It!, the US campaign on falling furniture, asks for every piece with drawers, doors or shelves to be anchored. In a hall, people brush past it every day.'],
    ],
    tables: [
      {
        caption: 'How deep hall furniture can be',
        head: ['Hall width', 'Deepest piece', 'More comfortable', 'With a stroller or wheelchair'],
        rows: [[90, 36], [100, 40], [110, 44], [120, 48], [130, 52], [150, 60]].map(([cm, inch]) => ({ hall: [cm, inch] })),
        cells: [field('hall'), stat(0), stat(1), withChoice({ use: 'wheels' }, 0)],
      },
    ],
    sources: [
      { label: 'US Access Board: ADA Standards, 403.5.1', url: 'https://www.access-board.gov/ada/', says: 'a minimum clear width of 36 inches (915 mm) for walking surfaces' },
      { label: 'Anchor It!', url: 'https://www.anchorit.gov/', says: 'anchor furniture with drawers, doors and shelves to prevent tip-over injuries' },
    ],
    guides: ['narrow-hallway-decor-ideas', 'entryway-table-decor-ideas', 'entryway-bench-ideas', 'shoe-storage-small-entryway'],
  },

  'picture-height': {
    title: 'How High to Hang a Picture: Nail Height Planner',
    description: 'Type in your sofa, bed or table and the size of the frame. Get the height of the nail from the floor, and the spacing for two or three frames.',
    blurb: 'Where the nail goes, for one frame or three, above a sofa, bed or table.',
    lede: 'The number you need is not the height of the picture. It is the height of the nail, and that depends on where the hook sits on the back of the frame.',
    group: 'Walls and windows',
    measure: [
      'Measure the furniture from the floor to its highest point: the top of the sofa back, the headboard or the tabletop.',
      'Measure the outside of the frame, width and height.',
      'Pull the wire up tight, as if it were hanging. Measure from the top edge of the frame down to the wire. With a sawtooth hanger, measure down to the teeth.',
    ],
    method: [
      ['The bottom edge sits 20 cm (8 in) above the furniture', 'Close enough for the two to read as one group. Anything from 15 to 25 cm (6 to 10 in) works.'],
      ['With nothing underneath, the middle sits at 145 cm (57 in)', 'The McMaster Museum of Art gives 54 to 56 in as the gallery standard and says it is meant for people standing up. At home it suggests going by the furniture, which is what this planner does first.'],
      ['About two thirds of the width of the furniture', 'A rule of thumb, like the gap above the furniture. The planner speaks up when the group is under half the width, or wider than the furniture.'],
      ['Then the sum', 'Height of the furniture, plus the gap, plus the height of the frame, minus the drop to the hook.'],
    ],
    tables: [
      {
        caption: 'Nail height for common cases',
        note: 'With the hook 5 cm (2 in) below the top of the frame.',
        head: ['Hung over', 'Height of the frame', 'Nail, from the floor'],
        rows: [
          { over: 'sofa', fh: [85, 34], n: '1', h: [50, 20] },
          { over: 'sofa', fh: [85, 34], n: '1', h: [70, 28] },
          { over: 'sofa', fh: [85, 34], n: '1', h: [100, 40] },
          { over: 'bed', fh: [110, 44], n: '1', h: [50, 20] },
          { over: 'bed', fh: [110, 44], n: '1', h: [70, 28] },
          { over: 'table', fh: [76, 30], n: '1', h: [70, 28] },
          { over: 'table', fh: [76, 30], n: '1', h: [90, 36] },
          { over: 'none', n: '1', h: [70, 28] },
        ],
        cells: [
          (v, _r, unit) => (v.over === 'none' ? 'Nothing' : `A ${v.over}, ${len(n(v, 'fh'), unit)} high`),
          field('h'),
          stat(0),
        ],
      },
    ],
    sources: [
      { label: 'McMaster Museum of Art: hanging artwork at home', url: 'https://museum.mcmaster.ca/preptip1/', says: 'a gallery standard of 54 to 56 in for standing viewers, and placing art in relation to furniture at home' },
    ],
    guides: ['entryway-table-decor-ideas', 'small-bedroom-ideas-that-look-expensive', 'how-high-to-hang-art', 'what-to-put-on-an-empty-wall'],
  },

  'storage-box-fit': {
    title: 'How Many Storage Boxes Fit? Free Planner',
    description: 'Under the bed, in a cabinet or on a shelf: type in the space and the box to see how many fit, which way round, and if they come out again.',
    blurb: 'How many boxes go under the bed or in the cabinet, and whether they come out.',
    lede: 'Boxes get sent back for three reasons: the lowest point is lower than you think, the door is narrower than the cabinet, or there is no floor to pull the box out onto. This checks all three.',
    group: 'Storage',
    measure: [
      'Find the lowest point of the space: a bed rail, a hinge, a drain pipe. Measure the height there.',
      'For a cabinet, measure the door opening as well as the inside. The frame and the hinges make it smaller.',
      'Use the outside size of the box with its lid on. Labels often give the volume or the inside size instead.',
      'Under a bed, measure the clear floor on the side you would pull from.',
    ],
    method: [
      ['A little air above the box', 'About 2 cm (1 in) under a bed, for carpet, wheels and slats that sag, and about the same in a cabinet so the box lifts over the front lip. That is a rule of thumb: an uneven floor needs more.'],
      ['Both ways round', 'The planner tries the box with its short side and its long side facing you and keeps whichever fits more. On a tie it takes the one with nothing hidden behind.'],
      ['Room to pull it out', 'If the clear floor is shorter than the box, you can reach the front of the box but not the back. The planner says so.'],
      ['Capacity is the outside of the boxes', 'The walls and the lid take some of it, so what goes inside is a little less.'],
    ],
    tables: [
      {
        caption: 'Boxes of 40 × 60 cm (16 × 24 in) under a bed',
        note: 'In one row, with 70 cm (28 in) from front to back.',
        head: ['Between the legs', 'Boxes', 'Which way round'],
        rows: [[90, 36], [100, 40], [120, 48], [140, 56], [160, 64], [180, 72], [200, 80]].map(([cm, inch]) => ({ sw: [cm, inch] })),
        cells: [field('sw'), stat(0), (_v, r) => r.stats[0].note ?? '']
      },
    ],
    sources: [],
    guides: ['small-bedroom-storage-ideas', 'small-kitchen-organization-ideas', 'small-bathroom-organization-ideas', 'under-sink-bathroom-organization-ideas'],
  },

  'curtain-size': {
    title: 'Curtain Size Calculator: Rod Height, Width and Length',
    description: 'Measure the window and get the rod height, the rod width and the panel size, matched to lengths that shops sell so you can skip the hemming.',
    blurb: 'Rod height, rod width and a panel length that needs no hemming.',
    lede: 'This looks for the rod height that makes a ready-made panel stop just above the floor, so nothing needs hemming.',
    group: 'Walls and windows',
    measure: [
      'Measure the window with its frame, not the glass.',
      'Measure from the floor to the top of the frame, and from the floor to the ceiling. Do it at both sides of the window, because floors are rarely level.',
      'Look at what is beside the window. A radiator, a shelf or a corner can stop the rod going 20 cm (8 in) past the frame.',
    ],
    method: [
      ['The rod goes 20 cm (8 in) past the frame on each side', 'Open curtains then hang against the wall and leave the glass clear.'],
      ['About 12 cm (5 in) above the frame, or just under the ceiling', 'If less than 30 cm (12 in) of wall is left above the window, the rod goes up to the ceiling. Within that, it moves a little to suit a length that shops sell.'],
      ['Fabric twice as wide as the rod', 'So each of two panels is as wide as the rod. Flat curtains use one and a half times, full ones two and a half.'],
      ['1 cm (½ in) off the floor', 'High enough not to drag, low enough to look as if it touches. All four are rules of thumb.'],
    ],
    tables: [
      {
        caption: 'Rod and panel widths',
        note: 'For curtains of normal fullness. Panel width is measured flat, before gathering.',
        head: ['Window, with the frame', 'Rod', 'Each of two panels, at least'],
        rows: [[60, 24], [90, 36], [120, 48], [150, 60], [180, 72], [240, 96]].map(([cm, inch]) => ({ ww: [cm, inch] })),
        cells: [field('ww'), stat(0), stat(2)],
      },
    ],
    sources: [
      { label: 'US Consumer Product Safety Commission: Go Cordless', url: 'https://www.cpsc.gov/gocordless', says: 'choose cordless window coverings where there are children, and keep cribs, beds and furniture away from windows' },
    ],
    guides: ['small-bedroom-makeover-ideas', 'how-high-to-hang-curtains', 'apartment-decor-ideas-budget', 'how-to-make-a-bedroom-look-bigger'],
  },

  'rug-size': {
    title: 'What Size Rug Do I Need? Living Room and Bedroom Planner',
    description: 'Type in your sofa or bed and the size of the room. See which standard rug fits, where it goes, and how much bare floor is left around it.',
    blurb: 'The standard rug that suits your sofa or bed and still fits the room.',
    lede: 'A rug has to be big enough for the furniture and small enough for the room. This checks both against the sizes that shops sell.',
    group: 'Furniture',
    measure: [
      'Measure the sofa from arm to arm. For a bed, the size name is enough.',
      'Measure the room along the wall behind the sofa or headboard, then straight out from that wall.',
      'If a door opens over the rug, measure the gap under the door. A thick pile can stop it.',
    ],
    method: [
      ['Living room: the front legs stand on it', 'The rug starts 25 cm (10 in) under the front of the sofa and runs past the coffee table. At each end it should be at least 15 cm (6 in) wider than the sofa.'],
      ['Bedroom: under the lower two thirds', 'It starts a third of the way down the bed and should give you at least 45 cm (18 in) of rug on each side.'],
      ['20 cm (8 in) of bare floor at the walls', 'With less than that, a rug starts to look like carpet that was cut too small.'],
      ['Standard sizes only', 'The planner picks from sizes that shops stock: 160 × 230, 200 × 300 or 240 × 340 cm in Europe, and 5 × 8, 8 × 10 or 9 × 12 ft in the US, with the ones in between. All of these are rules of thumb, not standards.'],
    ],
    tables: [
      {
        caption: 'Rug for a sofa',
        note: 'In a room 4 m (13 ft) wide and 4.5 m (15 ft) deep.',
        head: ['Sofa', 'Rug', 'Past each end'],
        rows: [[150, 60], [180, 72], [200, 80], [220, 88], [240, 96]].map(([cm, inch]) => ({ sofa: [cm, inch], rw: [400, 156], rl: [450, 180] })),
        cells: [field('sofa'), stat(0), stat(1)],
      },
      {
        caption: 'Rug for a bed',
        note: 'In the same size of room.',
        head: ['Bed', 'Rug', 'On each side'],
        rows: ['twin', 'full', 'queen', 'king'].map((bed) => ({ room: 'bedroom', bed, rw: [400, 156], rl: [450, 180] })),
        cells: [(v) => `${String(v.bed).charAt(0).toUpperCase()}${String(v.bed).slice(1)}`, stat(0), stat(1)],
      },
    ],
    sources: [],
    guides: ['minimalist-living-room-guide', 'what-size-rug-do-i-need', 'small-apartment-living-room-ideas', 'how-to-arrange-furniture-in-a-small-room'],
  },

  'shelf-spacing': {
    title: 'Floating Shelf Height and Spacing Planner',
    description: 'Where each shelf goes, how far apart, and where the brackets meet the studs. Drawn to scale for your wall, your counter and your ceiling.',
    blurb: 'Shelf heights from the tallest thing on them, and where the studs fall.',
    lede: 'Start with the tallest thing that has to stand on the shelves. That decides the spacing, not a standard gap.',
    group: 'Walls and windows',
    measure: [
      'Measure from the floor to the top of whatever is below: a counter, a desk or the back of a sofa.',
      'Stand the tallest thing you want on the shelves on a table and measure it.',
      'Find the studs, mark them with tape, and measure from where the shelf will start to the first one. Without a detector, a strong magnet finds the screws in the drywall.',
    ],
    method: [
      ['The gap is the tallest thing plus 5 cm (2 in)', 'Enough to lift it out without tilting it.'],
      ['The first shelf starts 45 cm (18 in) above a counter', 'Room for a kettle, and for your head when you lean in. Change it if nothing tall stands there. Both this and the gap are rules of thumb.'],
      ['Studs 16 or 24 in apart', 'The US Department of Energy’s building guide gives 16 in on center as traditional wall framing and 24 in as the newer kind. In metric that is about 40 or 60 cm.'],
      ['Two studs behind every shelf', 'At least 5 cm (2 in) in from each end. If your shelf catches only one, the planner looks for the smallest move that catches two.'],
      ['Look before you drill', 'Cables and pipes often run straight up or down from outlets, switches and faucets. Keep clear of those lines.'],
    ],
    tables: [
      {
        caption: 'Gap for common things',
        note: 'The last column is the top of the third shelf when the first one starts 45 cm (18 in) above a 90 cm (36 in) counter.',
        head: ['Tallest thing', 'Its height', 'Gap', 'Third shelf, from the floor'],
        rows: [[10, 4], [20, 8], [25, 10], [30, 12], [32, 13]].map(([cm, inch]) => ({ item: [cm, inch], n: '3' })),
        cells: [
          (v, _r, unit) => {
            const height = n(v, 'item');
            return height < rule(15, 6, unit) ? 'Mugs and jars' : height < rule(22, 9, unit) ? 'Paperbacks' : height < rule(28, 11, unit) ? 'Hardbacks and dinner plates' : height < rule(31, 12.5, unit) ? 'Cereal boxes' : 'Records and binders';
          },
          field('item'),
          stat(0),
          (_v, r, unit) => len(r.plan.tops[2], unit),
        ],
      },
    ],
    sources: [
      { label: 'US Department of Energy, Building America Solution Center: framing', url: 'https://bsesc.energy.gov/energy-basics/framing-building-wall-advanced-framing', says: 'studs traditionally 16 in on center, and 24 in with advanced framing' },
    ],
    guides: ['diy-floating-shelves', 'kitchen-open-shelving-styling', 'kitchen-with-no-upper-cabinets', 'how-to-decorate-without-nails'],
  },

  'over-toilet': {
    title: 'What Fits Over the Toilet? Free Storage Planner',
    description: 'Measure the wall and the tank. See how wide, how deep and how high an over-toilet shelf or cabinet can go, drawn from the front and the side.',
    blurb: 'How wide, how deep and how high storage over the toilet can go.',
    lede: 'Three numbers decide it: the clear width of the wall, the height of the tank lid, and how far the tank comes out from the wall.',
    group: 'Storage',
    measure: [
      'Measure the clear width between the nearest things on each side: the vanity, a towel bar, a window frame or the shower screen.',
      'Measure from the floor to the top of the tank lid. Then lift the lid straight up and note how much room it needs.',
      'Measure from the wall to the front of the tank. Storage that stays behind that line cannot catch your head.',
    ],
    method: [
      ['The bottom edge starts 60 cm (24 in) above the lid', 'The lid still lifts off, and nobody stands up into a shelf. For tall people 75 cm (30 in) is better. This is a rule of thumb.'],
      ['No deeper than the tank, and never over 23 cm (9 in)', 'Your head comes forward of the tank as you stand up, so anything that stays behind the front of the tank is out of its way.'],
      ['5 cm (2 in) of wall left on each side', 'So a cabinet door can open and you can clean the edge.'],
      ['Mind the space around the toilet', 'The US model plumbing code keeps 15 in (38 cm) from the center of a toilet to a side wall or vanity, and 21 in (53 cm) clear in front. A frame that stands on the floor is furniture, not plumbing, but that is still the space a person needs.'],
      ['Not for medicine', 'Heat and steam can damage it. MedlinePlus suggests a dresser drawer, or a kitchen cabinet away from the stove and the sink.'],
    ],
    tables: [
      {
        caption: 'Widest unit for the wall you have',
        head: ['Clear wall', 'Widest unit', 'What to look for'],
        rows: [[50, 20], [60, 24], [70, 28], [76, 30], [90, 36]].map(([cm, inch]) => ({ wall: [cm, inch] })),
        cells: [
          field('wall'),
          (_v, r, unit) => len(r.plan.width, unit),
          (_v, r, unit) => (r.plan.width < rule(50, 20, unit) - 0.1 ? 'One or two wall shelves' : r.plan.width < rule(60, 24, unit) - 0.1 ? 'A wall cabinet' : 'A cabinet or a floor-standing frame'),
        ],
      },
    ],
    sources: [
      { label: 'International Code Council: section P405.3.1', url: 'https://www.iccsafe.org/wp-content/uploads/2018SC-PMG_P405.3.1.pdf', says: 'at least 15 in from the center of a toilet to a side wall or vanity, and 21 in clear in front' },
      { label: 'MedlinePlus: storing your medicines', url: 'https://medlineplus.gov/ency/patientinstructions/000534.htm', says: 'heat and moisture from a bathroom can damage medicine' },
    ],
    guides: ['bathroom-over-toilet-storage-ideas', 'small-bathroom-organization-ideas', 'rental-bathroom-makeover', 'under-sink-bathroom-organization-ideas'],
  },

  'laundry-space': {
    title: 'Laundry Closet Planner: Washer Clearances and Shelf Height',
    description: 'Check the floor in front of the washer, the lowest shelf above it and the cart that fits beside it. Works for front-loaders and top-loaders.',
    blurb: 'Floor in front of the washer, the lowest shelf above it, and the gap beside it.',
    lede: 'A small laundry usually goes wrong in front of the machine or above it, not in the space the machine stands in. This checks both.',
    group: 'Storage',
    measure: [
      'Measure from the wall behind the machine to whatever is opposite: the other wall, a counter or the closet doors.',
      'On a top-loader, open the lid all the way and measure from the floor to its highest point.',
      'Measure the gap beside the machine at its narrowest, past the hose and the baseboard.',
    ],
    method: [
      ['10 cm (4 in) behind the machine', 'For the hoses and the plug. It is what LG asks for behind the top-loader in the source below. A dryer may need more for its duct, so check the manual.'],
      ['105 cm (42 in) in front of a front-loader, 120 cm (48 in) in comfort', 'The door swings out about half a meter and you crouch in front of it. This is a rule of thumb. The US Access Board’s guide asks for 30 × 48 in of clear floor at a washer in a public laundry.'],
      ['75 cm (30 in) in front of a top-loader', 'You stand and lift, so you need less floor.'],
      ['The shelf goes just above the open lid', 'On the LG sheet the open lid reaches 57¼ in (145 cm) and the lowest shelf is at 58 in (147 cm).'],
      ['Leave a way to clean behind the dryer', 'The US Fire Administration names failure to clean as the leading factor in home dryer fires. If the machines cannot be pulled out, the duct does not get cleaned.'],
    ],
    tables: [
      {
        caption: 'Wall to wall, how deep the space has to be',
        note: 'Machine, hoses and the floor in front of it. Measure the machine with its door or hose fittings, not only the cabinet.',
        head: ['Depth of the machine', 'Front-loader, least', 'Front-loader, comfortable', 'Top-loader, least'],
        rows: [[60, 24], [65, 26], [70, 28], [75, 30], [80, 32]].map(([cm, inch]) => ({ md: [cm, inch] })),
        cells: [
          field('md'),
          (v, r, unit) => len(n(v, 'md') + r.plan.behind + rule(105, 42, unit), unit),
          (v, r, unit) => len(n(v, 'md') + r.plan.behind + rule(120, 48, unit), unit),
          (v, r, unit) => len(n(v, 'md') + r.plan.behind + rule(75, 30, unit), unit),
        ],
      },
    ],
    sources: [
      { label: 'LG: WT7900H washer specification sheet (PDF)', url: 'https://www.lg.com/us/business/download/resources/CT00021979/WT7900HBA%20LG%20Builder%20Spec%20Sheet%5B20220108_010623%5D.pdf', says: 'lid open at 57¼ in, a shelf no lower than 58 in, 1 in at the sides and 4 in behind' },
      { label: 'US Access Board: guide to washing machines and dryers', url: 'https://www.access-board.gov/ada/guides/chapter-6-washers/', says: 'a clear floor space of 30 × 48 in' },
      { label: 'US Fire Administration: appliance fire safety', url: 'https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/appliance-and-electrical/', says: 'failure to clean is the leading factor in clothes dryer fires' },
      { label: 'US Consumer Product Safety Commission: poison prevention', url: 'https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Poison-Prevention-Information-Center', says: 'keep laundry packets in their original container, out of a child’s sight and reach' },
    ],
    guides: ['small-laundry-room-organization-ideas', 'small-apartment-organization-ideas', 'small-closet-declutter'],
  },

  'balcony-planner': {
    title: 'What Fits on a Small Balcony? Layout and Weight Planner',
    description: 'Type in the depth, the width and the door. See which chairs and table fit with room to walk past, and what your planters weigh once watered.',
    blurb: 'Which chairs and table fit, and what the planters weigh once watered.',
    lede: 'Depth decides what a balcony can hold. Width only decides how much of it.',
    group: 'Rooms',
    measure: [
      'Measure from the building wall to the inside of the railing, at the height of a chair seat.',
      'If the door opens outward, measure its width. That quarter circle stays empty.',
      'Look for the drain and which way the floor slopes. Nothing should stand over the drain.',
    ],
    method: [
      ['60 cm (24 in) to walk', 'Whatever depth is left over is for furniture. This is a rule of thumb.'],
      ['Chairs and a table side by side', 'A folding chair needs about 42 cm (17 in) of depth. Two of them with a small round table in between need about 140 cm (55 in) of wall.'],
      ['Wet soil at 1.12 to 1.44 kg a liter', 'Rutgers Cooperative Extension puts wet potting mix at 70 to 90 lb per cubic foot. The planner shows both ends and leaves out the pots themselves.'],
      ['The load limit is not in here', 'Only the building can give you that number. Ask the manager or the landlord before you put out several large planters.'],
      ['No grill', 'The US Fire Administration says not to store or use one on a porch or balcony.'],
    ],
    tables: [
      {
        caption: 'What the depth gives you',
        note: 'On a balcony 3 m (10 ft) wide, with a door that opens inward and no large planters.',
        head: ['Depth', 'Left for furniture', 'Room for'],
        rows: [[80, 32], [95, 38], [105, 42], [125, 50], [155, 62]].map(([cm, inch]) => ({ depth: [cm, inch], pots: 0 })),
        cells: [
          field('depth'),
          stat(0),
          (_v, r) => (r.plan.layout === 'rail' ? 'A fold-down table on the railing' : r.headline.replace(/^Room for /, '').replace(/\.$/, '').replace(/^./, (c) => c.toUpperCase())),
        ],
      },
      {
        caption: 'What one planter weighs, watered',
        note: 'Soil only, without the pot.',
        head: ['Soil', 'Weight'],
        rows: [[10, 3], [20, 5], [40, 10], [60, 15]].map(([liters, gallons]) => ({ pots: 1, soil: [liters, gallons] })),
        cells: [
          (v, _r, unit) => (unit === 'cm' ? `${Math.round(n(v, 'soil'))} liters` : `${Math.round(n(v, 'soil') / 3.785)} gallons`),
          stat(2),
        ],
      },
    ],
    sources: [
      { label: 'Rutgers Cooperative Extension: FS812', url: 'https://extension.rutgers.edu/fs812', says: 'wet potting mix weighs 70 to 90 lb per cubic foot' },
      { label: 'US Fire Administration: outdoor fire safety', url: 'https://www.usfa.fema.gov/prevention/outdoor-fires/', says: 'do not store or use a grill on a porch or balcony' },
      { label: 'Royal Horticultural Society: growing plants in containers', url: 'https://www.rhs.org.uk/container-gardening/growing-plants-in-containers', says: 'plastic pots are lighter and dry out more slowly' },
    ],
    guides: ['balcony-decor-ideas', 'balcony-container-garden-ideas', 'small-patio-ideas'],
  },

  'bunk-bed': {
    title: 'Bunk and Loft Bed Ceiling Height Planner',
    description: 'Check the headroom above a bunk or loft bed, the guardrail, and the highest mattress your ceiling allows, with the US safety numbers.',
    blurb: 'Headroom, guardrail and the highest mattress your ceiling allows.',
    lede: 'A high bed fits when a child can sit up in it without touching the ceiling. That depends on the top of the mattress, not on the frame.',
    group: 'Furniture',
    measure: [
      'Measure the ceiling where the bed will stand. Look for a light, a fan or a slope.',
      'Find the height of the upper mattress base in the product details and add the thickness of the mattress. That is the number to type in.',
      'Do the same for the top of the guardrail.',
    ],
    method: [
      ['75 cm (30 in) to sit up, 90 cm (36 in) in comfort', 'A rule of thumb for a child. For a teenager, measure them sitting on the floor and add a hand’s width.'],
      ['The guardrail ends at least 13 cm (5 in) above the mattress', 'That is the US requirement, and it is measured with the mattress in. A mattress that is too thick is how a good bed fails it.'],
      ['A rail on both sides', 'Also on the side against the wall. Children slip into that gap too.'],
      ['Nobody under 6 on top', 'The advice of the American Academy of Pediatrics, whatever the height of the ceiling.'],
      ['Away from ceiling fans', 'Nationwide Children’s Hospital adds this one, and gaps of no more than 3.5 in (9 cm) in the rails.'],
    ],
    tables: [
      {
        caption: 'Highest mattress for your ceiling',
        note: 'Floor to the top of the upper mattress.',
        head: ['Ceiling', 'In comfort', 'At the very most'],
        rows: [[215, 84], [230, 90], [244, 96], [260, 102], [275, 108]].map(([cm, inch]) => ({ ceil: [cm, inch] })),
        cells: [field('ceil'), stat(2), (v, r, unit) => len(n(v, 'ceil') - r.plan.least, unit)],
      },
    ],
    sources: [
      { label: 'US Consumer Product Safety Commission: bunk beds', url: 'https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Bunk-Beds', says: 'a guardrail on each side, ending at least 5 in above the mattress' },
      { label: 'American Academy of Pediatrics: bunk bed safety', url: 'https://www.healthychildren.org/English/healthy-living/sleep/Pages/Bunk-Beds-Safety-Information-for-Parents.aspx', says: 'no child younger than 6 in the top bunk' },
      { label: 'Nationwide Children’s Hospital: bunk bed safety', url: 'https://www.nationwidechildrens.org/cirp-bunk-bed-safety', says: 'keep bunk beds away from ceiling fans, and gaps in the rails at 3.5 in or less' },
    ],
    guides: ['modern-boys-bedroom-ideas', 'shared-kids-bedroom-ideas', 'teenage-boy-bedroom-ideas'],
  },

  'tree-size': {
    title: 'What Size Christmas Tree Fits? Height and Width Planner',
    description: 'Type in your ceiling and the width of the spot. See the tallest tree that fits, how wide it gets at the bottom, and how many lights it takes.',
    blurb: 'The tallest tree for your ceiling and your corner, and how many lights.',
    lede: 'In a small room the width often stops you before the ceiling does. This checks both.',
    group: 'Rooms',
    measure: [
      'Measure from the floor to the lowest part of the ceiling. A beam or a light counts.',
      'Measure the free width where the tree will stand, from the wall to the edge of the walkway.',
      'Measure the stand if you have one. Some tree heights include it and some do not.',
    ],
    method: [
      ['20 cm (8 in) under the ceiling', 'For the topper, and so the top branch does not bend.'],
      ['Width by shape', 'The planner takes a full tree as about 60% as wide as it is tall, a slim one as about 40% and a pencil tree as about 30%. These are averages, so check the label.'],
      ['100 mini lights a foot', 'A rule of thumb for a well-lit tree. Use fewer on thin branches.'],
      ['3 feet (1 m) from anything hot', 'The US Fire Administration’s distance from fireplaces, radiators, heat vents and candles. It also says to water a real tree every day.'],
      ['For a real tree', 'Penn State Extension says a slice about ¼ in (6 mm) thick off the base is enough before it goes in water. NC State Extension reckons about a quart (1 liter) of water a day for each inch of trunk.'],
    ],
    tables: [
      {
        caption: 'How wide a tree gets',
        head: ['Height', 'Pencil', 'Slim', 'Full'],
        rows: [[120, 48], [150, 60], [180, 72], [210, 84], [240, 96]].map(([cm, inch]) => ({ ceil: [cm + 20, inch + 8], spot: [900, 360] })),
        cells: [
          (_v, r, unit) => len(r.plan.height, unit),
          withChoice({ shape: 'pencil' }, 1),
          withChoice({ shape: 'slim' }, 1),
          withChoice({ shape: 'full' }, 1),
        ].map((cell): Cell => (v, r, unit, planner) => cell(v, r, unit, planner).replace('about ', '')),
      },
    ],
    sources: [
      { label: 'US Fire Administration: holiday fire safety', url: 'https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/holiday/', says: 'keep a tree at least 3 feet from heat and water it every day' },
      { label: 'Penn State Extension: caring for your cut Christmas tree', url: 'https://extension.psu.edu/caring-for-your-cut-christmas-tree', says: 'a fresh cut about ¼ in thick is enough' },
      { label: 'NC State Extension: Christmas tree care', url: 'https://jackson.ces.ncsu.edu/news/christmas-tree-care-8', says: 'about a quart of water a day for each inch of stem diameter' },
    ],
    guides: ['cozy-christmas-living-room-ideas', 'small-space-christmas-decor-ideas', 'christmas-decor-on-a-budget'],
  },
};

/** Everything under /tools/, the room planner first. */
export const allPlanners = [
  { id: ROOM, name: 'Room planner', blurb: roomPage.blurb, group: roomPage.group },
  ...Object.entries(plannerPages).map(([id, { blurb, group }]) => ({ id, name: planners[id].name, blurb, group })),
];

/** Planners linked from each room page. */
export const roomPlanners: Record<string, string[]> = {
  'living-room': [ROOM, 'rug-size', 'curtain-size', 'picture-height'],
  bedroom: [ROOM, 'storage-box-fit', 'curtain-size', 'rug-size', 'bunk-bed'],
  kitchen: ['shelf-spacing', 'storage-box-fit'],
  bathroom: ['over-toilet', 'storage-box-fit'],
  entryway: ['hallway-table', 'picture-height'],
  'small-spaces': [ROOM, 'laundry-space', 'storage-box-fit'],
  'home-office': ['desk-fit', ROOM],
  'diy-decor': ['shelf-spacing', 'picture-height'],
  outdoor: ['balcony-planner'],
  seasonal: ['tree-size'],
  renter: ['curtain-size', 'picture-height'],
};

/** One row of a table, each cell in centimeters with inches after it when they differ. */
export function quickRows(planner: Planner, table: QuickTable, build: (unit: Unit, preset: Preset) => Values): string[][] {
  return table.rows.map((preset) => {
    const [metric, us] = (['cm', 'in'] as const).map((unit) => {
      const values = build(unit, preset);
      const result = planner.calc(values, unit);
      return table.cells.map((cell) => cell(values, result, unit, planner));
    });
    return metric.map((text, i) => (text === us[i] ? text : `${text} (${us[i]})`));
  });
}

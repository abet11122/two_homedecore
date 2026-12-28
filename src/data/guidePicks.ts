import type { products } from './products';

export interface GuidePicks {
  /** ID of the article section that introduces these products. */
  after: string;
  items: [keyof typeof products, string][];
}

// Select products by hand so the buying advice can reflect each guide's measurements.
export const guidePicks: Partial<Record<string, GuidePicks>> = {
  'small-apartment-organization-ideas': {
    after: 'step-1-the-drop-zone-at-the-door',
    items: [
      ['mailRack', 'Give keys a hook and keep unopened mail in one slot by the door.'],
      ['shoeRack', 'If you have room for an open rack, check that the longest shoe clears the door swing.'],
    ],
  },
  'small-studio-apartment-ideas': {
    after: 'choose-furniture-that-does-two-jobs',
    items: [
      ['trayTable', 'Slide the base under your sofa for meals or laptop time. Measure the gap under the frame first.'],
      ['shelfLamp', 'Use the lower shelves for books when there’s no room for a separate side table.'],
    ],
  },
  'small-apartment-living-room-ideas': {
    after: 'choose-furniture-to-scale',
    items: [
      ['trayTable', 'Measure from the floor to the top of the sofa arm to find the right table height.'],
    ],
  },
  'small-living-room-with-dining-table': {
    after: 'when-the-table-is-also-a-desk',
    items: [
      ['baskets', 'Keep work supplies in one basket so you can clear the table in a single trip.'],
    ],
  },
  'closet-reading-nook': {
    after: 'no-spare-closet-the-corner-version',
    items: [
      ['sideTable', 'In an open corner, keep your book on the middle shelf and leave the top clear for a mug.'],
      ['shelfLamp', 'A lamp with shelves can take the place of a separate table beside the chair.'],
    ],
  },
  'first-apartment-checklist': {
    after: 'night-one',
    items: [
      ['sheets', 'For a full mattress, compare the fitted sheet’s pocket depth with your mattress and topper together.'],
    ],
  },
  'apartment-decor-ideas-budget': {
    after: 'tier-2-about-150-light-and-textiles',
    items: [
      ['shelfLamp', 'Put the lamp by the sofa and use one shelf for the things you reach for from your seat.'],
      ['cuttings', 'Start cuttings in water on a bright sill to add greenery in more than one room.'],
    ],
  },
  'how-to-decorate-without-nails': {
    after: 'the-methods-roughly-by-how-much-they-hold',
    items: [
      ['hooks', 'For lightweight decor, check that the adhesive suits your wall finish and test a hidden spot first.'],
    ],
  },
  'entryway-table-decor-ideas': {
    after: 'proportions-that-make-it-look-finished',
    items: [
      ['archMirror', 'A 20-inch mirror takes up about two-thirds of the width of a 30-inch console.'],
      ['vases', 'Use one vase for height and save the others for shelves elsewhere in the room.'],
    ],
  },
  'narrow-hallway-decor-ideas': {
    after: 'light-it-along-its-length',
    items: [
      ['sconces', 'Check how far each shade projects into the hallway before choosing a spot.'],
      ['sensorLights', 'Add a low light near a turn or step to supplement the main hallway lighting.'],
    ],
  },
  'shoe-storage-small-entryway': {
    after: 'the-options-by-depth',
    items: [
      ['shoeRack', 'Measure with a pair of shoes on the floor. Any toe that sticks out adds to the rack’s depth.'],
    ],
  },
  'no-entryway-apartment-ideas': {
    after: 'then-build-upward',
    items: [
      ['keyShelf', 'Keep everyday keys by the door. Check the mounting instructions against your wall finish.'],
      ['archMirror', 'Tape out the arch above the shelf and check your reflection height before mounting.'],
    ],
  },
  'entryway-bench-ideas': {
    after: 'keeping-it-a-seat',
    items: [
      ['mailRack', 'Place a mail slot and key hooks beside the bench so the seat stays free for tying shoes.'],
    ],
  },
  'january-home-reset': {
    after: '6-fix-exactly-one-storage-failure',
    items: [
      ['mailRack', 'If the pile by your front door is mostly letters and keys, give them one stop on the wall.'],
    ],
  },
  'winter-front-porch-decor': {
    after: 'choose-a-wreath-that-suits-the-door',
    items: [
      ['wreath', 'For a sheltered door, check the sign’s weather rating and the clearance behind your storm door.'],
    ],
  },
  'small-kitchen-organization-ideas': {
    after: 'zone-1-prep',
    items: [
      ['dividers', 'Measure the drawer from front to back and check the clearance under the counter lip.'],
      ['cuttingBoards', 'Check the height of the largest board, including its handle, if you plan to store the set upright.'],
    ],
  },
  'kitchen-open-shelving-styling': {
    after: 'the-no-stress-open-shelving-formula',
    items: [
      ['cuttingBoards', 'Stand a board behind everyday bowls to bring warm wood into a shelf of white ceramics.'],
      ['vases', 'Repeat one glaze across two shelves and leave the rest of the space for everyday dishes.'],
    ],
  },
  'kitchen-countertop-decor-ideas': {
    after: 'five-useful-pieces-that-count-as-decor',
    items: [
      ['cuttingBoards', 'Lean the largest board at the back and keep the one you reach for most in front.'],
    ],
  },
  'dark-cottagecore-kitchen': {
    after: 'light-it-warm-and-keep-it-safe',
    items: [
      ['candle', 'Try a soft flicker on a dry display shelf away from the cooking area.'],
    ],
  },
  'kitchen-with-no-upper-cabinets': {
    after: 'if-you-are-renting',
    items: [
      ['cornerShelf', 'Measure both walls of the corner and check the anchoring instructions before choosing a spot.'],
    ],
  },
  'no-pantry-storage-ideas': {
    after: 'where-the-pantry-can-live',
    items: [
      ['baskets', 'Use one for sealed snack packets and one for baking supplies. Include the handles when checking shelf height.'],
    ],
  },
  'rental-kitchen-makeover': {
    after: '6-the-cautious-tier-surface-coverings',
    items: [
      ['wallpaper', 'Try a small patch on a permitted dry wall away from the stove and sink. Check removal after a week.'],
    ],
  },
  'small-bathroom-organization-ideas': {
    after: 'zone-3-the-door-the-shower-and-the-floor-gaps',
    items: [
      ['sinkBaskets', 'Measure each side of the drain separately and allow room for the baskets to slide past the hinges.'],
      ['showerCaddy', 'Check the adhesive rating for wet shower walls, your tile finish and the weight of full bottles.'],
    ],
  },
  'under-sink-bathroom-organization-ideas': {
    after: 'match-the-organizer-to-the-space',
    items: [
      ['sinkBaskets', 'Trace the footprint on paper first. Make sure the drawers can open fully and the shutoff valves stay accessible.'],
    ],
  },
  'bathroom-over-toilet-storage-ideas': {
    after: 'step-2-choose-the-type-that-solves-your-problem',
    items: [
      ['shelves', 'Compare the shelf depth with your head clearance, then check the wall fixings and finish for bathroom use.'],
      ['baskets', 'Measure the shelf before choosing baskets for lightweight items like spare rolls.'],
    ],
  },
  'small-bathroom-decor-ideas': {
    after: '2-go-wide-with-the-mirror',
    items: [
      ['archMirror', 'For a vanity around 20 inches wide, the curve softens the straight edges of the sink and tile.'],
    ],
  },
  'spa-bathroom-ideas': {
    after: 'texture-because-the-room-is-all-hard-surfaces',
    items: [
      ['baskets', 'Put rolled hand towels in one basket on a dry shelf to break up a run of glossy tile.'],
    ],
  },
  'rental-bathroom-makeover': {
    after: '4-freestanding-storage',
    items: [
      ['sinkBaskets', 'For a vanity with no drawers, check the pipe clearance and whether the units need fixing in place.'],
    ],
  },
  'small-laundry-room-organization-ideas': {
    after: 'step-7-make-putting-away-the-easy-step',
    items: [
      ['baskets', 'Sort small clean items by person as you fold. Check basket capacity if you plan to carry whole loads.'],
    ],
  },
  'small-bedroom-ideas-that-look-expensive': {
    after: 'the-bed',
    items: [
      ['insert', 'Match the insert’s actual dimensions to your queen duvet cover so the corners fill out.'],
      ['knitThrow', 'Fold it across the foot of the bed to show the knit against smooth sheets.'],
    ],
  },
  'small-bedroom-makeover-ideas': {
    after: 'sunday-textiles-and-light-100300',
    items: [
      ['waffleCover', 'A waffle weave adds texture to a plain bed. Check the cover size against your existing insert.'],
      ['touchLamps', 'Check the width of each lamp base so there’s still space for a glass and a book.'],
    ],
  },
  'small-bedroom-storage-ideas': {
    after: 'step-3-get-under-bed-storage-right',
    items: [
      ['vacuumBags', 'For seasonal clothes, measure a filled bag at its thickest point before sliding it under the lowest rail.'],
    ],
  },
  'small-closet-declutter': {
    after: 'session-two-move-the-seasons-out',
    items: [
      ['vacuumBags', 'Pack off-season synthetics together and label each bag. Give down and delicate knits room to breathe.'],
    ],
  },
  'bedroom-with-no-closet': {
    after: 'the-options-by-what-suits-them',
    items: [
      ['vacuumBags', 'Move bulky off-season layers under the bed to make room on the everyday rail.'],
    ],
  },
  'bedside-table-alternatives': {
    after: 'freestanding-under-40-cm',
    items: [
      ['trayTable', 'Check that the base can slide under the frame and the top can clear your mattress.'],
    ],
  },
  'earthy-bedroom-ideas': {
    after: 'build-an-earthy-palette',
    items: [
      ['oliveComforter', 'Use olive as the main color on the bed and repeat it in one small detail across the room.'],
      ['sageCovers', 'Try a softer green on an existing pair of 26-inch inserts. These are covers only.'],
    ],
  },
  'neutral-bedroom-ideas': {
    after: 'let-texture-do-the-work',
    items: [
      ['waffleCover', 'The small woven squares catch the light even when your bedding is all one shade.'],
      ['wallpaper', 'Test the grey grasscloth texture behind the bed in daylight and lamplight before covering the whole wall.'],
    ],
  },
  'moody-bedroom-ideas': {
    after: 'light-it-properly-or-it-is-just-dark',
    items: [
      ['sconces', 'Place a light on each side of the bed. Check the brightness and charging routine before choosing a pair.'],
    ],
  },
  'how-to-make-a-bedroom-look-bigger': {
    after: 'what-genuinely-works',
    items: [
      ['rod', 'Include the wall space on both sides of the window when you choose a rod length.'],
    ],
  },
  'where-to-put-bed-in-small-room': {
    after: 'then-the-bedside-tables',
    items: [
      ['sconces', 'Wall lights free up a narrow bedside surface. Check clearance from the pillows when you sit up.'],
    ],
  },
  'modern-boys-bedroom-ideas': {
    after: '6-install-a-picture-ledge',
    items: [
      ['ledges', 'Check the usable depth behind the lip for frames or models. Start with one ledge and rotate the display.'],
    ],
  },
  'teenage-boy-bedroom-ideas': {
    after: 'set-up-the-desk-properly',
    items: [
      ['monitorLamp', 'Measure the gap above the monitor and leave space for the clamp beside any monitor arm.'],
    ],
  },
  'shared-kids-bedroom-ideas': {
    after: 'give-each-child-a-territory',
    items: [
      ['pinboard', 'Give older children a place for their own drawings and photos that they can change as often as they like.'],
      ['baskets', 'Let each child choose a label for a basket of personal things.'],
    ],
  },
  'small-home-office-ideas': {
    after: 'six-places-a-desk-fits',
    items: [
      ['desk', 'For a dedicated workspace, check the desktop depth and the space for your knees below the drawers.'],
      ['pinboard', 'In a closet office, measure the wall above the screen for a pinboard that hides when the doors close.'],
    ],
  },
  'home-office-lighting-ideas': {
    after: 'light-the-desk-not-the-room',
    items: [
      ['deskLamp', 'For writing, clamp the lamp opposite your writing hand so you can move the light over the page.'],
      ['monitorLamp', 'For a wider setup, compare the light bar’s span with your two monitors and check the clamp depth.'],
    ],
  },
  'guest-bedroom-office-combo': {
    after: 'what-guests-actually-need',
    items: [
      ['sideTable', 'Keep one level clear for a guest’s phone and glasses when the bed is open.'],
      ['touchLamps', 'A touch lamp within reach of the pillow saves guests a trip to the wall switch.'],
    ],
  },
  'minimalist-living-room-guide': {
    after: 'step-6-light-it-warmly',
    items: [
      ['shelfLamp', 'A single footprint gives you a lamp and a spot for a book beside the sofa.'],
    ],
  },
  'living-room-feels-empty': {
    after: '1-nothing-occupies-the-middle-height',
    items: [
      ['oliveTree', 'Mark six feet up the wall to see where the top of the branches will sit beside your sofa.'],
      ['shelfLamp', 'If the corner also feels dark after sunset, try a tall lamp there instead.'],
    ],
  },
  'japandi-living-room-ideas': {
    after: 'texture-instead-of-pattern',
    items: [
      ['vases', 'Choose one simple shape to stand against the grain of a wooden shelf.'],
      ['baskets', 'A woven basket brings a second texture to the room and keeps the spare throw close.'],
    ],
  },
  'living-room-no-fireplace-focal-point': {
    after: 'the-candidates',
    items: [
      ['shelves', 'Arrange the shelves as one group on the main wall. Tape out the full width from your seat first.'],
    ],
  },
  'living-room-no-overhead-light': {
    after: 'the-lamps-that-do-the-work',
    items: [
      ['sconces', 'Put a second pool of light across from the sofa where you have no nearby outlet.'],
      ['touchLamps', 'Split the pair between the side table and the far side of the room to spread the light.'],
    ],
  },
  'what-size-rug-do-i-need': {
    after: 'common-sizes-and-what-they-actually-hold',
    items: [
      ['rug', 'Try this size under a reading chair. Trace a five-foot circle on the floor to see where the chair legs land.'],
    ],
  },
  'where-to-put-tv-in-living-room': {
    after: 'windows-and-reflections',
    items: [
      ['shade', 'Match the shade to the window that shows up on the screen. Check the fabric’s light filtering before ordering.'],
    ],
  },
  'how-to-make-a-dark-room-brighter': {
    after: '1-let-the-window-be-the-size-it-is',
    items: [
      ['holdbacks', 'Draw the curtains back onto the wall so the folds stay clear of the glass.'],
      ['sheers', 'Sheers soften daylight where privacy allows. Check the 84-inch drop against your rod height.'],
    ],
  },
  'why-does-my-room-look-cheap': {
    after: '2-the-curtains',
    items: [
      ['rod', 'Add space for the open curtains on both sides before comparing the span with the rod’s 88-inch limit.'],
    ],
  },
  'how-high-to-hang-curtains': {
    after: 'drop-measure-from-the-rod',
    items: [
      ['rod', 'Measure the full width including the overhang on each side and check bracket positions.'],
      ['sheers', 'Choose the 84-inch length only if it reaches the floor from your planned hanging point.'],
    ],
  },
  'how-high-to-hang-art': {
    after: 'gallery-walls',
    items: [
      ['frames', 'Cut paper templates from the listed frame sizes and try the whole arrangement before making holes.'],
    ],
  },
  'what-to-put-on-an-empty-wall': {
    after: 'things-that-go-on-walls',
    items: [
      ['macrame', 'Use the hanging’s full width, including the dowel, to check its scale above your sofa.'],
      ['floralArt', 'For a more structured display, try a two-by-two grid and include the gaps in your measurements.'],
    ],
  },
  'diy-floating-shelves': {
    after: '4-compare-a-complete-rated-system',
    items: [
      ['shelves', 'Look for a load rating for your wall type and check which fixings the set includes.'],
      ['ledges', 'For photos, check the depth behind the front lip against your thickest frame.'],
    ],
  },
  'trinket-shelf-ideas': {
    after: 'measure-the-flat-part-of-the-shelf',
    items: [
      ['ledges', 'Compare the usable ledge depth with the base of your widest keepsake.'],
    ],
  },
  'autumn-mantel-styling': {
    after: 'the-three-height-rule',
    items: [
      ['vases', 'Use one vase for the middle height and leave space beside it for the outline of a branch.'],
    ],
  },
  'fall-living-room-decor-ideas': {
    after: '1-start-with-one-warm-throw',
    items: [
      ['knitThrow', 'For a smooth sofa, fold a chunky knit over one arm to bring out the stitch pattern.'],
      ['fleece', 'For a quieter look, keep a folded fleece close to the seat you use most.'],
    ],
  },
  'cozy-winter-home-decor-ideas': {
    after: 'textiles-you-can-feel',
    items: [
      ['whiteThrow', 'Drape a pale throw over a dark sofa to lift the room on short winter days.'],
      ['knitThrow', 'For a reading corner, choose a knit wide enough to wrap around your shoulders.'],
    ],
  },
  'christmas-bedroom-ideas': {
    after: 'step-4-let-the-bed-carry-the-season',
    items: [
      ['knitThrow', 'A single fold at the foot of the bed leaves room for the texture to show.'],
      ['sheets', 'If you have a full mattress, plain white sheets give seasonal throws a simple backdrop.'],
    ],
  },
  'cozy-christmas-living-room-ideas': {
    after: 'the-coffee-table',
    items: [
      ['hurricanes', 'Trace the widest holder on your tray and leave enough clear space for mugs.'],
      ['candle', 'For a low glow among the pinecones, check that the candle fits inside your lantern.'],
    ],
  },
  'christmas-decor-on-a-budget': {
    after: '2-one-surface-per-room-done-properly',
    items: [
      ['candle', 'Use one candle on a tray you already own and bring it back out after Christmas.'],
    ],
  },
  'christmas-entryway-ideas': {
    after: 'inside-the-entry',
    items: [
      ['vases', 'Choose one vase for a few winter stems and leave the front of the console clear for keys.'],
    ],
  },
  'christmas-mantel-decor-ideas': {
    after: 'light-it-properly',
    items: [
      ['candle', 'Use a flickering light among the greenery, keeping the whole display outside the fireplace clearance area.'],
    ],
  },
  'pink-halloween-decor-ideas-pink-o-ween': {
    after: '11-use-pink-cushion-covers',
    items: [
      ['pinkCovers', 'Measure your inserts first. The two 16-inch covers fold flat for storage after October.'],
    ],
  },
  'small-apartment-halloween-decor-renter-friendly': {
    after: '8-use-flameless-candles-throughout',
    items: [
      ['candle', 'Tuck one inside a lantern on the entry shelf for a seasonal change that takes up very little storage space.'],
    ],
  },
  'halloween-dessert-table-styling-ideas': {
    after: '11-add-candles-or-flameless-candles',
    items: [
      ['candle', 'Place a flickering light behind the cake stand to keep the serving edge free.'],
    ],
  },
  'halloween-dining-room-tablescape-ideas': {
    after: '12-use-amber-or-warm-candlelight',
    items: [
      ['hurricanes', 'Space the holders along the runner and check that the tallest one sits below seated eye level.'],
      ['candle', 'A flameless candle gives the table a warm glow without an open flame beside the napkins.'],
    ],
  },
  'halloween-entryway-decor-ideas': {
    after: '3-add-a-battery-powered-lantern',
    items: [
      ['candle', 'Measure the opening of your indoor lantern before picking the candle diameter.'],
    ],
  },
  'halloween-home-office-decor-ideas': {
    after: '2-use-a-dark-candle-on-the-shelf',
    items: [
      ['candle', 'Try a flickering light on a shelf behind the desk and check how it looks in your camera preview.'],
    ],
  },
  'halloween-bedroom-decor-ideas': {
    after: '8-use-a-dark-wax-pillar-candle-as-a-centrepiece',
    items: [
      ['candle', 'Set a flameless candle on a dark tray for contrast on the dresser.'],
    ],
  },
  'halloween-bathroom-decor-ideas': {
    after: '4-place-a-flameless-candle-on-the-shelf',
    items: [
      ['candle', 'Choose a dry shelf away from splashes and check the product’s humidity limits.'],
    ],
  },
  'halloween-kitchen-decor-ideas': {
    after: '6-use-a-dark-candle-on-the-counter',
    items: [
      ['candle', 'Use a dark tray on a dry counter away from the stove so the whole display lifts off for prep.'],
    ],
  },
  'gothic-halloween-decor-ideas-dark-botanical': {
    after: '10-add-a-dark-lantern',
    items: [
      ['candle', 'Try an ivory glow inside a dark indoor lantern so the metal silhouette stands out.'],
    ],
  },
};

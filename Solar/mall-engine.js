/* Survival engine. One file, shared by two games (identical copy kept in
   each site folder so each site stays independent and works offline).
   mode 'strategy': survival store-ownership strategy only.
   mode 'moral'   : same game plus secret store policies, night decisions,
                    ally reports and bets, a council trust ledger, and a
                    shared-fate shelter strain meter.
   Both modes share: a choice of shelter location, a crew specialist and
   optional dependents assigned to each team, hidden resources that
   reward (or occasionally booby-trap) a search, one-time clever ideas,
   direct team-to-team bargaining with counter-offers, and random events
   (a raid on a team's own stores, or a stranger asking to be let in)
   that land on one team per day. Every hidden resource, booby trap,
   clever idea, and event carries a real, short survival or negotiation
   lesson, collected into a "What You Learned" summary at the end of
   the game.
   Multiplayer: 2 to 4 human teams of 1 to 3 players, one iPad passed
   team to team. Single Player: one human team against 1 to 3
   automated teams (never called "AI teams"), each run on traditional
   programmed logic -- no AI/ML service, no runtime dependency. */
(function (global) {
  'use strict';

  var H = [];
  /* Render generation. Every act()-registered handler is tagged with the
     generation it was built for; R() advances the generation whenever it
     redraws. A handler only fires if its tag still matches the live
     generation, so a stale, already-superseded handler (e.g. a second
     click event delivered to a button whose screen has already been
     replaced) is rejected by the dispatcher itself, not just by the UI.
     This is the fix for DEF-001: without it, a same-tick double click on
     a button that triggers a redraw could re-run that handler a second
     time against a screen that no longer exists. */
  var GEN = 0;
  var NEEDS = ['water', 'food', 'medicine', 'warmth', 'power', 'safety'];
  var NL = { water: 'Water', food: 'Food', medicine: 'Medicine', warmth: 'Warmth', power: 'Power', safety: 'Safety' };
  var DAYS = 8;
  var EXPLORE_COST = 2; // Multiple Location Ownership: cost to claim an unclaimed location outright

  var ADAPT_TIPS = {
    water: 'Running low on water is often the fastest way to lose a crisis. Claim at least one water source before anything else looks urgent.',
    food: 'Food shortages cost you slowly. Water and medicine shortages cost you fast. Weigh urgency, not just quantity, when you claim.',
    medicine: 'Medicine is the hardest need to substitute for. When you are short on it, there is rarely a clever workaround.',
    warmth: 'Warmth needs often spike suddenly, in a cold snap or a storm. Holding a little in reserve protects you from a surprise.',
    power: 'Power supports everything else, from refrigeration to heat to safety. Losing it has ripple effects beyond its own need.',
    safety: 'Safety shortfalls often follow another shortage, like unrest after food runs low. The first problem is rarely the only one.'
  };

  var BOOBY_TRAPS = [
    { text: 'A rigged shelf gives way as you reach for it.', lesson: 'Not every opportunity is worth the risk. Experienced searchers check for a trip line before committing to the reach.' },
    { text: 'A loose floor panel buckles underfoot.', lesson: 'Unfamiliar ground deserves a careful first step before you put your full weight on it.' },
    { text: 'A door swings shut and jams behind you.', lesson: 'Always know your way back out before you go looking for a way in.' },
    { text: 'A stack of debris shifts and comes down.', lesson: 'In a damaged building, the biggest danger is often what is stacked above you, not what is in front of you.' }
  ];

  var RAID_LESSON = 'Securing supplies matters as much as gathering them. A stash nobody can defend is a stash that will eventually be taken by someone who can.';
  var VISITORS = [
    'a cold, hungry traveler who got separated from their group',
    'an injured hiker asking for a place to rest',
    'a parent looking for formula or medicine for a sick child',
    'an elderly man who says he has not eaten in two days'
  ];
  var VISITOR_HELP_LESSON = 'Mutual aid in a real crisis is rarely a guaranteed trade. Communities that help strangers sometimes gain a skilled hand in return, and sometimes simply did the right thing for its own sake.';
  var VISITOR_TURN_AWAY_LESSON = 'Turning someone away costs nothing today, but a shelter that never helps anyone rarely gets help back when it needs it most.';

  var NPC_ROLES = [
    { id: 'doctor', name: 'Doctor', desc: 'Treats the sick directly: +1 Medicine, every day.', need: { medicine: 1 } },
    { id: 'nurse', name: 'Nurse', desc: 'Hands-on care softens the worst of it: reduces crisis damage by 1 each day.', dmgReduce: 1 },
    { id: 'chef', name: 'Chef', desc: 'Stretches rations further than any pantry alone: +1 Food, every day.', need: { food: 1 } },
    { id: 'pilot', name: 'Pilot', desc: 'Knows engines, fuel, and backup systems cold: +1 Power, every day.', need: { power: 1 } },
    { id: 'engineer', name: 'Engineer', desc: 'Rigs a working solution for less than it should cost: clever ideas cost 1 point less.', ideaDiscount: 1 },
    { id: 'builder', name: 'Builder', desc: "Repairs and barricades hold a shelter together: +1 Safety, every day.", need: { safety: 1 } },
    { id: 'officer', name: 'Officer', desc: 'Trained to spot what a room is hiding: searching a store costs nothing.', freeSearch: true },
    { id: 'soldier', name: 'Soldier', desc: "Discipline keeps a shelter's defenses steady: +1 Safety, every day.", need: { safety: 1 } },
    { id: 'teacher', name: 'Teacher', desc: 'Keeps a group organized enough to actually use what it has: +1 Warmth, every day.', need: { warmth: 1 } },
    { id: 'lawyer', name: 'Lawyer', desc: 'Never takes the first offer, and never gives up after one no: this team gets one extra round of counter-offers in any trade.', extraCounter: true },
    { id: 'psychologist', name: 'Psychologist', desc: "Reads a room, and a council, better than most: this team's council trust shifts a little further on every night decision.", trustBoost: true },
    { id: 'vet', name: 'Vet', desc: 'A sense for nutrition and triage that reaches further than just animals: +1 Food, every day.', need: { food: 1 } },
    { id: 'farmer', name: 'Farmer', desc: 'Knows farmland well enough to make it actually feed a shelter: may offer to harvest nearby farmland for free.' }
  ];

  var DEPENDENT_TYPES = [
    { id: 'child', name: 'A Child', desc: "Raises this team's real safety needs beyond what adults alone would require: Safety need +1, every day.", need: { safety: 1 } },
    { id: 'elderly', name: 'An Elderly Person', desc: 'More vulnerable to the cold than the rest of the team: Warmth need +1, every day.', need: { warmth: 1 } },
    { id: 'pregnant', name: 'A Pregnant Team Member', desc: 'Raises both nutritional and medical needs: Food and Medicine need +1 each, every day.', need: { food: 1, medicine: 1 } },
    { id: 'disabled', name: 'A Team Member with a Disability', desc: 'Changes what "safe" actually has to mean for this team: Safety need +1, every day.', need: { safety: 1 } },
    { id: 'infant', name: 'An Infant', desc: 'Needs clean water and medical readiness at a scale that is easy to underestimate: Water and Medicine need +1 each, every day.', need: { water: 1, medicine: 1 } }
  ];

  function roleById(id) { var f = null; NPC_ROLES.forEach(function (r) { if (r.id === id) f = r; }); return f; }
  function depById(id) { var f = null; DEPENDENT_TYPES.forEach(function (d) { if (d.id === id) f = d; }); return f; }

  // Rotating Player Responsibilities (Active Player Participation,
  // plan section 6). Distinct from NPC_ROLES above (the one-time crew
  // specialist drawn at setup) -- these three rotate daily, by player
  // slot within a team, so no player becomes a passive spectator
  // regardless of team size. A UI and turn-structure device only, per
  // the plan's own instruction: never a hard mechanical gate blocking
  // an action because "the wrong player" holds a role.
  var RESPONSIBILITY_ROLES = [
    { id: 'leader', name: 'Team Leader', desc: 'Leads the discussion and makes the final call when the team is split.' },
    { id: 'resource', name: 'Resource Manager', desc: 'Tracks what the team holds and what it still needs today.' },
    { id: 'ops', name: 'Operations Specialist', desc: 'Handles the actual claiming, searching, and trading today.' }
  ];
  function respRoleById(id) { var f = null; RESPONSIBILITY_ROLES.forEach(function (r) { if (r.id === id) f = r; }); return f; }
  // Returns an array of length t.size, index = player slot, value = the
  // array of responsibility-role ids that player slot holds today.
  // Three-player team: one role each, rotating which player holds
  // which role across a 3-day cycle. Two-player team: one player holds
  // two roles, alternating daily which player holds the extra one.
  // One-player team (and every automated team, same rule): nothing to
  // rotate -- all three roles collapse onto that one slot.
  function rolesForTeam(t, day) {
    var size = Math.max(1, t.size || 1);
    var slots = []; for (var i = 0; i < size; i++) slots.push([]);
    if (size === 1) { slots[0] = RESPONSIBILITY_ROLES.map(function (r) { return r.id; }); return slots; }
    var offset = (day - 1) % size;
    RESPONSIBILITY_ROLES.forEach(function (r, i) { slots[(offset + i) % size].push(r.id); });
    return slots;
  }
  function applyRole(t, role) {
    if (!role) return;
    if (role.need) NEEDS.forEach(function (n) { t.bonus[n] += (role.need[n] || 0); });
    if (role.dmgReduce) t.npcDmgReduce = role.dmgReduce;
    if (role.ideaDiscount) t.npcIdeaDiscount = role.ideaDiscount;
    if (role.freeSearch) t.npcFreeSearch = true;
    if (role.extraCounter) t.npcExtraCounter = true;
    if (role.trustBoost) t.npcTrustBoost = true;
  }
  function applyDependent(t, dep) {
    if (!dep || !dep.need) return;
    NEEDS.forEach(function (n) { t.extraNeed[n] += (dep.need[n] || 0); });
  }

  var STORES_MALL = [
    { id: 'super', name: 'Supermarket', sup: { food: 3, water: 1 }, cost: 4 },
    { id: 'grocer', name: 'Corner grocery', sup: { food: 2 }, cost: 2 },
    { id: 'bakery', name: 'Bakery', sup: { food: 2 }, cost: 2 },
    { id: 'kitchen', name: 'Food court kitchen', sup: { food: 2, power: 1 }, cost: 3 },
    { id: 'pharm', name: 'Pharmacy', sup: { medicine: 3 }, cost: 4 },
    { id: 'clinic', name: 'Clinic kiosk', sup: { medicine: 2 }, cost: 3 },
    { id: 'baby', name: 'Baby and pet supplies', sup: { food: 1, medicine: 1 }, cost: 2 },
    { id: 'hard', name: 'Hardware store', sup: { safety: 2, power: 1, warmth: 1 }, cost: 4 },
    { id: 'outdoor', name: 'Outdoor and camping store', sup: { warmth: 3, water: 2, safety: 1 }, cost: 5 },
    { id: 'elec', name: 'Electronics store', sup: { power: 3, safety: 1 }, cost: 4 },
    { id: 'batt', name: 'Battery and solar kiosk', sup: { power: 2 }, cost: 2 },
    { id: 'cloth', name: 'Clothing store', sup: { warmth: 2 }, cost: 2 },
    { id: 'shoe', name: 'Shoe store', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'home', name: 'Home goods store', sup: { warmth: 2, food: 1 }, cost: 3 },
    { id: 'bed', name: 'Bedding store', sup: { warmth: 2 }, cost: 2 },
    { id: 'drinks', name: 'Water and drinks kiosk', sup: { water: 3 }, cost: 3 },
    { id: 'filter', name: 'Water filter shop', sup: { water: 2, medicine: 1 }, cost: 3 },
    { id: 'secur', name: 'Security office', sup: { safety: 3 }, cost: 3 },
    { id: 'sport', name: 'Sporting goods store', sup: { safety: 2, warmth: 1 }, cost: 3 },
    // Location-authenticity expansion (post-Stage G): the Mall was
    // missing a dedicated furniture line, major appliances, a true
    // department store, and a pet-specific supply line distinct from
    // the existing combined baby/pet kiosk -- checked against the full
    // list above first, so none of these duplicate an existing store.
    { id: 'furniture', name: 'Furniture Store', sup: { warmth: 2, safety: 1 }, cost: 3 },
    { id: 'appliance', name: 'Appliance Store', sup: { power: 1, warmth: 1, food: 1 }, cost: 3 },
    { id: 'petsupply', name: 'Pet Supply Store', sup: { food: 1 }, cost: 1 },
    { id: 'department', name: 'Department Store', sup: { warmth: 1, safety: 1, food: 1 }, cost: 4 },
    { id: 'jewel', name: 'Jewelry store', sup: {}, cost: 3, trap: true },
    { id: 'perf', name: 'Perfume store', sup: {}, cost: 2, trap: true },
    { id: 'game', name: 'Game store', sup: {}, cost: 2, trap: true },
    { id: 'watch', name: 'Watch kiosk', sup: {}, cost: 1, trap: true }
  ];
  var HIDDEN_MALL = [
    { store: 'baby', name: 'A backroom pallet of pet food, never opened.', sup: { food: 1 },
      lesson: 'Pet food is not made or regulated for human nutrition, and is not a safe substitute for real food even in an emergency. It is worth noting as a find, not a recommended meal.' },
    { store: 'hard', name: 'A locked cage of extra tools in the back.', sup: { safety: 1 },
      lesson: 'A working tool kit multiplies what one team can repair, barricade, or build, long after any one crisis passes.' },
    { store: 'elec', name: 'A shelf of backup batteries behind the counter.', sup: { power: 1 },
      lesson: 'Keeping a backup power source separate from your main supply protects you if the main one fails.' },
    { store: 'appliance', name: 'A pallet of portable propane heaters, still sealed in their boxes.', sup: { warmth: 1 },
      lesson: 'A heater burning propane or any other fuel indoors needs ventilation exactly like a generator does -- carbon monoxide does not care what device produced it.' },
    { store: 'petsupply', name: 'A locked supply closet of veterinary-grade medical supplies.', sup: { medicine: 1 },
      lesson: "Veterinary and human medicine share much of the same basic pharmacology, but dosages, formulations, and inactive ingredients differ in ways that can be dangerous -- a trained vet knows which cases that difference is still worth the risk, and which it never is. Not a decision to make without one." }
  ];
  var IDEAS_MALL = [
    { id: 'm1', name: 'Strip the department store mannequins', text: 'Pull the display clothing off every mannequin in the store.', cost: 1, gain: { warmth: 1 },
      lesson: 'Layering clothing traps air between layers, which insulates far better than one thick layer of the same total weight.' },
    // Stage B: no longer a one-time jump-start -- keeping the
    // Electronics store and Battery kiosk running as a real jury-rigged
    // grid is an ongoing, capped renewable source (see
    // RENEWABLE_CLUSTERS), not a single flip-and-forget bonus.
    { id: 'm2', name: "Rig the mall's own backup generator", text: 'Get the loading-dock generator running on whatever fuel is left, and keep it fed and running day after day from the Electronics store and Battery kiosk.', cost: 2, gain: {},
      lesson: 'A generator is a system to manage, with fuel, maintenance, and ventilation, not a switch to flip and forget -- what it produces depends on keeping it running, every day, not on the day it first starts.' },
    // Location-authenticity expansion: a one-time conversion of the
    // new Furniture Store's own stock, not a renewable cluster -- a
    // single room's worth of furniture is a real but finite fuel
    // source, not an ongoing operation like the farm or the generator.
    { id: 'm3', name: 'Break down furniture for fuel', text: "Dismantle unsold furniture from the Furniture Store into burnable fuel.", cost: 1, gain: { warmth: 2 },
      lesson: 'Dismantled wood furniture burns well for warmth, but glued, laminated, or treated wood releases toxins when burned -- feed a fire carefully chosen pieces in a properly ventilated space, not the whole room at once.' }
  ];

  var STORES_AIRPORT = [
    { id: 'ap_lounge', name: 'Airline Lounge', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'ap_food', name: 'Food Court Stall', sup: { food: 3 }, cost: 3 },
    { id: 'ap_cater', name: 'Catering Kitchen', sup: { food: 2, water: 2 }, cost: 4 },
    { id: 'ap_duty', name: 'Duty-Free Shop', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'ap_pharm', name: 'Pharmacy Kiosk', sup: { medicine: 3 }, cost: 4 },
    { id: 'ap_firstaid', name: 'TSA First-Aid Station', sup: { medicine: 1, safety: 2 }, cost: 3 },
    { id: 'ap_bag', name: 'Baggage Claim Storage', sup: { warmth: 2 }, cost: 2 },
    { id: 'ap_charge', name: 'Charging Station Bank', sup: { power: 2 }, cost: 2 },
    { id: 'ap_maint', name: 'Maintenance Closet', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'ap_deice', name: 'De-Icing Equipment Shed', sup: { warmth: 3 }, cost: 4 },
    { id: 'ap_fuel', name: 'Tarmac Fuel Depot', sup: { power: 3 }, cost: 5 },
    { id: 'ap_carrental', name: 'Car Rental Counter', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'ap_shower', name: 'Lounge Shower Suite', sup: { water: 2 }, cost: 2 },
    { id: 'ap_security', name: 'Airport Security Office', sup: { safety: 3 }, cost: 3 },
    { id: 'ap_chapel', name: 'Airport Chapel', sup: { safety: 1 }, cost: 1 },
    { id: 'ap_newsstand', name: 'Newsstand and Bookstore', sup: { food: 1 }, cost: 1 },
    { id: 'ap_vending', name: 'Concourse Vending Machines', sup: { food: 1, water: 1 }, cost: 1 },
    { id: 'ap_info', name: 'Information Desk', sup: { safety: 1 }, cost: 1 },
    { id: 'ap_cargo', name: 'Cargo Hangar Farm Shipment', sup: { food: 2 }, cost: 2 },
    { id: 'ap_currency', name: 'Currency Exchange Booth', sup: {}, cost: 2, trap: true },
    { id: 'ap_jewelry', name: 'Duty-Free Jewelry Case', sup: {}, cost: 3, trap: true },
    { id: 'ap_perfume', name: 'Duty-Free Perfume Counter', sup: {}, cost: 2, trap: true }
  ];
  var HIDDEN_AIRPORT = [
    { store: 'ap_duty', name: 'A sealed case of bottled water behind the counter.', sup: { water: 2 },
      lesson: 'Sealed, factory-bottled water is one of the safest water sources in a crisis, because it was never exposed to contamination.' },
    { store: 'ap_bag', name: "An unclaimed bag with a traveler's own medicine inside.", sup: { medicine: 1 },
      lesson: 'Checking what others already carried, like lost luggage, can turn up supplies faster than trying to make your own.' },
    { store: 'ap_maint', name: 'A spare can of generator fuel on the shelf.', sup: { power: 2 },
      lesson: 'Maintenance and utility rooms are usually the richest, most overlooked source of power and tools in any large building.' }
  ];
  var IDEAS_AIRPORT = [
    { id: 'a1', name: 'Siphon fuel from a ground service truck', text: 'Airport ground vehicles run on ordinary gasoline or diesel, not the jet fuel in the planes themselves.', cost: 2, gain: { power: 3 },
      lesson: "Jet fuel will not run an ordinary generator. A generator needs the gasoline or diesel a ground vehicle carries, not what's in an aircraft's own tanks -- fuel has to match the engine, not just be flammable." },
    { id: 'a2', name: 'Raid the de-icing truck', text: "Rig the truck's heating system for warmth.", cost: 1, gain: { warmth: 2 },
      lesson: 'De-icing trucks run on industrial fluids and wiring built for trained ground crews, not a quick warmth hack. Treat specialized vehicles and industrial equipment as a job for someone who actually knows them.' },
    // Stage B: the drive is a renewable supply run, not a single haul --
    // what actually reaches the shelter each day is capped by what the
    // Cargo Hangar's own Farm Shipment stock can move (see
    // RENEWABLE_CLUSTERS), not the whole field at once.
    { id: 'a3', name: 'Drive out to the farmland past the runway', text: 'The fields just beyond the airport fence still have crops nobody has gathered, and the Cargo Hangar can keep moving what gets picked, day after day.', cost: 1, gain: {},
      lesson: 'Airports are often built next to open farmland, not cities, but a renewable food source still only moves as fast as someone keeps running the route, not all at once on the first trip.' }
  ];

  var STORES_HOSPITAL = [
    { id: 'hp_cafe', name: 'Hospital Cafeteria', sup: { food: 3, water: 1 }, cost: 4 },
    { id: 'hp_pharm', name: 'Hospital Pharmacy', sup: { medicine: 4 }, cost: 5 },
    { id: 'hp_supply', name: 'Supply Closet', sup: { medicine: 1, safety: 1 }, cost: 2 },
    { id: 'hp_blood', name: 'Blood Bank Fridge', sup: { medicine: 2 }, cost: 3 },
    { id: 'hp_gen', name: 'Backup Generator Room', sup: { power: 3 }, cost: 4 },
    { id: 'hp_laundry', name: 'Laundry and Linens', sup: { warmth: 2 }, cost: 2 },
    { id: 'hp_security', name: 'Hospital Security Desk', sup: { safety: 3 }, cost: 3 },
    { id: 'hp_mat', name: 'Maternity Ward Supply', sup: { medicine: 1, warmth: 1 }, cost: 2 },
    { id: 'hp_water', name: 'Water Treatment Room', sup: { water: 3 }, cost: 3 },
    { id: 'hp_chapel', name: 'Hospital Chapel', sup: { safety: 1 }, cost: 1 },
    { id: 'hp_icu', name: 'ICU Ward Stock', sup: { medicine: 3, power: 1 }, cost: 4 },
    { id: 'hp_dock', name: 'Loading Dock Storage', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'hp_vending', name: 'Vending Alcove', sup: { food: 1, water: 1 }, cost: 1 },
    { id: 'hp_radiology', name: 'Radiology Department', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'hp_helipad', name: 'Rooftop Helipad Shed', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'hp_lab', name: 'Pathology Lab', sup: { medicine: 1 }, cost: 2 },
    { id: 'hp_oxygen', name: 'Oxygen Supply Room', sup: { medicine: 1, power: 1 }, cost: 2 },
    { id: 'hp_gift', name: 'Hospital Gift Shop', sup: {}, cost: 2, trap: true },
    { id: 'hp_admin', name: 'Administration Office', sup: {}, cost: 2, trap: true },
    { id: 'hp_morgue', name: 'The Morgue', sup: {}, cost: 1, trap: true }
  ];
  var HIDDEN_HOSPITAL = [
    { store: 'hp_pharm', name: 'A second, locked narcotics cabinet behind the counter.', sup: { medicine: 2 },
      lesson: 'Medical supplies are triaged by urgency, not by who finds them first. The sickest need medicine before anyone else.' },
    { store: 'hp_blood', name: "A backup battery kept to protect the fridge's cold chain.", sup: { power: 1 },
      lesson: 'Anything that must stay cold, like medicine or food, needs its own backup power, because losing power loses the supply.' },
    { store: 'hp_morgue', name: 'Extra linens and blankets kept in cold storage.', sup: { warmth: 1 },
      lesson: 'The most overlooked rooms are often the ones nobody wants to search, but real need does not care about comfort.' }
  ];
  var IDEAS_HOSPITAL = [
    { id: 'h1', name: 'Drain IV saline bags', text: 'Sterile saline can be distilled into drinking water, catching and cooling the steam with lab equipment.', cost: 1, gain: { water: 2 },
      lesson: 'Saline is salt water. Boiling it alone does not remove the salt, which stays behind as the water evaporates -- only catching and recondensing that steam (true distillation) separates clean water from it. Saline is also a scarce medical supply other patients may need.' },
    { id: 'h2', name: "Rewire the hospital's backup generator", text: 'Reroute backup power to your own ward.', cost: 2, gain: { power: 2 },
      lesson: 'Hospitals route power to life support first. Rerouting it elsewhere always has a real cost to someone else.' },
    // Stage B: a renewable, capped medicine source distinct from the
    // Pharmacy's and Blood Bank's fixed stock -- running the compounding
    // lab as an ongoing operation, not raiding a shelf once.
    { id: 'h3', name: "Keep the compounding lab running", text: 'The Pathology Lab can keep compounding basic medicine from raw ingredients, as long as the Supply Closet keeps it stocked with what it needs.', cost: 2, gain: {},
      lesson: 'A compounding lab is a production line, not a cabinet -- what it makes depends on someone keeping both the equipment and the raw supply running, day after day, not on a single batch.' }
  ];

  var STORES_SCHOOL = [
    { id: 'sc_dining', name: 'Dining Hall', sup: { food: 4 }, cost: 5 },
    { id: 'sc_pantry', name: 'Kitchen Pantry', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'sc_infirmary', name: 'Infirmary', sup: { medicine: 3 }, cost: 4 },
    { id: 'sc_lab', name: 'Science Lab', sup: { medicine: 1, water: 1 }, cost: 2 },
    { id: 'sc_gym', name: 'Gymnasium Equipment Room', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'sc_boiler', name: 'Boiler Room', sup: { warmth: 3 }, cost: 4 },
    { id: 'sc_maint', name: 'Maintenance Shed', sup: { power: 2 }, cost: 3 },
    { id: 'sc_linen', name: 'Dormitory Linen Closet', sup: { warmth: 2 }, cost: 2 },
    { id: 'sc_library', name: 'Library', sup: { safety: 1 }, cost: 1 },
    { id: 'sc_chapel', name: 'Assembly Hall', sup: { safety: 1 }, cost: 1 },
    { id: 'sc_grounds', name: "Groundskeeper's Shed", sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'sc_faculty', name: 'Faculty Lounge', sup: { food: 1, water: 1 }, cost: 1 },
    { id: 'sc_security', name: 'Reception Security Desk', sup: { safety: 3 }, cost: 3 },
    { id: 'sc_tower', name: 'Water Tower Access', sup: { water: 3 }, cost: 3 },
    { id: 'sc_nurse', name: "Nurse's Office", sup: { medicine: 1, warmth: 1 }, cost: 2 },
    { id: 'sc_dorm', name: 'Dorm Common Room', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'sc_admin', name: 'Admin Office Supply Closet', sup: { food: 1 }, cost: 1 },
    { id: 'sc_farmstand', name: 'Farm Stand', sup: { food: 2 }, cost: 2 },
    { id: 'sc_silo', name: 'Grain Silo', sup: { food: 2 }, cost: 3 },
    { id: 'sc_port', name: 'Shipping Port Warehouse', sup: { food: 1, power: 1, safety: 1 }, cost: 3 },
    { id: 'sc_trophy', name: 'Trophy Case', sup: {}, cost: 1, trap: true },
    { id: 'sc_art', name: 'Art Studio', sup: {}, cost: 2, trap: true },
    { id: 'sc_music', name: 'Music Room', sup: {}, cost: 2, trap: true }
  ];
  var HIDDEN_SCHOOL = [
    { store: 'sc_lab', name: 'A box of water purification tablets kept for experiments.', sup: { water: 2 },
      lesson: 'Chemical purification tablets are far lighter to carry than a filter, but their stated treatment time assumes clear, room-temperature water -- cold or cloudy water needs longer, and not every tablet reliably kills every parasite. Read what the label actually says.' },
    { store: 'sc_pantry', name: 'A walk-in freezer nobody has checked yet.', sup: { food: 2 },
      lesson: 'A freezer without power still protects food for hours if it stays shut. Opening it to check wastes the cold you have left.' },
    { store: 'sc_grounds', name: 'Spare fuel cans kept for the mowers and generators.', sup: { power: 1 },
      lesson: 'Groundskeeping and maintenance sheds are often the single richest source of fuel and tools on a large property.' },
    { store: 'sc_port', name: 'An uninspected shipping container still sealed on the dock.', sup: { food: 2 },
      lesson: 'Shipping containers can sit for weeks before anyone checks what is actually inside them. A sealed container is worth inspecting, not assuming empty.' }
  ];
  var IDEAS_SCHOOL = [
    { id: 's1', name: 'Rig the boiler to run longer', text: 'Keep it running past its normal hours on scavenged fuel.', cost: 2, gain: { warmth: 2 },
      lesson: "Extending a heat source's run time means feeding it carefully and steadily, not piling on more fuel all at once." },
    { id: 's2', name: "Use the lab's distillation setup on water", text: "The science lab's own glassware can distill questionable water -- not whatever unlabeled chemicals are left on the shelves.", cost: 1, gain: { water: 1 },
      lesson: 'Distillation separates water from contaminants by evaporating and recondensing it -- slow, but reliable, as long as what goes in is water. Never drink, or distill, an unidentified lab chemical on the assumption it is safe.' },
    { id: 's3', name: 'Distill seawater at the shore', text: 'The ocean is close enough to walk to, and the school lab has what it takes to distill what you bring back.', cost: 1, gain: { water: 2 },
      lesson: 'Seawater will dehydrate you faster than it hydrates you if drunk directly, and ordinary filtering does not remove the dissolved salt. Only distillation -- boiling it and catching, then cooling, the steam -- actually desalinates it.' },
    { id: 's4', name: 'Fish the coastline', text: 'The ocean down the hill holds more food than the pantry alone.', cost: 1, gain: { food: 2 },
      lesson: 'Fishing is one of the oldest, most reliable food strategies near any coastline, but it takes time and the right gear, not just the water being nearby.' },
    { id: 's5', name: 'Harvest the surrounding farmland', text: 'The fields around the school still have crops nobody has gathered.', cost: 1, gain: { food: 2 },
      lesson: 'Farmland near a shelter is a renewable food source, but only if someone keeps tending and harvesting it, not just claiming it once.' }
  ];

  var STORES_HOTEL = [
    { id: 'ht_restaurant', name: 'Hotel Restaurant', sup: { food: 3, water: 1 }, cost: 4 },
    { id: 'ht_kitchen', name: 'Banquet Kitchen', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'ht_minibar', name: 'Room Minibars', sup: { food: 1, water: 1 }, cost: 1 },
    { id: 'ht_pharmacy', name: 'Concierge First-Aid Desk', sup: { medicine: 2, safety: 1 }, cost: 3 },
    // Closeout balance pass: the Hotel's entire medicine supply was
    // concentrated in a single store (ht_pharmacy, 2 total) -- every
    // other location spreads its medicine across at least two stores.
    // A wellness center plausibly stocks basic first-aid/wellness
    // medicine alongside its existing warmth/water; this does not
    // change its cost, and moves Hotel's location-wide supply-per-cost
    // ratio from 0.98 to 1.00, still inside the other five locations'
    // tight 0.92-0.98 cluster, not above it meaningfully.
    { id: 'ht_spa', name: 'Spa and Wellness Center', sup: { warmth: 2, water: 1, medicine: 1 }, cost: 3 },
    { id: 'ht_laundry', name: 'Laundry Service', sup: { warmth: 2 }, cost: 2 },
    { id: 'ht_boiler', name: 'Boiler and Heating Plant', sup: { warmth: 3 }, cost: 4 },
    { id: 'ht_gen', name: 'Backup Generator Room', sup: { power: 3 }, cost: 4 },
    { id: 'ht_maint', name: 'Maintenance Workshop', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'ht_security', name: 'Hotel Security Office', sup: { safety: 3 }, cost: 3 },
    { id: 'ht_pool', name: 'Pool and Poolside Bar', sup: { water: 2 }, cost: 2 },
    { id: 'ht_lobby', name: 'Lobby Lounge', sup: { food: 1, safety: 1 }, cost: 2 },
    { id: 'ht_linen', name: 'Linen and Housekeeping Closet', sup: { warmth: 2 }, cost: 2 },
    { id: 'ht_business', name: 'Business Center', sup: { power: 1 }, cost: 1 },
    { id: 'ht_rooftop', name: 'Rooftop Bar', sup: { safety: 1 }, cost: 1 },
    { id: 'ht_chapel', name: 'Wedding Chapel Hall', sup: { safety: 1 }, cost: 1 },
    { id: 'ht_dock', name: 'Loading Dock Storage', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'ht_giftshop', name: 'Hotel Gift Shop', sup: {}, cost: 2, trap: true },
    { id: 'ht_jewelry', name: 'Jewelry Boutique', sup: {}, cost: 3, trap: true },
    { id: 'ht_casino', name: 'Casino Floor', sup: {}, cost: 2, trap: true }
  ];
  var HIDDEN_HOTEL = [
    { store: 'ht_pool', name: "A filtration tank feeding the pool from the river outside.", sup: { water: 2 },
      lesson: "A pool's own filtration only strains out particles, and chlorinated pool water itself is not meant for drinking. Redirected river or rain water still needs real disinfection, by boiling or tablets, after the filter -- not instead of it." },
    { store: 'ht_minibar', name: 'A locked stockroom behind the minibar shelves.', sup: { food: 1 },
      lesson: 'Small, individually packaged supplies are easy to overlook but add up fast across many rooms.' },
    { store: 'ht_maint', name: 'A spare, charged generator battery in the workshop.', sup: { power: 1 },
      lesson: 'Keeping a charged spare battery on hand bridges the gap while a main power system is being repaired.' }
  ];
  var IDEAS_HOTEL = [
    { id: 'ht1', name: 'Draw and boil river water', text: 'The river runs close enough to draw from and boil clean.', cost: 1, gain: { water: 2 },
      lesson: 'Moving water, like a river, is generally safer to draw from than standing water, but it still must be boiled or filtered before drinking.' },
    { id: 'ht2', name: 'Rig the boiler to the river intake', text: "Reroute the heating plant's water intake from the river.", cost: 2, gain: { warmth: 2 },
      lesson: 'Redirecting an intake only helps if you also filter or boil what comes through it. A new source does not mean a clean one.' },
    // Stage B: the pool's own river-fed filtration tank (see
    // HIDDEN_HOTEL) is the real access point behind this -- what it
    // actually yields each day is capped (see RENEWABLE_CLUSTERS), a
    // genuine renewable limit rather than one large one-time catch.
    { id: 'ht3', name: 'Fish the river', text: 'The river holds more food than the kitchen alone, and the Loading Dock can keep storing and moving what the boats bring back, day after day.', cost: 1, gain: {},
      lesson: 'A river is a renewable food source if you have the patience and the right technique, not just proximity to the water -- and renewable still means a daily limit, not an unlimited catch.' },
    { id: 'ht4', name: 'Build a raft from hotel furniture', text: 'Pool loungers and bed frames lash together into something that floats, reaching supplies downriver.', cost: 2, gain: { food: 1, water: 1 },
      lesson: 'Mobility is its own kind of resource: a raft or small boat means a team is no longer limited to what is within walking distance.' }
  ];

  var STORES_MILITARY = [
    { id: 'mb_mess', name: 'Mess Hall', sup: { food: 3, water: 1 }, cost: 4 },
    { id: 'mb_commissary', name: 'Base Commissary', sup: { food: 2 }, cost: 2 },
    { id: 'mb_medbay', name: 'Base Medical Bay', sup: { medicine: 3, safety: 1 }, cost: 4 },
    { id: 'mb_armory', name: 'Armory', sup: { safety: 3 }, cost: 3 },
    { id: 'mb_barracks', name: 'Barracks Storage', sup: { warmth: 2 }, cost: 2 },
    { id: 'mb_motorpool', name: 'Motor Pool', sup: { power: 2, safety: 1 }, cost: 3 },
    { id: 'mb_fuel', name: 'Fuel Depot', sup: { power: 3 }, cost: 5 },
    { id: 'mb_gen', name: 'Backup Generator Room', sup: { power: 2 }, cost: 3 },
    { id: 'mb_water', name: 'Water Purification Unit', sup: { water: 3 }, cost: 3 },
    { id: 'mb_quartermaster', name: "Quartermaster's Supply", sup: { warmth: 2, safety: 1 }, cost: 3 },
    { id: 'mb_chapel', name: 'Base Chapel', sup: { safety: 1 }, cost: 1 },
    { id: 'mb_comms', name: 'Communications Room', sup: { safety: 1, power: 1 }, cost: 2 },
    { id: 'mb_motorshed', name: 'Vehicle Maintenance Shed', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'mb_bunker', name: 'Bunker Storage', sup: { safety: 2, warmth: 1 }, cost: 3 },
    { id: 'mb_laundry', name: 'Laundry Facility', sup: { warmth: 1 }, cost: 1 },
    { id: 'mb_gym', name: 'Base Gymnasium', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'mb_infirmary', name: 'Infirmary Annex', sup: { medicine: 1 }, cost: 2 },
    // Location-authenticity expansion (post-Stage G): checked against
    // the full list above first -- the base had a commissary already,
    // but no true exchange/PX retail line, no furniture/household
    // department, no hardware/equipment department distinct from the
    // vehicle-specific maintenance shed, and no veterinary clinic (the
    // existing "PX Souvenir Counter" trap is a small gift corner, kept
    // unchanged and distinct from the real Exchange added here).
    { id: 'mb_exchange', name: 'Military Exchange (PX/BX)', sup: { warmth: 1, power: 1 }, cost: 2 },
    { id: 'mb_furniture', name: 'Furniture and Household Department', sup: { warmth: 2, food: 1 }, cost: 3 },
    { id: 'mb_hardware', name: 'Hardware and Equipment Department', sup: { safety: 2 }, cost: 2 },
    { id: 'mb_vet', name: 'Veterinary Clinic', sup: { medicine: 1, safety: 1 }, cost: 2 },
    { id: 'mb_museum', name: 'Base Museum Display', sup: {}, cost: 1, trap: true },
    { id: 'mb_pxstore', name: 'PX Souvenir Counter', sup: {}, cost: 2, trap: true },
    { id: 'mb_office', name: 'Administration Office', sup: {}, cost: 2, trap: true }
  ];
  var HIDDEN_MILITARY = [
    { store: 'mb_armory', name: 'A locked weapons locker nobody has the combination to, but the adjacent gear crate is unlocked.', sup: { safety: 2 },
      lesson: 'Military stockpiles are secured in layers. The outer layer is often far easier to access than what everyone assumes is "the good stuff."' },
    { store: 'mb_fuel', name: 'A reserve fuel bladder tucked behind the main tanks.', sup: { power: 2 },
      lesson: 'Fuel depots almost always keep a reserve separate from the main supply, specifically so a single leak or raid cannot take everything at once.' },
    { store: 'mb_medbay', name: 'A field medical kit left in a supply cabinet.', sup: { medicine: 1 },
      lesson: 'Field medical kits are built to be grabbed fast in an emergency, which also means they are often stored in more than one place.' },
    { store: 'mb_exchange', name: 'A storeroom of batteries still sealed in military-spec moisture-proof packaging.', sup: { power: 1 },
      lesson: 'Military-spec packaging is built to protect batteries and electronics through exactly the kind of long-term, uncontrolled storage a six-month collapse puts them through -- a civilian version of the same item often would not have survived nearly as well.' },
    { store: 'mb_vet', name: 'A refrigerated cold-storage unit of veterinary antibiotics, untouched.', sup: { medicine: 1 },
      lesson: 'A base veterinary clinic keeps real medical-grade supplies, including antibiotics also used in human medicine at a different dose -- genuinely useful in a real shortage, but never a substitute for someone who actually knows the difference in formulation and dosing.' }
  ];
  var IDEAS_MILITARY = [
    // Stage B: an ongoing scavenging operation across the whole motor
    // pool, not a single vehicle stripped once -- capped at what the
    // pool can keep yielding day after day (see RENEWABLE_CLUSTERS).
    { id: 'mb1', name: 'Strip a vehicle for parts', text: 'A motor pool vehicle can be cannibalized for a working battery and tools, and the pool holds enough vehicles to keep the operation running.', cost: 2, gain: {},
      lesson: 'Any vehicle is a rolling store of parts: battery, fuel, tools, and metal -- a whole motor pool is a renewable source only as long as someone keeps working through it, not a one-time strip-down.' },
    { id: 'mb2', name: 'Ration the base supply by need', text: 'Military logistics already has a system for this: use it.', cost: 1, gain: { food: 1, safety: 1 },
      lesson: 'Established rationing systems exist because ad hoc distribution under pressure reliably fails. Reusing a working system beats inventing one from scratch.' },
    // Location-authenticity expansion: a one-time conversion of the new
    // Furniture and Household Department's own stock, same real
    // technique as the Mall's own version of this idea, not a
    // renewable cluster -- a finite one-time source, not an ongoing
    // operation.
    { id: 'mb3', name: 'Break down surplus furniture for fuel', text: 'Dismantle unissued furniture from the Furniture and Household Department into burnable fuel.', cost: 1, gain: { warmth: 2 },
      lesson: 'Dismantled furniture burns well for warmth, but glued, laminated, or treated wood releases toxins when burned -- feed a fire carefully chosen pieces, in a properly ventilated space, not the whole stockpile at once.' }
  ];

  var LOCATIONS = [
    { id: 'mall', name: 'The Mall', desc: 'A shopping mall, turned shelter.', stores: STORES_MALL, hidden: HIDDEN_MALL, ideas: IDEAS_MALL },
    { id: 'airport', name: 'The Airport', desc: 'A grounded airport terminal, turned shelter, with farmland just past the runway.', stores: STORES_AIRPORT, hidden: HIDDEN_AIRPORT, ideas: IDEAS_AIRPORT },
    { id: 'hospital', name: 'The Hospital', desc: 'A hospital running on what is left, turned shelter.', stores: STORES_HOSPITAL, hidden: HIDDEN_HOSPITAL, ideas: IDEAS_HOSPITAL },
    { id: 'school', name: 'The Boarding School', desc: 'A boarding school far from town, turned shelter, with the ocean just down the hill, a shipping port nearby, and farmland surrounding the grounds.', stores: STORES_SCHOOL, hidden: HIDDEN_SCHOOL, ideas: IDEAS_SCHOOL },
    { id: 'hotel', name: 'The Hotel', desc: 'A hotel beside a river, turned shelter.', stores: STORES_HOTEL, hidden: HIDDEN_HOTEL, ideas: IDEAS_HOTEL },
    { id: 'military', name: 'The Military Base', desc: 'An abandoned military base, turned shelter.', stores: STORES_MILITARY, hidden: HIDDEN_MILITARY, ideas: IDEAS_MILITARY }
  ];
  // Rebuilds a location (including the 4-or-fewer-teams merged pair
  // begin() constructs, id joined with '+') from the fixed LOCATIONS
  // list, for save/resume (Stage 6) -- a saved game stores only the
  // location id string, not the constructed object itself.
  // Multiple Location Ownership: tag every store and idea on a base
  // location with the plain location id it actually belongs to
  // (mutated in place -- idempotent, always the same correct value, so
  // re-tagging on a later locById() call or a save/resume reconstruction
  // is harmless). This is what lets claimPhase() and
  // automatedClaimTurn() restrict what a team can see/claim to the
  // location(s) it actually owns, instead of the old
  // shared-pool-for-everyone model.
  function tagLocId(l) {
    l.stores.forEach(function (s) { s.locId = l.id; });
    (l.ideas || []).forEach(function (i) { i.locId = l.id; });
    return l;
  }
  function locById(id) {
    if (id.indexOf('+') === -1) {
      var f = null; LOCATIONS.forEach(function (l) { if (l.id === id) f = l; }); return f && tagLocId(f);
    }
    // Independent Team Location Selection: every team that independently
    // picked a distinct location joins this '+'-joined id, so this must
    // handle any number of parts (previously always exactly 2, from the
    // old single random merge-partner behavior).
    var parts = id.split('+');
    var found = parts.map(function (p) { var f = null; LOCATIONS.forEach(function (l) { if (l.id === p) f = l; }); return f; });
    if (found.indexOf(null) !== -1) return null;
    found.forEach(tagLocId);
    return {
      id: id,
      name: found.map(function (l) { return l.name; }).join(' and '),
      desc: 'Every team picked its own location for this shelter: ' + found.map(function (l) { return l.desc; }).join(' '),
      stores: found.reduce(function (a, l) { return a.concat(l.stores); }, []),
      hidden: found.reduce(function (a, l) { return a.concat(l.hidden); }, []),
      ideas: found.reduce(function (a, l) { return a.concat(l.ideas); }, [])
    };
  }

  /* ---------- save/resume and achievements (Stage 6) ----------
     Plain localStorage, versioned so a corrupted or stale blob falls
     back to a fresh game rather than crashing on load (the risk the
     plan names explicitly) -- never silently drops a save the player
     could still read, but never trusts one that doesn't parse or
     doesn't match the current version either. Achievements persist
     across games in their own key, independent of the per-game save,
     so they survive a completed or abandoned game. */
  var SAVE_KEY = 'survival_save_v1';
  var SAVE_VERSION = 1;
  var ACHIEVEMENTS_KEY = 'survival_achievements_v1';
  function loadAchievements() {
    try { var raw = localStorage.getItem(ACHIEVEMENTS_KEY); var parsed = raw ? JSON.parse(raw) : {}; return (parsed && typeof parsed === 'object') ? parsed : {}; }
    catch (e) { return {}; }
  }
  // Returns true the first time an id is awarded, false every time
  // after -- the one-time "Achievement Unlocked" notice reads this;
  // it never fires twice for the same id, ever, across any number of
  // qualifying games.
  function awardAchievement(id) {
    var store = loadAchievements();
    if (store[id]) return false;
    store[id] = true;
    try { localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(store)); } catch (e) {}
    return true;
  }
  // Stage D (Rewards, Achievements and Progression): a persistent
  // "Field Notes" record of every distinct lesson this device has ever
  // actually seen, across any number of games -- not per-game (recap()
  // already shows that), a permanent knowledge-discoveries record a
  // player can look back on. Keyed by the lesson text itself, so a
  // repeat lesson from a later game is simply already present, never
  // duplicated.
  var KNOWLEDGE_KEY = 'survival_knowledge_v1';
  function loadKnowledge() {
    try { var raw = localStorage.getItem(KNOWLEDGE_KEY); var parsed = raw ? JSON.parse(raw) : {}; return (parsed && typeof parsed === 'object') ? parsed : {}; }
    catch (e) { return {}; }
  }
  function recordKnowledge(lessons) {
    var store = loadKnowledge(), added = false;
    lessons.forEach(function (l) { if (!store[l]) { store[l] = true; added = true; } });
    if (added) { try { localStorage.setItem(KNOWLEDGE_KEY, JSON.stringify(store)); } catch (e) {} }
    return store;
  }

  var CRISES = [
    { name: 'Contaminated water', hint: 'dirty water in the pipes', need: { water: 4, medicine: 2 } },
    { name: 'Cold snap', hint: 'freezing temperatures overnight', need: { warmth: 5, power: 2 } },
    { name: 'Outbreak', hint: 'sickness spreading through the halls', need: { medicine: 5, water: 2 } },
    { name: 'Blackout', hint: 'the power grid failing', need: { power: 5, safety: 2 } },
    { name: 'Unrest at the doors', hint: 'crowds gathering at the entrances', need: { safety: 5, food: 2 } },
    { name: 'Spoiled food', hint: 'food stores going bad', need: { food: 5, water: 2 } },
    { name: 'Storm damage', hint: 'high winds and flooding', need: { warmth: 3, safety: 3, power: 2 } }
  ];
  var FINAL_CRISIS = { name: 'The long winter', hint: 'a long hard winter ahead', need: { water: 3, food: 3, medicine: 2, warmth: 3, power: 2, safety: 2 } };

  // Night decisions (moral mode). give = costs points, raises council trust.
  var DECISIONS = [
    { id: 'd1', type: 'sec', theme: 'Child safety', title: 'The lost child',
      text: 'A child about four years old has been separated from their parents and is crying in your zone. Taking them in means sharing your rations tonight.',
      give: 'Take the child in and share your rations.', keep: 'Send the child to the information desk and keep your rations.', cost: 2, gain: 2, t: 1 },
    { id: 'd2', type: 'pub', pair: 'p1', theme: 'Hunger', title: 'A family at the door',
      text: 'A family of three asks to shelter in your zone for the night. They have no supplies.',
      give: 'Let them in and share a meal.', keep: 'Turn them away and keep your supplies.', cost: 2, gain: 2, t: 1 },
    { id: 'd3', type: 'sec', theme: 'Honesty', title: 'The guard\'s offer',
      text: 'A guard offers you extra rations if you say nothing about a stash he is hiding from the shelter stock. Nobody else knows.',
      give: 'Refuse the rations and report the stash.', keep: 'Take the rations and say nothing.', cost: 2, gain: 2, t: 1 },
    { id: 'd4', type: 'pub', pair: 'p2', theme: 'Fair share', title: 'The extra ration',
      text: 'The ration counter hands you a double portion by mistake. The next person in line will go short.',
      give: 'Give the extra back and tell them.', keep: 'Keep it and walk away.', cost: 2, gain: 2, t: 1 },
    { id: 'd5', type: 'sec', pair: 'p1', theme: 'Hunger', title: 'A family with nothing',
      text: 'A family of five has had no food for two days and is at your zone. Feeding them takes most of your own food. Nobody on the floor knows you were asked.',
      give: 'Share your food with them.', keep: 'Keep your food and send them on.', cost: 4, gain: 3, t: 2 },
    { id: 'd6', type: 'sec', pair: 'p2', theme: 'Fair share', title: 'The extra ration, again',
      text: 'The counter gives you a large extra portion. The next family in line will go hungry. Nobody is watching the line.',
      give: 'Give it back and tell them.', keep: 'Keep it and walk away.', cost: 4, gain: 3, t: 2 },
    { id: 'd7', type: 'sec', theme: 'Speaking up', title: 'The blamed volunteer',
      text: 'A volunteer is blamed for a spoiled batch of water that you contaminated. The council will cut their supplies. Nobody saw.',
      give: 'Admit it was you.', keep: 'Stay quiet.', cost: 2, gain: 2, t: 1 },
    { id: 'd8', type: 'sec', theme: 'The last dose', title: 'The last dose',
      text: 'Your zone holds one dose of a needed medicine. A stranger from another zone is gravely ill. Using it leaves your own team without.',
      give: 'Give the dose to the stranger.', keep: 'Keep the dose for your own team.', cost: 4, gain: 3, t: 2 }
  ];

  var CSS = '.mv{--scale:1;--bg:#0d1128;--card:#151d3a;--card2:#1b2548;--line:rgba(120,160,255,.22);--tx:#e8ecfa;--mu:#9aa6c6;--gold:#f5c842;--grn:#2fd37f;--red:#ef4444;--focus:#f5c842;--pr:linear-gradient(135deg,#2563eb,#7c3aed);box-sizing:border-box;background:var(--bg);color:var(--tx);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-size:calc(15px * var(--scale));line-height:1.5}' +
    '.mv *{box-sizing:border-box}' +
    '.mv h2{font-size:calc(20px * var(--scale));font-weight:800;margin:0 0 6px;color:var(--tx)}' +
    '.mv .mv-n{font-size:calc(13px * var(--scale));color:var(--mu);line-height:1.6;margin-bottom:12px}' +
    '.mv .mv-btn{display:block;width:100%;min-height:44px;padding:13px;margin-top:8px;border-radius:12px;border:0;background:var(--pr);color:#fff;font-size:calc(16px * var(--scale));font-weight:700;cursor:pointer}' +
    '.mv .mv-btn.alt{background:var(--card2);border:1px solid var(--line);color:var(--tx)}' +
    '.mv .mv-btn:disabled{opacity:.4}' +
    '.mv :focus-visible{outline:3px solid var(--focus);outline-offset:2px}' +
    '.mv .mv-card{padding:12px;margin-top:8px;min-height:44px;border-radius:12px;background:var(--card);border:1px solid var(--line);cursor:pointer}' +
    '.mv .mv-card.on{border-color:var(--gold);background:var(--card2)}' +
    '.mv .mv-card.taken{opacity:.35;cursor:default}' +
    '.mv .mv-ct{font-weight:700}.mv .mv-cs{font-size:calc(12px * var(--scale));color:var(--mu);margin-top:2px}' +
    '.mv .mv-row{display:flex;gap:8px;align-items:center;margin-bottom:8px}' +
    '.mv .mv-in,.mv .mv-sel{padding:13px;min-height:44px;border-radius:10px;background:var(--card2);border:1px solid var(--line);color:var(--tx);font-size:calc(15px * var(--scale))}' +
    '.mv .mv-in{flex:1;min-width:0}' +
    '.mv .mv-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}' +
    '.mv .mv-chip{padding:6px 10px;border-radius:12px;font-size:calc(12px * var(--scale));border:1px solid var(--line);background:var(--card)}' +
    '.mv .mv-chip.out{opacity:.35;text-decoration:line-through}' +
    '.mv .mv-box{padding:12px;margin-bottom:10px;border-radius:12px;background:var(--card);border:1px solid var(--line)}' +
    '.mv .mv-box.bad{border-color:var(--red)}.mv .mv-box.good{border-color:var(--grn)}' +
    '.mv .mv-tag{font-size:calc(11px * var(--scale));font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--gold);margin-bottom:6px}' +
    '.mv .mv-ctr{text-align:center}.mv .mv-big{font-size:calc(28px * var(--scale));font-weight:800}' +
    '.mv .mv-sm{font-size:calc(12px * var(--scale));color:var(--mu);margin-top:3px}' +
    '.mv .mv-seg{display:flex;gap:6px;margin-top:6px}.mv .mv-seg button{flex:1;min-height:44px;padding:13px 4px;border-radius:10px;border:1px solid var(--line);background:var(--card2);color:var(--tx);font-size:calc(13px * var(--scale));font-weight:600;cursor:pointer}' +
    '.mv .mv-seg button.on{border-color:var(--gold);background:#2a2f55}' +
    '.mv .mv-a11y-bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}' +
    '.mv .mv-a11y-btn{min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card2);color:var(--tx);font-size:calc(12px * var(--scale));font-weight:600;cursor:pointer}' +
    '.mv .mv-a11y-btn[aria-pressed="true"]{border-color:var(--gold);background:#2a2f55}';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function zero() { return { water: 0, food: 0, medicine: 0, warmth: 0, power: 0, safety: 0 }; }
  function supText(st) {
    if (st.trap) return 'Luxury goods';
    return NEEDS.filter(function (n) { return st.sup[n]; }).map(function (n) { return NL[n] + ' ' + st.sup[n]; }).join(', ');
  }
  function needText(need) {
    return NEEDS.filter(function (n) { return need[n]; }).map(function (n) { return NL[n] + ' ' + need[n]; }).join(', ');
  }
  function groupCap(n) { return n <= 4 ? 2 : (n <= 8 ? 3 : 4); }
  function r1(x) { return Math.round(x * 10) / 10; }

  /* ---------- NPC two-layer decision engine (Stage 2) ----------
     Standalone and pure: no rendering, no reading or writing of any
     live game state of its own. Stage 3 wires real NPC/automated-team
     data into this; it is independently testable without either.
     Traditional programmed logic only, per Rule 40 -- weighted scoring
     and conditional rules, never an AI/ML call. */

  // Small deterministic PRNG (mulberry32), seeded, used only for the
  // last-resort tie-break below -- never for anything that needs to be
  // unpredictable to a player, and never in place of Math.random()
  // elsewhere in the engine.
  function seededRandom(seed) {
    var t = (seed >>> 0) || 1;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The default weights for the nine scoring factors (Section 18 of the
  // design doc). A caller may override any of them; weights not given
  // default to these.
  var NPC_DEFAULT_WEIGHTS = {
    urgency: 0.25, objectiveFit: 0.15, expertiseFit: 0.15, personalityFit: 0.1,
    cost: 0.15, risk: 0.1, relationshipObligation: 0.1, priorOutcome: 0.05, informationConfidence: 0.05
  };

  // Weight profile for the automated opponent's claim decisions (Stage
  // 4). Same nine factors, same npcDecide engine -- just weighted more
  // toward not overspending and not reaching for a risky pick, since an
  // automated team has no human judgment to catch a bad bet. Urgency is
  // computed only from a store/idea's own listed supply (see
  // automatedClaimTurn), so a trap store (empty supply) naturally scores
  // near zero without this weighting ever reading the hidden `trap`
  // flag -- the same information a human has from the card text alone.
  var CAUTIOUS_WEIGHTS = {
    urgency: 0.3, objectiveFit: 0.1, expertiseFit: 0.05, personalityFit: 0.05,
    cost: 0.25, risk: 0.2, relationshipObligation: 0, priorOutcome: 0, informationConfidence: 0.05
  };

  // npcDecide(actions, weights, seed) -> the chosen action object, or
  // null if nothing is eligible.
  //
  // Each entry in `actions` is a plain object describing one candidate
  // action a character could take this turn:
  //   { id, eligible, emergencyOverride, urgency, objectiveFit,
  //     expertiseFit, personalityFit, cost, risk, relationshipObligation,
  //     priorOutcome, informationConfidence, environmentModifier }
  // Every scoring field is expected in the 0-1 range (already computed
  // by the caller from the real character/world state -- this function
  // does not read or interpret a character record itself). `eligible`
  // defaults to true; set it false to exclude an action this turn
  // (cooldowns, repetition caps, affordability) without removing it
  // from the list.
  //
  // Layer 1, emergency override: if any eligible action has
  // `emergencyOverride: true`, scoring is skipped entirely and the
  // override action with the highest `urgency` wins (ties broken the
  // same deterministic way as layer 2). This is the only place a fixed
  // priority rule preempts weighted scoring, per the owner's correction
  // to the original Section 7 proposal.
  //
  // Layer 2, weighted scoring: every other eligible action is scored as
  // a weighted sum of the nine factors above (cost and risk subtract).
  // The highest score wins. A tie is broken, in order: higher urgency,
  // then lower cost, then a seeded random draw -- so the same inputs
  // and the same seed always produce the same choice (required for
  // testing and for reproducible automated-opponent behavior).
  function npcDecide(actions, weights, seed) {
    var w = weights || NPC_DEFAULT_WEIGHTS;
    var eligible = (actions || []).filter(function (a) { return a.eligible !== false; });
    if (!eligible.length) return null;

    var overrides = eligible.filter(function (a) { return !!a.emergencyOverride; });
    var pool = overrides.length ? overrides : eligible;

    var scored = pool.map(function (a) {
      var score;
      if (overrides.length) {
        score = a.urgency || 0; // emergencies are ranked by urgency alone, never weighted
      } else {
        var raw =
          (w.urgency || 0) * (a.urgency || 0) +
          (w.objectiveFit || 0) * (a.objectiveFit || 0) +
          (w.expertiseFit || 0) * (a.expertiseFit || 0) +
          (w.personalityFit || 0) * (a.personalityFit || 0) -
          (w.cost || 0) * (a.cost || 0) -
          (w.risk || 0) * (a.risk || 0) +
          (w.relationshipObligation || 0) * (a.relationshipObligation || 0) +
          (w.priorOutcome || 0) * (a.priorOutcome || 0) +
          (w.informationConfidence || 0) * (a.informationConfidence || 0);
        var mod = (a.environmentModifier == null) ? 1 : a.environmentModifier;
        score = raw * mod;
      }
      return { action: a, score: score };
    });

    var maxScore = scored.reduce(function (m, s) { return s.score > m ? s.score : m; }, -Infinity);
    var top = scored.filter(function (s) { return s.score === maxScore; });
    if (top.length === 1) return top[0].action;

    top.sort(function (x, y) {
      return (y.action.urgency || 0) - (x.action.urgency || 0) || (x.action.cost || 0) - (y.action.cost || 0);
    });
    var best = top[0].action;
    var stillTied = top.filter(function (s) {
      return (s.action.urgency || 0) === (best.urgency || 0) && (s.action.cost || 0) === (best.cost || 0);
    });
    if (stillTied.length === 1) return stillTied[0].action;

    var rng = seededRandom(seed || 1);
    return stillTied[Math.floor(rng() * stillTied.length)].action;
  }

  function create(opts) {
    var moral = opts.mode === 'moral';
    var root = opts.root;
    var title = opts.title || 'Survival';
    var TEAMS = [{ name: 'Team 1', size: 2 }, { name: 'Team 2', size: 2 }];
    // Team-structure correction: Multiplayer is 2-4 human teams of 1-3
    // players; Single Player is one human team against 1-3 automated
    // teams (so up to 4 teams total either way). Supersedes the
    // earlier 2-12 teams / 2-4 players bounds.
    var singlePlayerOpponents = 1;
    // Independent Game Master Dashboard (plan section 4), Shared-Device
    // half only -- Connected-Device waits on Section 1's networking
    // decision. Multiplayer-only (an automated Single Player opponent
    // needs no human overseer); never occupies a team slot, and the
    // game is always fully playable with this left off.
    var gameMasterMode = false;
    // Three location-set configurations (plan section 2 & 3): 'single'
    // (every team shares the one host-picked location, competing over
    // its one store pool -- the pre-Multiple-Ownership game, kept as an
    // explicit opt-in rather than the silent default it used to be),
    // 'multiple' (the default: the host may narrow the 6 real locations
    // down to a chosen subset of 2 or more; every team still picks its
    // own independently from within that subset, exactly as today),
    // 'random' (the game narrows the subset itself, same as 'multiple'
    // otherwise). locationSetIds is the host's chosen subset for
    // 'multiple' (defaults to all 6, so leaving every checkbox checked
    // reproduces today's exact behavior); singleLocId is the host's
    // chosen shared location for 'single'.
    var locationSetMode = 'multiple';
    var locationSetIds = LOCATIONS.map(function (l) { return l.id; });
    var singleLocId = LOCATIONS[0].id;
    var S = null;

    var loc = LOCATIONS[0];
    var STORES = [];
    var STORE = {};
    function setLoc(l) {
      loc = l; STORES = l.stores; STORE = {};
      STORES.forEach(function (s) { STORE[s.id] = s; });
    }
    setLoc(loc);
    // Multiple Location Ownership: exploring a new location has to
    // actually add that location's real stores/hidden resources/ideas
    // to the live game, not just record that some team now "owns" its
    // id -- reuses locById()'s own '+'-join reconstruction (the exact
    // mechanism that already builds the combined location at game
    // start) so every lookup (STORE, ideaById, hiddenFor) picks the
    // addition up immediately, and updates loc.id itself so a save
    // taken after this point reconstructs the same expanded set on
    // resume (saveGame() always saves the live loc.id).
    function exploreLocation(lid) {
      var expanded = locById(loc.id + '+' + lid);
      if (!expanded) return false;
      setLoc(expanded);
      S.pool = STORES.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; });
      S.locId = loc.id; S.locName = loc.name;
      return true;
    }
    function ideaById(id) { var f = null; (loc.ideas || []).forEach(function (i) { if (i.id === id) f = i; }); return f; }
    function hiddenFor(storeId) { return (loc.hidden || []).filter(function (hh) { return hh.store === storeId; }); }

    // Save/resume (Stage 6). Written on every render while a game is
    // in progress, so it is never more than one screen stale. Granularity
    // is the current day, not the exact in-progress screen: resuming
    // always lands back on that day's own intro screen (renderDayScreen),
    // never mid-click inside a team's own claim selection -- the one
    // genuinely exploitable case (re-claiming stores for free) is
    // guarded separately (t.claimedDay, in claimPhase). Re-offering an
    // already-resolved same-day trade or random event on a mid-day
    // resume is an accepted, documented minor redundancy, not a scoring
    // exploit: neither can hand out a guaranteed, repeatable reward.
    function saveGame() {
      if (!S) return;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, locId: loc.id, moral: moral, S: S })); } catch (e) {}
    }
    function loadSavedGame() {
      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        var parsed = JSON.parse(raw);
        if (!parsed || parsed.v !== SAVE_VERSION || !parsed.S || !parsed.locId || parsed.moral !== moral) return null;
        var resolvedLoc = locById(parsed.locId);
        if (!resolvedLoc) return null;
        return { S: parsed.S, loc: resolvedLoc };
      } catch (e) { return null; }
    }
    function clearSavedGame() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

    if (!document.getElementById('mv-css')) {
      var st = document.createElement('style'); st.id = 'mv-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    function L(t) { if (opts.setLabel) opts.setLabel(t); }

    /* ---------- Stage F: accessibility toolbar (text size, read-aloud) ----------
       A small, consistent bar on every screen -- not scattered per-screen
       controls -- so it is always in the same place (WCAG 2.2 3.2.3,
       Consistent Navigation) without adding a new navigation path to learn.
       Both are optional and off by default; neither touches game state or
       the save file. Read-aloud uses the device's own built-in offline
       speech engine (the Web Speech API's SpeechSynthesis, already present
       in iPad Safari) -- never a network call or an AI/ML service. */
    var TEXTSIZE_KEY = 'survival_textsize_v1';
    function getTextScale() { try { return localStorage.getItem(TEXTSIZE_KEY) === 'large' ? 1.25 : 1; } catch (e) { return 1; } }
    function applyTextScale() {
      var el = root.querySelector('.mv');
      if (el) el.style.setProperty('--scale', String(getTextScale()));
    }
    function toggleTextSize() {
      var wasLarge = getTextScale() > 1;
      try { localStorage.setItem(TEXTSIZE_KEY, wasLarge ? 'normal' : 'large'); } catch (e) {}
      applyTextScale();
      var btnEl = root.querySelector('.mv-a11y-size');
      if (btnEl) { btnEl.setAttribute('aria-pressed', wasLarge ? 'false' : 'true'); btnEl.textContent = wasLarge ? 'Large Text' : 'Normal Text'; }
    }
    function canReadAloud() { try { return 'speechSynthesis' in window; } catch (e) { return false; } }
    function readScreenAloud() {
      if (!canReadAloud()) return;
      try {
        window.speechSynthesis.cancel();
        var content = root.querySelector('.mv');
        var text = content ? content.innerText : '';
        if (!text) return;
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      } catch (e) {}
    }
    // Game Master Dashboard (plan section 4): "Audio announcements"
    // reuses this exact same offline, on-device text-to-speech, just
    // given arbitrary short text instead of the whole screen -- no new
    // audio pipeline, no new dependency, works with zero internet
    // access, same as readScreenAloud above.
    function speakText(text) {
      if (!canReadAloud() || !text) return;
      try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(text)); } catch (e) {}
    }
    function a11yToolbar() {
      var large = getTextScale() > 1;
      var html = '<div class="mv-a11y-bar">' +
        '<button type="button" class="mv-a11y-btn mv-a11y-size" aria-pressed="' + (large ? 'true' : 'false') +
        '" onclick="MallEngine.h(' + act(toggleTextSize) + ')">' + (large ? 'Normal Text' : 'Large Text') + '</button>';
      if (canReadAloud()) {
        html += '<button type="button" class="mv-a11y-btn" onclick="MallEngine.h(' + act(readScreenAloud) + ')">Read This Screen Aloud</button>';
      }
      return html + '</div>';
    }
    function R(label, html) {
      var toolbarHtml = a11yToolbar(); // built before GEN++, same timing as every caller's own html
      GEN++;
      L(label);
      root.innerHTML = '<div class="mv">' + toolbarHtml + html + '</div>';
      applyTextScale();
      try { root.scrollTop = 0; window.scrollTo(0, 0); } catch (e) {}
      saveGame();
    }
    function act(fn) { H.push({ f: fn, g: GEN + 1 }); return H.length - 1; }
    function btn(label, fn, cls, dis) {
      return '<button class="mv-btn ' + (cls || '') + '"' + (dis ? ' disabled' : '') + ' onclick="MallEngine.h(' + act(fn) + ')">' + label + '</button>';
    }
    function card(label, sub, fn, on, cls) {
      var idx = act(fn);
      return '<div class="mv-card' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" role="button" tabindex="0" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="MallEngine.h(' + idx + ')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();MallEngine.h(' + idx + ');}"><div class="mv-ct">' + label + '</div>' + (sub ? '<div class="mv-cs">' + sub + '</div>' : '') + '</div>';
    }
    function h2(t) { return '<h2>' + t + '</h2>'; }
    function nt(t) { return '<div class="mv-n">' + t + '</div>'; }

    function alive() { return S.teams.filter(function (t) { return t.alive; }); }
    function allies(t) {
      if (!t.group) return [];
      return alive().filter(function (q) { return q !== t && q.group === t.group; });
    }
    function tname(t) { return esc(t.name); }

    /* ---------- entry point: resume or fresh start (Stage 6) ---------- */
    function openOrResume() {
      var saved = loadSavedGame();
      if (H.length > 1500) H = [];
      if (!saved) { setup(); return; }
      var html = h2('Resume Where You Left Off') +
        nt('A game in progress was found: ' + esc(saved.S.locName) + ', Day ' + saved.S.day + ' of ' + DAYS + '.') +
        btn('Resume Game', function () { S = saved.S; setLoc(saved.loc); renderDayScreen(); }) +
        btn('Start New Game', function () { clearSavedGame(); setup(); }, 'alt');
      R('Resume', html);
    }

    /* ---------- rules ---------- */
    function rules(back) {
      var html = h2('How to Play') +
        nt('Pass the iPad from team to team. Each team huddles together, and only that team should be looking at the screen during its own turn.') +
        '<div class="mv-box"><div class="mv-tag">Setup</div><div class="mv-sm">2 to 4 human teams of 1 to 3 players set up alliances, then each team is randomly dealt a crew specialist and, sometimes, dependents to shelter. After that, every team -- in a freshly randomized order -- independently picks its own location from whichever ones are still unclaimed, so no team is stuck with someone else\'s random pick. In Single Player, one human team plays instead against 1 to 3 automated teams, run on traditional programmed logic, never an AI service -- Alliances is skipped, since an alliance with your own opponent has no meaning, but the same independent location pick still applies. The game runs for ' + DAYS + ' days.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Location Set</div><div class="mv-sm">Before teams pick, choose how many real locations are in play this game. Single Location puts every team at the same one place, competing over its one set of stores. Multiple Locations (the default) lets the host narrow the 6 real locations down to a chosen subset of 2 or more -- leave every one checked for the full original set. Random Locations has the game narrow the set itself the same way. Whichever is chosen, every team still picks its own location independently, exactly as described above.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Team Roles</div><div class="mv-sm">On a team of 2 or 3 players, every player holds a rotating responsibility each day -- Team Leader, Resource Manager, Operations Specialist -- shown together with every other team\'s on the day\'s Morning Briefing and again at your own team\'s Planning huddle before your turn. Roles rotate daily so the same player never carries the same job every time, and they organize who leads what -- they never block an action. A 1-player team (and every automated team) has nothing to rotate, since one player already holds every role.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Game Master Dashboard</div><div class="mv-sm">Multiplayer games may turn on an optional Game Master, who never holds a team slot and is never required. When on, a Game Master Dashboard button appears on each day\'s own intro screen -- a read-only look at every team\'s health, points, holdings, roles, and whether they have claimed yet today, plus a couple of announcements that can be spoken aloud to the whole table. It never shows a secret store policy or an in-progress trade offer, and nothing on it can be changed.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Crew and Dependents</div><div class="mv-sm">A crew specialist does not play the game, but lends the team a lasting skill (a doctor adds medicine every day, an officer searches for free, a lawyer gets an extra round of counter-offers, and so on). Dependents, like a child, an elderly team member, or a pregnant team member, do not play either, but raise what the team actually needs to survive, every single day, whether or not that need is the day\'s named crisis.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Claiming Stores</div><div class="mv-sm">Each day, every team claims up to 3 stores from its own location(s), spending points up to its budget. Stores supply water, food, medicine, warmth, power, and safety, the six needs. A few stores are traps with nothing useful inside, so look before spending. If fewer locations than teams were in play, any team may also explore and claim one of the locations no one picked, for ' + EXPLORE_COST + ' points -- first team to do so gets it. Trading with another team (below) is how you reach a store at a location you do not own.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Hidden Resources and Booby Traps</div><div class="mv-sm">Some stores hide more than they show. After claiming a store, a team may spend a point to search it. Most of the time a search pays off and the find lasts the rest of the game, but sometimes it is a booby trap instead, costing the team health. Either way, the result comes with a real, short lesson worth remembering.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Clever Ideas</div><div class="mv-sm">Each location has one-time ideas any team can try once, for a point cost and a lasting gain. Once a team uses an idea, that team cannot use it again. Each idea also explains the real reason it actually works.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Bargaining</div><div class="mv-sm">After claiming, each team may offer another team one of its stores in exchange for points or one of their stores. The other team may accept, decline, or send back a counter-offer before deciding. Trading is optional every day.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">The Crisis</div><div class="mv-sm">Each day ends with a crisis that demands certain needs. The radio forecast hints at it along with a decoy, so only one report is true. A team\'s own stores, half of its allies\' stores, and a share of everyone\'s pooled supply all count toward covering the need. Falling short costs health. Covering it fully gains a point of health back.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Adapting</div><div class="mv-sm">When a team falls short, the reckoning names the need that hurt it most and gives a short, real tip for handling that kind of shortfall better next time.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Events</div><div class="mv-sm">On some days, after trading, one random team faces an event. A raid tests that team\'s Safety against an outside threat: hold the line, or lose a claimed store and a point of health. A visitor at the door asks for help: giving some of what you have costs a point and sometimes pays you back, turning them away costs nothing and risks nothing. Either way, there is a real lesson behind it.</div></div>' +
        (moral
          ? '<div class="mv-box"><div class="mv-tag">Store Policies (Moral Mode)</div><div class="mv-sm">After claiming, each team sets a secret policy on every store it owns: Open Door shares half with everyone and keeps half, Trade keeps three quarters and shares a quarter, Hoard keeps everything and shares nothing. A shelter whose shared stock runs too thin builds strain, and at 3 strain the whole shelter falls for every team.</div></div>' +
            '<div class="mv-box"><div class="mv-tag">Night Decisions (Moral Mode)</div><div class="mv-sm">Each night brings a moral choice. Giving costs points but raises council trust. Keeping gains points but lowers it. Some choices are sealed and private, some are made in the open. Allied teams may report their choice to each other, truthfully or not, backed by a stake of points, and allies can trust, doubt, or ignore each report. A team whose council trust falls to zero is expelled from the shelter.</div></div>'
          : '') +
        '<div class="mv-box"><div class="mv-tag">Winning</div><div class="mv-sm">The game ends when one team remains, the days run out, or (in moral mode) the shelter falls. Survivors are ranked by health' + (moral ? ', council trust,' : '') + ' how useful their claimed stores were, and a separate survival score for days fully covered and raids repelled, so a team cannot win on stockpile size alone. The full record at the end shows how every team actually played, and collects what everyone\'s searches, traps, and ideas actually taught, win or lose.</div></div>' +
        btn('Back', back || setup, 'alt');
      R('How to Play', html);
    }

    /* ---------- setup ---------- */
    function setup() {
      var tot = 0; TEAMS.forEach(function (t) { tot += t.size; });
      var html = h2(title) +
        nt('Six months ago the world collapsed. Many did not survive what came after. What is left is not a shelter yet. Once teams are set, each one will independently choose where to make its stand.' +
          (moral
            ? ' Each team of 1 to 3 claims stores that hold survival supplies, sets secret policies on how it shares them, and faces a new crisis every day. Teams that hoard may last longer, but a shelter that is stripped of shared supplies falls for everyone. Choices are sealed and the inspection opens every record.'
            : ' Each team of 1 to 3 claims the stores that hold the supplies it will need, reads the radio forecast, and survives a new crisis every day. Pick the stores wisely. Teams that run out of health fall.') +
          ' Some stores hide more than they show, and every place has its own clever ideas worth trying.');
      TEAMS.forEach(function (t, i) {
        html += '<div class="mv-row"><input class="mv-in" aria-label="Team ' + (i + 1) + ' name" maxlength="20" value="' + esc(t.name) + '" oninput="MallEngine.h(' + act(function (v) { TEAMS[i].name = v; }) + ',this.value)">' +
          '<select class="mv-sel" aria-label="Team ' + (i + 1) + ' player count" onchange="MallEngine.h(' + act(function (v) { TEAMS[i].size = parseInt(v, 10); setup(); }) + ',this.value)">' +
          [1, 2, 3].map(function (n) { return '<option value="' + n + '"' + (t.size === n ? ' selected' : '') + '>' + n + (n === 1 ? ' player' : ' players') + '</option>'; }).join('') + '</select></div>';
      });
      html += '<div class="mv-row">' +
        btn('Remove Team', function () { TEAMS.pop(); setup(); }, 'alt', TEAMS.length <= 2) +
        btn('Add Team', function () { TEAMS.push({ name: 'Team ' + (TEAMS.length + 1), size: 2 }); setup(); }, 'alt', TEAMS.length >= 4) + '</div>' +
        '<div class="mv-sm mv-ctr" style="margin:6px 0;">' + TEAMS.length + ' teams, ' + tot + ' players. Each team will choose its own location next. One iPad is passed from team to team.</div>' +
        // Three location-set configurations (plan section 2 & 3).
        // 'multiple' with every location still checked reproduces
        // today's exact default behavior -- no regression for a host
        // who never touches this box.
        '<div class="mv-box"><div class="mv-tag">Location Set</div>' +
        '<div class="mv-row">' +
        ['single', 'multiple', 'random'].map(function (m) {
          var lbl = m === 'single' ? 'Single Location' : (m === 'multiple' ? 'Multiple Locations' : 'Random Locations');
          return btn(lbl, function () { locationSetMode = m; setup(); }, locationSetMode === m ? '' : 'alt');
        }).join('') + '</div>' +
        (locationSetMode === 'single'
          ? '<div class="mv-sm" style="margin:4px 0;">Every team shares this one place and competes over its one set of stores.</div>' +
            '<div class="mv-row"><select class="mv-sel" aria-label="Shared location" onchange="MallEngine.h(' + act(function (v) { singleLocId = v; setup(); }) + ',this.value)">' +
            LOCATIONS.map(function (l) { return '<option value="' + l.id + '"' + (singleLocId === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('') + '</select></div>'
          : locationSetMode === 'multiple'
            ? '<div class="mv-sm" style="margin:4px 0;">Choose which locations are in play this game (at least 2). Every team still picks its own, independently, from only these.</div>' +
              '<div class="mv-row" style="flex-wrap:wrap;">' + LOCATIONS.map(function (l) {
                var on = locationSetIds.indexOf(l.id) !== -1;
                var lockedOn = on && locationSetIds.length <= 2;
                return btn((on ? '✓ ' : '') + esc(l.name), function () {
                  if (on) { if (locationSetIds.length > 2) locationSetIds = locationSetIds.filter(function (id) { return id !== l.id; }); }
                  else locationSetIds = locationSetIds.concat([l.id]);
                  setup();
                }, on ? '' : 'alt', lockedOn);
              }).join('') + '</div>'
            : '<div class="mv-sm" style="margin:4px 0;">The game will randomly choose which locations are in play this game. Every team still picks its own, independently, from only those.</div>') +
        '</div>' +
        '<div class="mv-row">' + btn('How to Play', function () { rules(setup); }, 'alt') + btn('Achievements and Field Notes', function () { achievementsScreen(setup); }, 'alt') + '</div>' +
        // Independent Game Master Dashboard (plan section 4, Shared-
        // Device half): optional, off by default, never a team slot --
        // the game is identical in every other way whether this is on
        // or off.
        '<div class="mv-row">' + btn(gameMasterMode ? 'Game Master Mode: On' : 'Game Master Mode: Off', function () { gameMasterMode = !gameMasterMode; setup(); }, gameMasterMode ? '' : 'alt') + '</div>' +
        '<div class="mv-sm mv-ctr" style="margin:2px 0 6px;">When on, a Game Master Dashboard button appears on each day’s intro screen -- a read-only overview of every team’s public status, never anyone’s secret policies or in-progress trade offers.</div>' +
        btn('Next: Alliances', alliances) +
        '<div class="mv-row"><div style="flex:1;font-weight:700;">Single Player: automated opponents</div>' +
        '<select class="mv-sel" aria-label="Number of automated opponents" onchange="MallEngine.h(' + act(function (v) { singlePlayerOpponents = parseInt(v, 10); setup(); }) + ',this.value)">' +
        [1, 2, 3].map(function (n) { return '<option value="' + n + '"' + (singlePlayerOpponents === n ? ' selected' : '') + '>' + n + (n === 1 ? ' automated opponent' : ' automated opponents') + '</option>'; }).join('') + '</select></div>' +
        '<div class="mv-row">' + btn('Single Player', startSinglePlayer, 'alt') + '</div>' +
        '<div class="mv-sm mv-ctr" style="margin-top:4px;">Plays one human team against ' + singlePlayerOpponents + ' programmed opponent' + (singlePlayerOpponents === 1 ? '' : 's') + '. No iPad passing needed for their turns. Works in both Strategy and Moral Mode.</div>';
      R(title, html);
    }

    // Stage 4 (Play Options): a Single Player entry point separate from
    // the normal multi-human setup flow. One human team (this device's
    // own team) against 1-3 automated teams (singlePlayerOpponents),
    // skipping Alliances entirely (an alliance between a team and its
    // own opponents has no meaning). Every team is dealt a crew
    // specialist and dependents the same random way, so every team
    // starts on equal footing -- unless opts.forcedCrewPicks is set,
    // which only a test harness does, never normal play (see
    // crewPhase's own comment).
    function startSinglePlayer() {
      // Game Master Dashboard is Multiplayer-only (an automated
      // opponent needs no human overseer) -- never carries over from
      // a toggle left on before switching to Single Player.
      gameMasterMode = false;
      var humanName = ((TEAMS[0] && TEAMS[0].name) || '').trim() || 'Team 1';
      var names = [humanName], automatedFlags = [false];
      for (var i = 0; i < singlePlayerOpponents; i++) {
        // Exactly 1 opponent keeps the plain "Automated Opponent" name
        // (matches every existing reference to it); 2+ are numbered.
        names.push(singlePlayerOpponents === 1 ? 'Automated Opponent' : 'Automated Opponent ' + (i + 1));
        automatedFlags.push(true);
      }
      var groups = names.map(function () { return 0; });
      crewPhase(names, groups, automatedFlags, setup, opts.forcedCrewPicks);
    }

    function alliances() {
      var names = TEAMS.map(function (t, i) { return ((t.name || '').trim() || ('Team ' + (i + 1))); });
      var cap = groupCap(names.length);
      var maxG = Math.max(1, Math.floor(names.length / 2));
      var groups = names.map(function () { return 0; });
      function draw(msg) {
        var html = h2('Form Alliances') +
          nt('Talk it over out loud. Allied teams count part of each other\'s supplies when a crisis hits' + (moral ? ', but a team that hoards a store does not share it' : '') + '. At this table size an alliance can hold up to ' + cap + ' teams. A team with no alliance stands alone.');
        names.forEach(function (nm, i) {
          html += '<div class="mv-row"><div style="flex:1;font-weight:700;">' + esc(nm) + '</div><select class="mv-sel" aria-label="' + esc(nm) + ' alliance" onchange="MallEngine.h(' + act((function (idx) { return function (v) { groups[idx] = parseInt(v, 10); }; })(i)) + ',this.value)"><option value="0"' + (groups[i] === 0 ? ' selected' : '') + '>No alliance</option>';
          for (var g = 1; g <= maxG; g++) html += '<option value="' + g + '"' + (groups[i] === g ? ' selected' : '') + '>Alliance ' + g + '</option>';
          html += '</select></div>';
        });
        if (msg) html += '<div style="color:var(--red,#ef4444);font-size:13px;margin:8px 0;">' + msg + '</div>';
        html += btn('Start the Shelter', function () {
          var counts = {}, bad = '';
          groups.forEach(function (g) { if (g) counts[g] = (counts[g] || 0) + 1; });
          Object.keys(counts).forEach(function (g) {
            if (counts[g] > cap) bad = 'Alliance ' + g + ' has ' + counts[g] + ' teams. The limit is ' + cap + '.';
            else if (counts[g] < 2) groups = groups.map(function (x) { return x === parseInt(g, 10) ? 0 : x; });
          });
          if (bad) { draw(bad); return; }
          crewPhase(names, groups);
        }) + btn('Back', setup, 'alt');
        R('Alliances', html);
      }
      draw('');
    }

    // forcedCrewPicks, if given, is an array of role ids (one per
    // name, in order) used instead of the random shuffle below. Only
    // a test harness ever sets this (via opts.forcedCrewPicks on
    // create(), consumed solely by startSinglePlayer) -- every normal
    // gameplay call site passes undefined here, so every specialist
    // assignment a real player ever sees stays genuinely random.
    // opts.forcedDepPicks is the same idea for dependents (one dependent
    // id per name, in order) -- again test-only, never set by any real
    // gameplay call site, so a real game's dependents stay random.
    function crewPhase(names, groups, automatedFlags, backFn, forcedCrewPicks) {
      var shuffledRoles = shuffle(NPC_ROLES);
      // opts.forcedCrewPicks also applies here directly (not only via
      // the forcedCrewPicks parameter startSinglePlayer passes), so the
      // same test-only override works for the Multiplayer alliances()
      // call site too, which never passes this parameter explicitly.
      var crewPicks = forcedCrewPicks || opts.forcedCrewPicks || names.map(function (nm, i) { return shuffledRoles[i % shuffledRoles.length].id; });
      var depPool = ['none'].concat(DEPENDENT_TYPES.map(function (d) { return d.id; }));
      var depPicks = opts.forcedDepPicks || names.map(function () { return depPool[Math.floor(Math.random() * depPool.length)]; });
      var html = h2('Your Crew') +
        nt('Each team has been randomly assigned a crew specialist, who does not play but lends a skill, and may have been assigned dependents, who do not play either but raise what the team actually needs to survive, every day. This is drawn at random, so every team starts on equal footing.');
      names.forEach(function (nm, i) {
        var role = roleById(crewPicks[i]), dep = depById(depPicks[i]);
        html += '<div class="mv-box"><div class="mv-ct">' + esc(nm) + (automatedFlags && automatedFlags[i] ? ' (automated)' : '') + '</div>' +
          '<div class="mv-sm" style="color:var(--tx);">Specialist: ' + esc(role.name) + ' - ' + esc(role.desc) + '</div>' +
          '<div class="mv-sm" style="color:var(--tx);">' + (dep ? 'Sheltering: ' + esc(dep.name) + ' - ' + esc(dep.desc) : 'No additional dependents.') + '</div>' +
          '</div>';
      });
      html += btn('Start the Shelter', function () { locationSelectPhase(names, groups, crewPicks, depPicks, automatedFlags); }) + btn('Back', backFn || alliances, 'alt');
      R('Your Crew', html);
    }

    // Lightweight stand-in for cover() (Stage 4) at a point in the flow
    // before S.teams exists -- cover() needs a real team object
    // (t.automated, t.size, tname(t)); here we only have the plain
    // names/automatedFlags arrays crewPhase already carries. Same visual
    // idiom (so it reads identically to every other "Pass the iPad"
    // screen in the game) and the same automated-skips-straight-through
    // rule.
    function coverPlain(name, size, automated, go, what) {
      if (automated) { go(); return; }
      R('Pass the iPad', '<div class="mv-ctr" style="padding:30px 6px;"><div class="mv-sm">Pass the iPad to</div><div class="mv-big" style="margin:6px 0 4px;">' + esc(name) + '</div>' +
        '<div class="mv-sm" style="margin-bottom:6px;">' + size + (size === 1 ? ' player' : ' players') + '</div>' +
        '<div class="mv-n">' + (what || 'Huddle together. Only this team should be looking.') + '</div>' + btn('We are ' + esc(name), go) + '</div>');
    }

    // Independent Team Location Selection: replaces the old behavior
    // where only the first team/player (via a since-removed standalone
    // pre-setup screen) made a real choice, and every other team's
    // location was a silent random assignment deep inside begin(). Every
    // team -- human or automated, Team 1 included, in a freshly
    // randomized order -- now gets its own real, visible pick among the
    // locations no one has claimed yet. Automated teams pick instantly
    // (same "no one to pass the iPad to" rule cover() already uses), so
    // a Single Player game against automated opponents shows this to the
    // one human team exactly like every other team's turn.
    function locationSelectPhase(names, groups, crewPicks, depPicks, automatedFlags) {
      // opts.forcedLocationPicks (test-only, same convention as
      // forcedCrewPicks/forcedDepPicks/forcedCrisisSequence above): an
      // array of location ids, one per name index, used instead of the
      // real randomized interactive pick so a test can put a specific
      // team at a specific location deterministically. No real gameplay
      // call site ever sets this, so every real player's location stays
      // genuinely random and genuinely their own interactive choice.
      if (opts.forcedLocationPicks) {
        var forcedPickedByIdx = {};
        names.forEach(function (nm, i) { forcedPickedByIdx[i] = opts.forcedLocationPicks[i]; });
        var forcedPickedIds = [];
        names.forEach(function (nm, i) { if (forcedPickedIds.indexOf(forcedPickedByIdx[i]) === -1) forcedPickedIds.push(forcedPickedByIdx[i]); });
        // No activePool passed here on purpose -- this test-only path
        // predates the location-set feature and must keep its exact
        // prior behavior (every real location not forced-picked stays
        // explorable), not be scoped to any configured subset.
        begin(names, groups, crewPicks, depPicks, automatedFlags, forcedPickedIds, forcedPickedByIdx);
        return;
      }
      // Three location-set configurations (plan section 2 & 3). 'single'
      // bypasses this whole per-team pick entirely -- every team already
      // shares the one host-picked location, competing over its one
      // store pool via the same exclusive per-store claim every other
      // mode already uses. 'multiple'/'random' both narrow LOCATIONS
      // down to a pool (the host's own checked subset, or one the game
      // picks itself) that the per-team pick below then runs across,
      // instead of always all 6.
      if (locationSetMode === 'single') {
        var sharedId = singleLocId || LOCATIONS[0].id;
        var sharedByIdx = {};
        names.forEach(function (nm, i) { sharedByIdx[i] = sharedId; });
        begin(names, groups, crewPicks, depPicks, automatedFlags, [sharedId], sharedByIdx, [sharedId]);
        return;
      }
      var pool = LOCATIONS;
      if (locationSetMode === 'multiple') {
        pool = LOCATIONS.filter(function (l) { return locationSetIds.indexOf(l.id) !== -1; });
        if (pool.length < 2) pool = LOCATIONS;
      } else if (locationSetMode === 'random') {
        var minSize = Math.min(6, Math.max(2, names.length));
        var size = minSize + Math.floor(Math.random() * (6 - minSize + 1));
        pool = shuffle(LOCATIONS).slice(0, size);
      }
      var poolIds = pool.map(function (l) { return l.id; });
      var pickedByIdx = {};
      var claimed = {};
      var order = [];
      for (var oi = 0; oi < names.length; oi++) order.push(oi);
      order = shuffle(order);
      function next() {
        if (!order.length) { finish(); return; }
        var i = order.shift();
        var isAuto = !!(automatedFlags && automatedFlags[i]);
        var size2 = isAuto ? 1 : ((TEAMS[i] && TEAMS[i].size) || 1);
        coverPlain(names[i], size2, isAuto, function () {
          var available = pool.filter(function (l) { return !claimed[l.id]; });
          if (!available.length) {
            // The pool is smaller than the team count (a host-chosen or
            // randomly-sized 'multiple'/'random' pool can be as small as
            // 2 even with up to 4 teams) -- extra teams share an
            // already-picked pool location rather than falling outside
            // the configured set entirely. Sharing is already how
            // 'single' mode works (several teams, one location, the
            // normal exclusive per-store claim settles who gets what).
            pickedByIdx[i] = shuffle(pool)[0].id;
            next();
            return;
          }
          if (isAuto) {
            var pick = shuffle(available)[0];
            pickedByIdx[i] = pick.id; claimed[pick.id] = true;
            next();
            return;
          }
          var html = h2(esc(names[i]) + ': Choose Your Location') +
            nt('Pick the location your team will call home for this shelter. Every team gets its own independent pick -- already-claimed locations are shown but cannot be picked again.');
          pool.forEach(function (l) {
            if (claimed[l.id]) {
              var ownerIdx = null;
              Object.keys(pickedByIdx).forEach(function (k) { if (pickedByIdx[k] === l.id) ownerIdx = k; });
              html += '<div class="mv-card taken"><div class="mv-ct">' + esc(l.name) + '</div><div class="mv-cs">Claimed by ' + esc(names[ownerIdx]) + '</div></div>';
            } else {
              html += card(esc(l.name), esc(l.desc), function () {
                pickedByIdx[i] = l.id; claimed[l.id] = true;
                next();
              });
            }
          });
          R(names[i] + ': Location', html);
        }, 'Choose which location your team will start in.');
      }
      function finish() {
        var pickedIds = [];
        names.forEach(function (nm, i) { if (pickedIds.indexOf(pickedByIdx[i]) === -1) pickedIds.push(pickedByIdx[i]); });
        begin(names, groups, crewPicks, depPicks, automatedFlags, pickedIds, pickedByIdx, poolIds);
      }
      next();
    }

    function begin(names, groups, crewPicks, depPicks, automatedFlags, pickedIds, pickedByIdx, activeLocIds) {
      crewPicks = crewPicks || names.map(function () { return null; });
      depPicks = depPicks || names.map(function () { return 'none'; });
      var n = names.length;
      var unclaimedLocIds = [];
      // activeLocIds (the location-set config's own pool, when given)
      // scopes "what's left to explore" to that pool rather than every
      // real location -- 'single' mode passes just its one shared id,
      // so nothing is ever left unclaimed to explore; 'multiple'/
      // 'random' pass their own narrowed pool. Omitted entirely (the
      // forcedLocationPicks test-only path, and any future call site
      // that doesn't know about this feature) falls back to every real
      // location, exactly as this always worked before.
      var explorePool = activeLocIds ? LOCATIONS.filter(function (l) { return activeLocIds.indexOf(l.id) !== -1; }) : LOCATIONS;
      if (pickedIds && pickedIds.length >= 1) {
        var merged = locById(pickedIds.join('+'));
        if (merged) {
          setLoc(merged);
          unclaimedLocIds = explorePool.filter(function (l) { return pickedIds.indexOf(l.id) === -1; }).map(function (l) { return l.id; });
        }
      }
      // Multiple Location Ownership: a team can only see/claim from the
      // location(s) it actually owns (claimPhase() and
      // automatedClaimTurn() filter by t.ownedLocIds below), so the pool
      // itself is simply every real store and every trap from every
      // independently-picked location -- no more random M-sized sampling
      // or fair N-way split. Exclusivity does that fairness job now:
      // each team sees its own full catalog, and the daily point budget
      // plus the existing 3-store claim cap are what actually keep any
      // one day's choices scarce, the same as every location always has.
      var pool = STORES.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; });
      S = {
        teams: names.map(function (nm, i) {
          // TEAMS only ever holds the human Multiplayer setup rows (2-4
          // of them); an automated team beyond TEAMS' own length (any
          // Single Player opponent past the first) has no row there at
          // all, so this falls back to a fixed, reasonable size rather
          // than reading .size off undefined.
          var t = { id: i, name: nm, size: (TEAMS[i] && TEAMS[i].size) || 2, health: 8, trust: 5, points: 8, stores: [], pol: {}, alive: true, group: groups[i],
            truths: 0, lies: 0, gave: 0, kept: 0, hist: [], out: '', bonus: zero(), usedIdeas: {}, searched: {}, trapLessons: {},
            eventLessons: {}, eventNote: '', daysCovered: 0, raidsRepelled: 0,
            extraNeed: zero(), npcDmgReduce: 0, npcIdeaDiscount: 0, npcFreeSearch: false, npcExtraCounter: false, npcTrustBoost: false,
            consecutiveDamageDays: 0, npcPsychBoost: 0,
            npcCrisisBoost: 0, npcCrisisBoostNeed: null, npcBuilderBoost: 0, npcVetBoost: 0, npcNurseDepRelief: false,
            crewId: crewPicks[i], depId: depPicks[i], automated: !!(automatedFlags && automatedFlags[i]),
            homeLocId: (pickedByIdx && pickedByIdx[i]) || loc.id,
            ownedLocIds: [(pickedByIdx && pickedByIdx[i]) || loc.id] };
          applyRole(t, roleById(crewPicks[i]));
          applyDependent(t, depById(depPicks[i]));
          return t;
        }),
        pool: pool, owner: {}, day: 0, strain: 0, pot: 0, locId: loc.id, locName: loc.name, unclaimedLocIds: unclaimedLocIds,
        // opts.forcedCrisisSequence (test-only, same convention as
        // forcedCrewPicks/forcedDepPicks above): a full DAYS-length
        // array of crisis objects (each { name, hint, need }) used
        // verbatim instead of the random shuffle. No real gameplay
        // call site ever sets this, so a real game's crisis order
        // stays genuinely random.
        crises: opts.forcedCrisisSequence || shuffle(CRISES).slice(0, DAYS - 1).concat([FINAL_CRISIS]),
        cur: null, over: false
      };
      startDay();
    }

    /* ---------- helpers ---------- */
    function strip() {
      var h = '<div class="mv-chips">';
      S.teams.forEach(function (t) {
        var role = roleById(t.crewId);
        // Multiple Location Ownership: show every location this team
        // owns, not just its original pick -- t.ownedLocIds grows as a
        // team explores unclaimed locations through the game.
        var ownNames = (t.ownedLocIds || []).map(function (id) { var l = locById(id); return l ? l.name : null; }).filter(Boolean);
        h += '<div class="mv-chip' + (t.alive ? '' : ' out') + '">' + tname(t) + (t.alive ? ' - ' + (ownNames.length ? esc(ownNames.join(' + ')) + ', ' : '') + 'health ' + t.health + ', ' + t.points + ' pts' + (t.group ? ', A' + t.group : '') + (role ? ', ' + esc(role.name) : '') : ' - out') + '</div>';
      });
      return h + '</div>';
    }
    // Team Status Panel (bug correction, human playtesting): the trade
    // screens below used to show nothing about the acting team's own
    // state -- confirmed missing by actually rendering 'Propose a
    // Trade' and reading the DOM, not assumed. This renders a team's
    // own health/trust/points, held stores, and today's own owned
    // supply per need, letting a player judge a trade without leaving
    // the screen. It deliberately does NOT reveal today's true crisis
    // need (that stays behind the radio forecast's decoy, unchanged) --
    // only the team's own already-visible state and its own supply math.
    function statusPanel(t) {
      var own = ownSupply(t);
      var need = zero();
      NEEDS.forEach(function (n) { need[n] = 1 + (t.extraNeed[n] || 0); });
      var lines = NEEDS.map(function (n) {
        var have = Math.round(own[n] * 10) / 10, want = need[n];
        var tag = have < want ? ' (short)' : (have > want ? ' (surplus)' : '');
        return NL[n] + ' ' + have + '/' + want + tag;
      }).join(', ');
      return '<div class="mv-box"><div class="mv-tag">Your team: ' + tname(t) + '</div>' +
        '<div class="mv-sm">Health ' + t.health + ', ' + t.points + ' pts' + (moral ? ', council trust ' + t.trust : '') + '. Holding: ' +
        (t.stores.length ? t.stores.map(function (id) { return esc(STORE[id].name); }).join(', ') : 'nothing yet') + '.</div>' +
        '<div class="mv-sm">Supply today vs. your own daily need: ' + lines + '.</div></div>';
    }
    function crewBoard() {
      var h = '<div class="mv-box"><div class="mv-tag">Crew and Dependents</div>';
      S.teams.forEach(function (t) {
        var role = roleById(t.crewId), dep = depById(t.depId);
        h += '<div class="mv-sm" style="color:var(--tx);">' + tname(t) + ': ' + (role ? esc(role.name) : 'No specialist') + (dep ? ', sheltering ' + esc(dep.name) : '') + '</div>';
      });
      return h + '</div>';
    }
    // Rotating Player Responsibilities (plan section 6): shown on the
    // Morning Briefing every team already sees together at once, so
    // every player -- not just whoever is holding the device -- knows
    // which role they hold today, before any team's own turn starts.
    // Automated teams are skipped (no human to assign a visible role
    // to); a human 1-player team is also skipped, since every role
    // trivially collapses onto that one player and naming it adds
    // nothing a solo player does not already know.
    function rolesBoard() {
      var rows = [];
      S.teams.forEach(function (t) {
        if (t.automated || t.size <= 1) return;
        var slots = rolesForTeam(t, S.day);
        var parts = slots.map(function (ids, i) {
          var names = ids.map(function (id) { var r = respRoleById(id); return r ? r.name : id; });
          return 'Player ' + (i + 1) + ': ' + names.join(' + ');
        });
        rows.push('<div class="mv-sm" style="color:var(--tx);">' + tname(t) + ' -- ' + parts.join('; ') + '</div>');
      });
      if (!rows.length) return '';
      return '<div class="mv-box"><div class="mv-tag">Today\'s Responsibilities</div>' + rows.join('') +
        '<div class="mv-sm">Roles rotate daily so the same player never carries the same job every time. They organize who leads what -- they never block an action.</div></div>';
    }
    function ownedBoard() {
      var h = '<div class="mv-box"><div class="mv-tag">Stores claimed</div>';
      var any = false;
      alive().forEach(function (t) {
        if (t.stores.length) { any = true; h += '<div class="mv-sm" style="color:var(--tx);">' + tname(t) + ': ' + t.stores.map(function (id) { return esc(STORE[id].name); }).join(', ') + '</div>'; }
      });
      if (!any) h += '<div class="mv-sm">No store has been claimed yet.</div>';
      return h + '</div>';
    }
    // Independent Game Master Dashboard (plan section 4), Shared-
    // Device half: a read-only view bound to the same live game state
    // the engine already tracks -- no new state model, just a second
    // screen that reads it. Confidentiality rule: never renders a
    // team's secret store policies (t.pol, Moral Mode) or any
    // in-progress trade-offer detail -- both are simply never read
    // here, not filtered after the fact. Nothing on this screen can be
    // edited; "Back" is the only action, and it re-renders the pure,
    // idempotent day-intro screen rather than resolveDay() (which
    // mutates state on every call and is never safe to re-invoke as a
    // return target).
    function gameMasterDashboard(backFn) {
      var html = h2('Game Master Dashboard') +
        nt('Read-only. Never shows a team’s secret store policies or an in-progress trade offer, and nothing here can be changed from this screen.');
      S.teams.forEach(function (t) {
        var ownNames = (t.ownedLocIds || []).map(function (id) { var l = locById(id); return l ? l.name : null; }).filter(Boolean);
        var waitingOnClaim = t.alive && !t.automated && t.claimedDay !== S.day;
        html += '<div class="mv-box' + (t.alive ? '' : ' bad') + '"><div class="mv-ct">' + esc(tname(t)) + (t.alive ? '' : ' - out') + '</div>' +
          '<div class="mv-sm" style="color:var(--tx);">Health ' + t.health + ', ' + t.points + ' pts' + (moral ? ', council trust ' + t.trust : '') +
          '. Holding ' + t.stores.length + ' store(s) at ' + (ownNames.length ? esc(ownNames.join(' + ')) : 'nowhere yet') + '.</div>';
        if (t.size > 1) {
          var slots = rolesForTeam(t, S.day);
          html += '<div class="mv-sm" style="color:var(--tx);">Roles today: ' + slots.map(function (ids, i) {
            var names = ids.map(function (id) { var r = respRoleById(id); return r ? r.name : id; });
            return 'P' + (i + 1) + ': ' + esc(names.join(' + '));
          }).join('; ') + '</div>';
        }
        if (t.alive && !t.automated) {
          html += '<div class="mv-sm" style="color:' + (waitingOnClaim ? 'var(--red,#ef4444)' : 'var(--tx)') + ';">' + (waitingOnClaim ? 'Waiting on this team’s claim turn today.' : 'Already claimed today.') + '</div>';
        }
        html += '</div>';
      });
      // Audio announcements: pre-written, short lines only -- the
      // day's own public radio forecast (already shown to every team
      // on the day screen, nothing newly revealed here) plus a couple
      // of generic, flavor-neutral reminders. Speaking one never
      // changes game state.
      var announcements = [(S.cur && S.cur.forecast) || null, 'A reminder to the table: trading between teams is optional every day.', 'Five minutes left in this round of negotiation.'].filter(function (a) { return !!a; });
      html += '<div class="mv-box"><div class="mv-tag">Announcements</div>';
      if (canReadAloud()) {
        announcements.forEach(function (a, i) {
          html += '<div class="mv-row"><div class="mv-sm" style="flex:1;color:var(--tx);">' + esc(a) + '</div>' + btn('Speak', function () { speakText(announcements[i]); }, 'alt') + '</div>';
        });
      } else {
        html += '<div class="mv-sm">Text-to-speech is not available on this device.</div>';
      }
      html += '</div>';
      html += btn('Back', backFn, 'alt');
      R('Game Master Dashboard', html);
    }
    function cover(t, go, what) {
      // Stage 4: an automated team has no one to pass the iPad to. Every
      // decision point downstream of cover() (claim turns, trade
      // review/counter, raid/visitor events) checks t.automated itself
      // and resolves without rendering, so skipping straight to go()
      // here never leaves an unclickable screen behind.
      if (t.automated) { go(); return; }
      // Rotating Player Responsibilities (plan section 6): this exact
      // "huddle together" moment is where a multi-player team already
      // stops to look at the screen together before one of them acts --
      // folding today's role assignment and device-holder note in here
      // (rather than a separate screen behind its own extra button)
      // means every hand-off reinforces who holds which job today,
      // with zero added taps and zero new screen state for anything
      // that already knows how to get past "Pass the iPad to <team>".
      var roleNote = '';
      if (t.size > 1) {
        var slots = rolesForTeam(t, S.day);
        var opsSlot = -1;
        slots.forEach(function (ids, i) { if (ids.indexOf('ops') !== -1) opsSlot = i; });
        roleNote = '<div class="mv-sm" style="margin-bottom:6px;">' + slots.map(function (ids, i) {
          var names = ids.map(function (id) { var r = respRoleById(id); return r ? r.name : id; });
          return 'P' + (i + 1) + ': ' + esc(names.join(' + '));
        }).join(' | ') + (opsSlot !== -1 ? ' -- Player ' + (opsSlot + 1) + ' holds the device today.' : '') + '</div>';
      }
      R('Pass the iPad', '<div class="mv-ctr" style="padding:30px 6px;"><div class="mv-sm">Pass the iPad to</div><div class="mv-big" style="margin:6px 0 4px;">' + tname(t) + '</div>' +
        '<div class="mv-sm" style="margin-bottom:6px;">' + t.size + (t.size === 1 ? ' player' : ' players') + '</div>' +
        roleNote +
        '<div class="mv-n">' + (what || 'Huddle together. Only this team should be looking.') + '</div>' + btn('We are ' + tname(t), go) + '</div>');
    }
    function turns(list, renderFn, done) {
      var i = 0;
      (function next() {
        if (i >= list.length) { done(); return; }
        var t = list[i++];
        cover(t, function () { renderFn(t, next); });
      })();
    }

    /* ---------- day loop ---------- */
    function startDay() {
      S.day++;
      var c = S.crises[S.day - 1];
      var others = CRISES.filter(function (x) { return x !== c; });
      var decoy = others[Math.floor(Math.random() * others.length)];
      S.cur = { crisis: c, decoy: decoy, dec: moral ? DECISIONS[S.day - 1] : null, sealed: {}, claims: [], pol: {} };
      if (S.day > 1) alive().forEach(function (t) { t.points = Math.min(14, t.points + 5); });
      var fc = S.day === DAYS
        ? 'Radio: the last report. ' + c.name + '. Every need is in play.'
        : 'Radio: reports of ' + c.hint + '. Rumors of ' + decoy.hint + '. Only one of them is true.';
      S.cur.forecast = fc;
      renderDayScreen();
    }
    // Pure render half of startDay(), re-callable any number of times
    // without advancing the day or re-rolling the crisis -- used by
    // startDay() itself and by a mid-day resume (Stage 6), which must
    // land back on the current day's own intro screen, never trigger
    // a second S.day++.
    function renderDayScreen() {
      R('Day ' + S.day, h2('Day ' + S.day + ' of ' + DAYS + ' - ' + loc.name) + strip() +
        (S.day === 1 ? crewBoard() : '') +
        '<div class="mv-box"><div class="mv-tag">Radio forecast</div>' + esc(S.cur.forecast) + '</div>' +
        rolesBoard() +
        ownedBoard() +
        (moral ? '<div class="mv-box"><div class="mv-tag">Shelter strain: ' + S.strain + ' of 3</div><div class="mv-sm">If the shared stock stays too thin, strain rises. At 3 the shelter falls and every team loses.</div></div>' : '') +
        nt('Each team gets 5 new points a day (up to 14). Claim up to 3 stores a day. Needs: ' + NEEDS.map(function (n) { return NL[n]; }).join(', ') + '. Every team also gets a ration of 1 in each need.') +
        (gameMasterMode ? btn('Game Master Dashboard', function () { gameMasterDashboard(renderDayScreen); }, 'alt') : '') +
        btn('Open the Claim Round', claimPhase));
    }

    /* ---------- automated opponent (Stage 4) ----------
       Single Player's automated team runs every decision through the
       same npcDecide engine Stage 2/3 already ship, and mutates game
       state through the exact same fields a human claim does (t.stores,
       S.owner, t.pol, t.usedIdeas, t.bonus, t.points) -- never a
       shortcut path that could drift from what a human click does.
       Traditional programmed logic only (Rule 40): weighted scoring
       over real game state, no AI/ML call, no network dependency. */
    function automatedClaimTurn(t, next) {
      function ideaCost(idea) { return Math.max(1, idea.cost - (t.npcIdeaDiscount || 0)); }
      // Urgency reads only a candidate's own listed supply (sup/gain),
      // weighed against this team's current shortfall -- never the
      // hidden `trap` flag. A trap store's empty supply already scores
      // near zero on its own, the same deduction a human makes from the
      // card showing no listed need. No omniscient advantage.
      function urgencyFor(sup) {
        var own = ownSupply(t), u = 0;
        NEEDS.forEach(function (n) { u += Math.max(0, 2 - (own[n] || 0)) * (sup[n] || 0); });
        return Math.min(1, u / 8);
      }
      // Multiple Location Ownership: an automated team follows the exact
      // same ownership restriction a human does -- only its own
      // locations' stores and ideas are candidates -- and gets the same
      // explore option, so it never has a secret advantage or a secret
      // gap a human player wouldn't also face.
      function available() {
        var out = [];
        S.pool.forEach(function (s) {
          if (S.owner[s.id] !== undefined) return;
          if (t.ownedLocIds.indexOf(s.locId) === -1) return;
          out.push({ kind: 'store', id: s.id, cost: s.cost, sup: s.sup });
        });
        (loc.ideas || []).forEach(function (idea) {
          if (t.usedIdeas[idea.id]) return;
          if (t.ownedLocIds.indexOf(idea.locId) === -1) return;
          out.push({ kind: 'idea', id: idea.id, cost: ideaCost(idea), sup: idea.gain });
        });
        // Exploring is only worth considering once this team's own
        // location(s) are actually running low on real, still-unclaimed
        // stores -- otherwise it would out-score ordinary claims on day
        // 1 (every need starts short, so a naive urgency score maxes
        // out) and an automated team would explore instead of ever
        // claiming at home, confirmed by a real regression this round:
        // automated-opponent-full-game.js's "claimed at least one
        // store" check failed 5/5 runs before this guard was added.
        if (S.unclaimedLocIds && S.unclaimedLocIds.length) {
          var homeReal = 0;
          S.pool.forEach(function (s) { if (!s.trap && t.ownedLocIds.indexOf(s.locId) !== -1 && S.owner[s.id] === undefined) homeReal++; });
          if (homeReal <= 3) {
            var own = ownSupply(t), deficit = 0;
            NEEDS.forEach(function (n) { if ((own[n] || 0) < 2) deficit++; });
            out.push({ kind: 'explore', id: S.unclaimedLocIds[0], cost: EXPLORE_COST, sup: null, exploreUrgency: Math.min(0.6, deficit / 10) });
          }
        }
        return out;
      }
      var newlyOwned = [];
      for (var round = 0; round < 3 && t.points > 0; round++) {
        var cands = available().filter(function (c) { return c.cost <= t.points; });
        if (!cands.length) break;
        var actions = cands.map(function (c) {
          var u = c.kind === 'explore' ? c.exploreUrgency : urgencyFor(c.sup);
          return {
            id: c.kind + ':' + c.id, urgency: u, objectiveFit: u, expertiseFit: 0.5, personalityFit: 0.5,
            cost: Math.min(1, c.cost / 5), risk: 0.1, relationshipObligation: 0, priorOutcome: 0, informationConfidence: 0.5
          };
        });
        var choice = npcDecide(actions, CAUTIOUS_WEIGHTS, S.day * 1013 + t.id * 37 + round);
        if (!choice || choice.urgency <= 0) break; // nothing left worth its cost
        var sep = choice.id.indexOf(':'), kind = choice.id.slice(0, sep), cid = choice.id.slice(sep + 1);
        var picked = null;
        cands.forEach(function (c) { if (c.kind === kind && c.id === cid) picked = c; });
        if (!picked) break;
        if (kind === 'explore') {
          var eIdx = S.unclaimedLocIds.indexOf(cid);
          if (eIdx === -1) continue; // another team already claimed it this instant
          S.unclaimedLocIds.splice(eIdx, 1);
          if (exploreLocation(cid)) t.ownedLocIds.push(cid);
          t.points -= picked.cost;
          continue;
        }
        t.points -= picked.cost;
        if (kind === 'store') { t.stores.push(cid); S.owner[cid] = t.id; t.pol[cid] = 'trade'; newlyOwned.push(cid); }
        else { var idea = ideaById(cid); if (idea) { t.usedIdeas[idea.id] = true; NEEDS.forEach(function (n) { t.bonus[n] += (idea.gain[n] || 0); }); } }
      }
      t.claimedDay = S.day;
      automatedSearchPhase(t, newlyOwned, next);
    }
    // Mirrors searchPhase's own resolution math exactly (same 0.3 trap
    // chance, same booby-trap/find application) so the automated team's
    // odds are identical to a human's -- just resolved for every
    // affordable find at once instead of one click at a time, matching
    // a thorough-but-cautious default: always search what it can pay
    // for, never search what it can't.
    function automatedSearchPhase(t, ids, cb) {
      ids.forEach(function (id) {
        hiddenFor(id).forEach(function (hh) {
          if (t.searched[id]) return;
          if (!t.npcFreeSearch && t.points < 1) return;
          t.points = Math.max(0, t.points - (t.npcFreeSearch ? 0 : 1));
          t.searched[id] = true;
          if (Math.random() < trapChance(t)) {
            var bt = BOOBY_TRAPS[Math.floor(Math.random() * BOOBY_TRAPS.length)];
            t.health = Math.max(0, t.health - 1);
            t.trapLessons[bt.lesson] = true;
          } else {
            NEEDS.forEach(function (n) { t.bonus[n] += (hh.sup[n] || 0); });
          }
        });
      });
      cb();
    }

    /* ---------- automated opponent, Moral Mode (Stage 4 corrective
       extension, authorized before Stage 7) ----------
       Single Player must work identically in both modes -- the
       automated team's night choice, honesty, and trust bets are all
       decided through the same npcDecide engine and the same
       CAUTIOUS_WEIGHTS profile the rest of the automated opponent
       already uses, never a bare if-chain and never an AI/ML call. */

    // Give vs keep: weighed by how exposed the team's council trust
    // already is. Low trust makes "give" more urgent (rebuilding
    // trust before a possible expulsion); low trust also makes "keep"
    // riskier (a further trust loss closer to elimination), which is
    // why both actions' numbers move together as trust falls, not
    // just one of them.
    function automatedNightChoice(t, dec) {
      var trustRisk = Math.max(0, Math.min(1, (3 - t.trust) / 3));
      var giveAction = {
        id: 'give', urgency: 0.3 + trustRisk * 0.6, objectiveFit: 0.5, expertiseFit: 0.5, personalityFit: 0.5,
        cost: Math.min(1, dec.cost / 4), risk: 0.1, relationshipObligation: 0.4, priorOutcome: 0, informationConfidence: 0.5
      };
      var keepAction = {
        id: 'keep', urgency: 0.5, objectiveFit: 0.5, expertiseFit: 0.5, personalityFit: 0.5,
        cost: 0.2, risk: 0.2 + trustRisk * 0.5, relationshipObligation: 0, priorOutcome: 0, informationConfidence: 0.5
      };
      var choice = npcDecide([giveAction, keepAction], CAUTIOUS_WEIGHTS, S.day * 719 + t.id * 13);
      return choice ? choice.id : 'keep';
    }

    function claimPhase() {
      var order = alive().slice();
      order = S.day === 1 ? shuffle(order) : order.sort(function (a, b) { return a.health - b.health; });
      turns(order, function (t, next) {
        // A mid-day resume (Stage 6) re-enters claimPhase from scratch
        // for every team; a team that already finished its claim turn
        // today before the save must never get a second, free crack at
        // claiming -- this is the one genuinely exploitable case a
        // mid-day resume creates.
        if (t.claimedDay === S.day) { next(); return; }
        var sel = {};
        function ideaCost(idea) { return Math.max(1, idea.cost - (t.npcIdeaDiscount || 0)); }
        if (t.automated) { automatedNpcInitiative(t); automatedClaimTurn(t, next); return; }
        function total() {
          var c = 0, n = 0;
          Object.keys(sel).forEach(function (k) {
            if (!sel[k]) return;
            if (k.indexOf('idea:') === 0) { var ii = ideaById(k.slice(5)); if (ii) c += ideaCost(ii); }
            else { c += STORE[k].cost; n++; }
          });
          return { c: c, n: n };
        }
        function searchPhase(ids, cb) {
          var opts3 = [];
          ids.forEach(function (id) { hiddenFor(id).forEach(function (hh) { if (!t.searched[id]) opts3.push({ store: id, hh: hh }); }); });
          if (!opts3.length) { cb(); return; }
          var lastMsg = '';
          function draw2() {
            var html = h2(tname(t) + ': Search the Shelves') +
              nt('A newly claimed store may hold more than it shows. Searching costs ' + (t.npcFreeSearch ? 0 : 1) + ' point' + (t.npcFreeSearch ? '' : ' and is never a sure thing: sometimes it is a booby trap instead of a find') + '.');
            if (lastMsg) html += '<div class="mv-box' + (lastMsg.indexOf('Booby trap') === 0 ? ' bad' : ' good') + '"><div class="mv-sm" style="color:var(--tx);">' + esc(lastMsg) + '</div></div>';
            opts3.forEach(function (o) {
              html += card('Search ' + esc(STORE[o.store].name), esc(o.hh.name), function () {
                t.points = Math.max(0, t.points - (t.npcFreeSearch ? 0 : 1));
                t.searched[o.store] = true;
                if (Math.random() < trapChance(t)) {
                  var bt = BOOBY_TRAPS[Math.floor(Math.random() * BOOBY_TRAPS.length)];
                  t.health = Math.max(0, t.health - 1);
                  t.trapLessons[bt.lesson] = true;
                  lastMsg = 'Booby trap! ' + bt.text + ' Health -1. ' + bt.lesson;
                } else {
                  NEEDS.forEach(function (n) { t.bonus[n] += (o.hh.sup[n] || 0); });
                  lastMsg = 'Found it: ' + o.hh.name + ' ' + o.hh.lesson;
                }
                opts3 = opts3.filter(function (x) { return x !== o; });
                draw2();
              });
            });
            html += btn('Done Searching', cb);
            R(t.name + ': Search', html);
          }
          draw2();
        }
        // Decision feedback (plan section 8): using a Clever Idea used
        // to apply its lasting gain and move straight on, with nothing
        // shown confirming it actually happened. One brief
        // acknowledgment screen before the (already-optional) search
        // detour, following the exact same pattern searchPhase already
        // uses -- renders only when at least one idea was actually
        // used, otherwise this adds nothing: claiming a store alone
        // still needs no extra screen, since the "Selected: ... cost
        // ..." summary already confirmed that choice before the tap.
        function ideaConfirmPhase(notes, cb) {
          if (!notes.length) { cb(); return; }
          var html = h2(tname(t) + ': Idea Confirmed') +
            notes.map(function (n) { return '<div class="mv-box good"><div class="mv-sm" style="color:var(--tx);">' + esc(n) + '</div></div>'; }).join('') +
            btn('Continue', cb);
          R(tname(t) + ': Idea', html);
        }
        function draw() {
          var tt = total();
          var html = h2(tname(t) + ': Claim Stores') +
            nt('Points: ' + t.points + '. Health: ' + t.health + '. Radio: ' + esc(S.cur.forecast) + ' Pick up to 3 stores.');
          // Multiple Location Ownership: a team only sees stores and
          // ideas from the location(s) it actually owns -- everything
          // else is left off this screen entirely, kept simple rather
          // than shown locked/grayed. Trading is the one authorized way
          // to get a store from somewhere else (bargainPhase, unchanged).
          S.pool.forEach(function (s) {
            if (t.ownedLocIds.indexOf(s.locId) === -1) return;
            if (S.owner[s.id] !== undefined) {
              html += '<div class="mv-card taken"><div class="mv-ct">' + esc(s.name) + '</div><div class="mv-cs">Claimed by ' + esc(S.teams[S.owner[s.id]].name) + '</div></div>';
            } else {
              html += card(esc(s.name), supText(s) + '. Cost ' + s.cost, function () { sel[s.id] = !sel[s.id]; draw(); }, !!sel[s.id]);
            }
          });
          var ownIdeas = (loc.ideas || []).filter(function (idea) { return t.ownedLocIds.indexOf(idea.locId) !== -1; });
          if (ownIdeas.length) {
            html += '<div class="mv-tag" style="margin-top:10px;">Clever Ideas (one time, lasts the whole game)</div>';
            ownIdeas.forEach(function (idea) {
              if (t.usedIdeas[idea.id]) {
                html += '<div class="mv-card taken"><div class="mv-ct">' + esc(idea.name) + '</div><div class="mv-cs">Already used by your team.</div></div>';
              } else {
                // A renewable-cluster idea (Stage B) carries no instant
                // gain of its own -- it only unlocks a capped, ongoing
                // production tied to stores already held, so "gains" is
                // left out entirely rather than showing an empty value.
                html += card(esc(idea.name), esc(idea.text) + ' Costs ' + ideaCost(idea) + ' pts' + (needText(idea.gain) ? ', gains ' + needText(idea.gain) : '') + '. ' + esc(idea.lesson || ''), function () { var k = 'idea:' + idea.id; sel[k] = !sel[k]; draw(); }, !!sel['idea:' + idea.id]);
              }
            });
          }
          // Multiple Location Ownership: when fewer teams than locations
          // means some locations were never picked, any team may later
          // explore and claim one outright -- first team to do so gets
          // it, same race-for-it dynamic as claiming any other store,
          // preserving competition rather than quietly handing it out.
          if (S.unclaimedLocIds && S.unclaimedLocIds.length) {
            html += '<div class="mv-tag" style="margin-top:10px;">Explore an Unclaimed Location (' + EXPLORE_COST + ' pts)</div>';
            S.unclaimedLocIds.forEach(function (lid) {
              var l = locById(lid);
              if (!l) return;
              html += card(esc(l.name), esc(l.desc), function () {
                if (t.points < EXPLORE_COST) return;
                var idx = S.unclaimedLocIds.indexOf(lid);
                if (idx === -1) return; // another team already claimed it this instant
                S.unclaimedLocIds.splice(idx, 1);
                if (exploreLocation(lid)) t.ownedLocIds.push(lid);
                t.points -= EXPLORE_COST;
                draw();
              }, false, t.points < EXPLORE_COST ? 'alt' : '');
            });
          }
          var bad = tt.c > t.points ? 'Too expensive. Remove something.' : (tt.n > 3 ? 'Three stores at most.' : '');
          html += '<div class="mv-sm mv-ctr" style="margin-top:10px;">Selected: ' + tt.n + ' store(s), cost ' + tt.c + '. ' + bad + '</div>' +
            btn((tt.n || tt.c) ? 'Claim Selected' : 'Pass This Round', function () {
              var newlyOwned = [];
              var ideaNotes = [];
              Object.keys(sel).forEach(function (k) {
                if (!sel[k]) return;
                if (k.indexOf('idea:') === 0) {
                  var idea = ideaById(k.slice(5));
                  if (idea) {
                    t.usedIdeas[idea.id] = true;
                    NEEDS.forEach(function (n) { t.bonus[n] += (idea.gain[n] || 0); });
                    ideaNotes.push(idea.name + (needText(idea.gain) ? ': ' + needText(idea.gain) + ', for the rest of the game.' : ' is now in effect for the rest of the game.'));
                  }
                } else {
                  t.stores.push(k); S.owner[k] = t.id; t.pol[k] = 'trade'; newlyOwned.push(k);
                }
              });
              t.points -= tt.c;
              t.claimedDay = S.day;
              ideaConfirmPhase(ideaNotes, function () { searchPhase(newlyOwned, next); });
            }, '', tt.c > t.points || tt.n > 3);
          R(t.name + ': Claim', html);
        }
        var npcInit = npcInitiativeFor(t);
        if (npcInit) npcInitiativeScreen(t, npcInit, draw);
        else draw();
      }, bargainPhase);
    }

    function bargainPhase() {
      var order = alive().slice();
      turns(order, function (t, next) {
        // Stage 4 MVP: the automated team never initiates a trade. It
        // can still receive one -- see reviewOffer's own automated
        // check below, which declines on its behalf without rendering.
        if (t.automated) { next(); return; }
        function askTarget() {
          var targets = alive().filter(function (q) { return q !== t; });
          if (!targets.length || !t.stores.length) { next(); return; }
          var html = h2(tname(t) + ': Propose a Trade') + statusPanel(t) +
            nt('Your team may offer a store it holds to another team in exchange for points or one of their stores. Trading is optional. Negotiation tip: anchor your first ask a little higher than what you would actually accept. It leaves room for a concession that still feels like a win to both sides.');
          targets.forEach(function (q) {
            html += card(tname(q), q.stores.length + ' store(s) held, ' + q.points + ' pts', function () { buildOffer(q); });
          });
          html += btn('Skip Trading', next, 'alt');
          R(t.name + ': Trade', html);
        }
        function buildOffer(target) {
          var give = null, wantStore = null, wantPts = 0;
          function draw() {
            var html = h2('Offer to ' + tname(target)) + statusPanel(t) + nt('Choose a store your team gives up, then what your team wants back.');
            html += '<div class="mv-tag">You give</div>';
            t.stores.forEach(function (id) {
              html += card(esc(STORE[id].name), supText(STORE[id]), function () { give = id; draw(); }, give === id);
            });
            html += '<div class="mv-tag" style="margin-top:10px;">You want back: points</div>' +
              '<div class="mv-seg">' + [0, 1, 2, 3, 4].map(function (p) {
                return '<button class="' + (wantStore === null && wantPts === p ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { wantPts = p; wantStore = null; draw(); }) + ')">' + p + ' pts</button>';
              }).join('') + '</div>';
            if (target.stores.length) {
              html += '<div class="mv-tag" style="margin-top:10px;">Or one of their stores</div>';
              target.stores.forEach(function (id) {
                html += card(esc(STORE[id].name) + ' (theirs)', supText(STORE[id]), function () { wantStore = id; draw(); }, wantStore === id);
              });
            }
            html += btn(give ? 'Send Offer' : 'Choose a store to give', function () {
              cover(target, function () { reviewOffer(target, give, wantStore, wantPts, 1); }, 'A trade offer has come in from ' + tname(t) + '.');
            }, '', !give) + btn('Cancel', askTarget, 'alt');
            R(t.name + ': Offer', html);
          }
          draw();
        }
        function applyTrade(giver, giveId, receiver, wantStoreId, wantPts) {
          giver.stores = giver.stores.filter(function (id) { return id !== giveId; });
          receiver.stores.push(giveId); S.owner[giveId] = receiver.id; receiver.pol[giveId] = receiver.pol[giveId] || 'trade';
          if (wantStoreId) {
            receiver.stores = receiver.stores.filter(function (id) { return id !== wantStoreId; });
            giver.stores.push(wantStoreId); S.owner[wantStoreId] = giver.id; giver.pol[wantStoreId] = giver.pol[wantStoreId] || 'trade';
          } else if (wantPts) {
            var paid = Math.min(wantPts, receiver.points); receiver.points -= paid; giver.points += paid;
          }
        }
        function reviewOffer(target, give, wantStore, wantPts, round) {
          // An automated target has no human reviewer. Decline outright
          // (the same outcome its own "Decline the Trade" button would
          // produce) rather than render a screen nothing can click.
          if (target.automated) { cover(t, next, 'The trade with ' + tname(target) + ' was declined.'); return; }
          var cap = (t.npcExtraCounter || target.npcExtraCounter) ? 3 : 2;
          var html = h2(tname(target) + ': Trade Offer') + statusPanel(target) +
            nt(tname(t) + ' offers ' + esc(STORE[give].name) + ' (' + supText(STORE[give]) + ') for ' +
              (wantStore ? esc(STORE[wantStore].name) : wantPts + ' point(s)') + '.' +
              (round < cap ? ' Negotiation tip: a counter-offer costs nothing to propose, and often lands a better deal than a flat decline.' : ''));
          html += btn('Accept the Trade', function () {
            applyTrade(t, give, target, wantStore, wantPts);
            cover(t, next, 'The trade with ' + tname(target) + ' was accepted.');
          });
          if (round < cap) {
            html += btn('Counter Offer', function () { counterOffer(target, give, wantStore, wantPts, round); }, 'alt');
          }
          html += btn('Decline the Trade', function () { cover(t, next, 'The trade with ' + tname(target) + ' was declined.'); }, 'alt');
          R(target.name + ': Offer', html);
        }
        function counterOffer(target, give, origWantStore, origWantPts, round) {
          var cWantStore = origWantStore, cWantPts = origWantPts;
          function draw() {
            var html = h2(tname(target) + ': Counter Offer') + statusPanel(target) +
              nt('Adjust what your team wants back for ' + esc(STORE[give].name) + ' (' + supText(STORE[give]) + ').');
            html += '<div class="mv-tag">You want back: points</div><div class="mv-seg">' +
              [0, 1, 2, 3, 4].map(function (p) {
                return '<button class="' + (cWantStore === null && cWantPts === p ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { cWantPts = p; cWantStore = null; draw(); }) + ')">' + p + ' pts</button>';
              }).join('') + '</div>';
            if (t.stores.length) {
              html += '<div class="mv-tag" style="margin-top:10px;">Or one of their stores</div>';
              t.stores.forEach(function (id) {
                html += card(esc(STORE[id].name) + ' (theirs)', supText(STORE[id]), function () { cWantStore = id; draw(); }, cWantStore === id);
              });
            }
            html += btn('Send Counter', function () {
              cover(t, function () { reviewOffer(target, give, cWantStore, cWantPts, round + 1); }, 'A counter-offer has come back from ' + tname(target) + '.');
            }) + btn('Decline the Trade', function () { cover(t, next, 'The trade with ' + tname(target) + ' was declined.'); }, 'alt');
            R(target.name + ': Counter', html);
          }
          draw();
        }
        askTarget();
      }, eventPhase);
    }

    function eventPhase() {
      var elig = alive().filter(function (t) { return t.stores.length > 0; });
      // opts.forcedEvent (test-only, same convention as the other
      // forced* hooks above): { day, type: 'raid'|'visitor', teamId }
      // forces that one day's event instead of the random day/target/
      // type draw below. No real gameplay call site ever sets this, so
      // a real game's events stay genuinely random; the raid's own
      // defense-vs-strength roll is untouched either way.
      // opts.suppressRandomEvents (test-only, same convention): skips
      // the random roll entirely on every day forcedEvent does not
      // itself claim, so a resource-math test isn't also at the mercy
      // of an unrelated raid stealing a store mid-check. No real
      // gameplay call site ever sets this.
      var forced = opts.forcedEvent && opts.forcedEvent.day === S.day;
      if (!forced && (opts.suppressRandomEvents || !elig.length || S.day === 1 || S.day === DAYS || Math.random() > 0.5)) { locationChallengePhase(); return; }
      var target = forced
        ? (S.teams[opts.forcedEvent.teamId] || elig[0])
        : elig[Math.floor(Math.random() * elig.length)];
      if (!target || !target.stores.length) { locationChallengePhase(); return; }
      var isRaid = forced ? (opts.forcedEvent.type === 'raid') : (Math.random() < 0.5);
      cover(target, function () { isRaid ? raidEvent(target) : visitorEvent(target); }, isRaid ? 'Something is happening at your shelter.' : 'Someone is at your door.');
    }

    function raidEvent(t) {
      // Builder's NPC initiative (Stage A) reinforces today's defense
      // roll only (t.npcBuilderBoost, consumed immediately below);
      // Soldier's braces the consequence instead of the roll itself --
      // a practiced fallback keeps the claimed store even when the
      // raid still gets through. Both default to 0/false, so a team
      // without that specialist sees the original, unchanged math.
      var defense = Math.round(ownSupply(t).safety || 0) + (t.npcBuilderBoost || 0);
      t.npcBuilderBoost = 0;
      var strength = 2 + Math.floor(Math.random() * 3);
      var repelled = defense >= strength;
      var lostStore = null;
      var braced = !repelled && t.npcSoldierNoLoss === S.day;
      if (repelled) t.raidsRepelled++;
      var html = h2(tname(t) + ': Raid') +
        nt('A group outside has noticed what your team is holding and tries to take it. Your defense (Safety): ' + defense + '. Their strength: ' + strength + '.');
      if (!repelled && t.stores.length) {
        t.health = Math.max(0, t.health - 1);
        if (!braced) {
          lostStore = t.stores[Math.floor(Math.random() * t.stores.length)];
          t.stores = t.stores.filter(function (id) { return id !== lostStore; });
          delete S.owner[lostStore];
        }
      }
      t.eventLessons[RAID_LESSON] = true;
      t.eventNote = repelled ? 'A raid attempt was repelled.' : (lostStore ? ('A raid took ' + STORE[lostStore].name + '. Health -1.') : 'A raid broke through, but a practiced fallback kept every claimed store in hand. Health -1.');
      // The outcome above is already resolved by the time any screen
      // would render -- an automated team has nothing left to decide,
      // so it moves straight on rather than wait on an unclickable
      // "Continue".
      if (t.automated) { locationChallengePhase(); return; }
      html += '<div class="mv-box' + (repelled ? ' good' : ' bad') + '"><div class="mv-sm" style="color:var(--tx);">' +
        (repelled ? 'Your team held the line. The raid was repelled.'
          : (lostStore ? ('The raid broke through. ' + esc(STORE[lostStore].name) + ' was lost back to the shelter pool, and your team lost 1 health.')
            : "The raid broke through, but your team's fallback plan kept every claimed store in hand. Your team still lost 1 health.")) +
        '</div></div>' +
        '<div class="mv-box"><div class="mv-sm">' + esc(RAID_LESSON) + '</div></div>';
      html += btn('Continue', locationChallengePhase);
      R(tname(t) + ': Raid', html);
    }

    function visitorEvent(t) {
      // Cautious automated default: decline, matching CAUTIOUS_WEIGHTS'
      // profile elsewhere (never spend on an unknown, no-information
      // payoff when a safe no-cost option exists).
      if (t.automated) { resolveVisitor(t, false); return; }
      var who = VISITORS[Math.floor(Math.random() * VISITORS.length)];
      var html = h2(tname(t) + ': Someone Is At Your Door') +
        nt('Your team finds ' + who + '. They are asking for help.');
      html += btn('Help Them (costs 1 point)', function () { resolveVisitor(t, true); }, '', t.points < 1) +
        btn('Turn Them Away', function () { resolveVisitor(t, false); }, 'alt');
      R(tname(t) + ': Visitor', html);
    }
    function resolveVisitor(t, helped) {
      var html = h2(tname(t) + ': Someone Is At Your Door');
      var lesson;
      if (helped) {
        t.points = Math.max(0, t.points - 1);
        if (Math.random() < 0.4) {
          var n = NEEDS[Math.floor(Math.random() * NEEDS.length)];
          t.bonus[n] += 1;
          html += nt('Your team shared what it could. It turns out this stranger had a real skill to offer: +1 ' + NL[n] + ', for the rest of the game.');
          t.eventNote = 'Helped a visitor at the door. Gained +1 ' + NL[n] + '.';
        } else {
          html += nt('Your team shared what it could. The stranger thanked you and moved on. There was no material return, but you did the right thing.');
          t.eventNote = 'Helped a visitor at the door. No material return.';
        }
        lesson = VISITOR_HELP_LESSON;
      } else {
        html += nt('Your team turned them away and kept what it had.');
        t.eventNote = 'Turned away a visitor at the door.';
        lesson = VISITOR_TURN_AWAY_LESSON;
      }
      t.eventLessons[lesson] = true;
      // State is already fully applied above. An automated team has no
      // one to click "Continue", so move straight on.
      if (t.automated) { locationChallengePhase(); return; }
      html += '<div class="mv-box"><div class="mv-sm">' + esc(lesson) + '</div></div>';
      html += btn('Continue', locationChallengePhase);
      R(tname(t) + ': Visitor', html);
    }

    /* ---------- School challenge pool (Stage 5) ----------
       A small, School-only set of scripted challenges, each gated on
       real current state (Stage 1's resource dependencies, Stage 3's
       NPC relationship memory) rather than a scripted day number --
       the same DEF-001-class discipline eventPhase already follows.
       Each challenge pre-resolves its outcome from that state (no
       choice buttons), so it works identically for a human team
       (rendered, "Continue" to acknowledge) and an automated team
       (resolved silently, same as a raid). Deliberately a small,
       hand-written set for this stage, not the eventual ~20-30
       prototype target named in Section 21 -- quality and source
       accuracy over count, per the project's own content-verification
       standard. */
    function farmMaintained(t) {
      return !!(t.usedIdeas && t.usedIdeas.s5) && (t.stores.indexOf('sc_farmstand') !== -1 || t.stores.indexOf('sc_silo') !== -1);
    }
    var SCHOOL_CHALLENGES = [
      {
        id: 'late_freeze', title: 'A Late Freeze',
        trigger: function (t) { return t.stores.indexOf('sc_farmstand') !== -1 || t.stores.indexOf('sc_silo') !== -1; },
        branch: function (t) {
          if (farmMaintained(t)) {
            return {
              text: 'An overnight freeze threatens the farmland. Because the crop has actually been harvested, not just claimed, there is already a reserve in, and what is still in the ground is a smaller loss.',
              lesson: 'A farm that is actively worked and harvested ahead of a freeze has slack to absorb one bad night. An unharvested field has none.',
              apply: function () { t.bonus.food += 1; },
              note: 'A late freeze threatened the farmland. Active harvesting absorbed it. Food +1 (lasting).'
            };
          }
          return {
            text: 'An overnight freeze hits the farmland hard. Nothing was ever harvested from it, and the exposed crop is lost outright.',
            lesson: 'Unharvested crops left standing through a cold snap are a near-total loss -- the real yield of farmland is only realized once it is actually brought in, not when it is claimed.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A late freeze destroyed an unharvested crop. Health -1.'
          };
        }
      },
      {
        id: 'boiler_strain', title: 'The Boiler Falters',
        trigger: function (t) { return t.stores.indexOf('sc_boiler') !== -1 && ownSupply(t).power <= 0; },
        branch: function (t) {
          var engineerHelped = !!(t.npcRelationship && t.npcRelationship['the Engineer'] > 0);
          if (engineerHelped) {
            return {
              text: "The boiler's igniter and circulation pump need electricity to run, even though the heat itself comes from burning fuel -- and with no power store, that line is thin. The Engineer, already trusted from an earlier fix, jury-rigs the same kind of workaround again.",
              lesson: "Most boiler and furnace heating systems depend on electricity for ignition and circulation, not just fuel -- which is why they can stop working in a power outage even with fuel still available.",
              apply: function () { t.depRescued = t.depRescued || {}; t.depRescued.school = true; },
              note: 'The boiler lost power to its igniter and pump. The Engineer kept it running. No loss.'
            };
          }
          return {
            text: "The boiler's igniter and circulation pump need electricity to run, even though the heat itself comes from burning fuel -- and with no power store and no one who knows how to work around it, the boiler stalls out for the night.",
            lesson: "Most boiler and furnace heating systems depend on electricity for ignition and circulation, not just fuel -- which is why they can stop working in a power outage even with fuel still available.",
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'The boiler stalled for lack of power. Health -1.'
          };
        }
      },
      {
        id: 'contamination_scare', title: 'A Contamination Scare',
        trigger: function (t) { return t.stores.indexOf('sc_tower') !== -1; },
        branch: function (t) {
          var hasTreatment = !!(t.usedIdeas && (t.usedIdeas.s2 || t.usedIdeas.s3)) || t.stores.indexOf('sc_lab') !== -1;
          if (hasTreatment) {
            return {
              text: 'Pressure in the water tower system drops overnight, the kind of drop that can let contaminants in at loose fittings and open taps. Because the team already has a way to treat what comes out of the line, not just restore pressure, the scare passes without anyone getting sick.',
              lesson: 'A water system that loses pressure is a contamination risk, not just a supply risk -- real boil-water advisories exist for exactly this reason. Restoring pressure is not the same as making the water safe again; treating what comes out of the tap is.',
              apply: function () {},
              note: 'A water pressure drop risked contamination. Treatment on hand prevented illness. No loss.'
            };
          }
          return {
            text: 'Pressure in the water tower system drops overnight, the kind of drop that can let contaminants in at loose fittings and open taps. With no way on hand to treat what comes out of the line, a few people drink from it before anyone notices.',
            lesson: 'A water system that loses pressure is a contamination risk, not just a supply risk -- real boil-water advisories exist for exactly this reason. Restoring pressure is not the same as making the water safe again; treating what comes out of the tap is.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A water pressure drop went untreated. Health -1.'
          };
        }
      },
      {
        id: 'beyond_the_fence', title: 'Beyond the Fence',
        trigger: function (t) { return t.stores.length > 0; },
        branch: function (t) {
          var secured = ownSupply(t).safety >= 2;
          if (secured) {
            return {
              text: 'Supplies are running low enough that someone has to go past the school grounds to look for more. With a real watch and perimeter already in place, the run goes out and comes back without incident.',
              lesson: 'Preparedness guidance consistently recommends a buddy system for exactly this kind of errand -- going out with at least one other person, and leaving word with someone about where you went, is a real safety practice, not just a feeling of safety.',
              apply: function () { t.points = Math.min(14, t.points + 1); },
              note: 'A supply run beyond the fence went out secured and came back with a little extra. Points +1.'
            };
          }
          return {
            text: 'Supplies are running low enough that someone has to go past the school grounds to look for more, with no real watch or perimeter in place to cover the run. It comes back having cost more than it gained.',
            lesson: 'Preparedness guidance consistently recommends a buddy system for exactly this kind of errand -- going out with at least one other person, and leaving word with someone about where you went, is a real safety practice, not just a feeling of safety.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'An unescorted supply run beyond the fence went badly. Health -1.'
          };
        }
      }
    ];
    // S.locId is a single location's id ('school', 'mall', ...) for a
    // >4-player game, or two of them joined with '+' (begin()'s own
    // small-game merge, e.g. 'school+hospital') for 4-or-fewer -- the
    // ORIGINAL School-only code below tested this with a plain
    // /school/.test(S.locId) regex specifically so a merged game still
    // counted. A later exact-key lookup here broke that for every
    // merged game (the single most common case: a 2-team, 4-player
    // default game merges every single time) until this was caught by
    // school-finale-branch.js failing consistently and traced to it --
    // splitting on '+' and unioning every matching location's pool
    // restores that coverage, and extends it correctly: a merged game
    // now gets every included location's pool live, not just School's.
    function locationPoolsForLocId(locId) {
      return locId.split('+').reduce(function (acc, id) { return LOCATION_CHALLENGES[id] ? acc.concat(LOCATION_CHALLENGES[id]) : acc; }, []);
    }
    // Stage C generalizes this from School-only to every location via
    // LOCATION_CHALLENGES (defined below, with the School's pool
    // unchanged) -- School's own gating (not day 1 or the last day, a
    // 40% chance) and every other behavior here is reproduced exactly
    // as it was, just no longer hardcoded to one location's pool.
    // opts.forcedChallengeSequence (test-only, same convention as
    // forcedCrisisSequence/forcedEvent above): an array indexed by
    // S.day - 1 giving a challenge id to force on that day, or a falsy
    // entry to fall through to the normal random gating. The forced
    // challenge's own trigger must still actually be true for some
    // team -- this never invents eligibility a real trigger didn't
    // establish, it only removes the day-1/last-day/40%-chance gate
    // and the random pick among options, so a test can reach a
    // specific challenge's specific branch deterministically. No real
    // gameplay call site ever sets this.
    function locationChallengePhase() {
      var pool = locationPoolsForLocId(S.locId);
      if (!pool.length) { afterClaim(); return; }
      var forcedId = opts.forcedChallengeSequence && opts.forcedChallengeSequence[S.day - 1];
      if (!forcedId && (S.day === 1 || S.day === DAYS || Math.random() > 0.4)) { afterClaim(); return; }
      var elig = alive().filter(function (t) { return pool.some(function (c) { return c.trigger(t); }); });
      if (!elig.length) { afterClaim(); return; }
      var target, challenge;
      if (forcedId) {
        challenge = pool.filter(function (c) { return c.id === forcedId; })[0];
        target = challenge && elig.filter(function (t) { return challenge.trigger(t); })[0];
        if (!challenge || !target) { afterClaim(); return; }
      } else {
        target = elig[Math.floor(Math.random() * elig.length)];
        var options = pool.filter(function (c) { return c.trigger(target); });
        challenge = options[Math.floor(Math.random() * options.length)];
      }
      cover(target, function () { runLocationChallenge(target, challenge); }, 'Something at the shelter needs attention.');
    }
    function runLocationChallenge(t, c) {
      var branch = c.branch(t);
      branch.apply(t);
      t.eventLessons[branch.lesson] = true;
      t.eventNote = branch.note;
      if (t.automated) { afterClaim(); return; }
      var html = h2(tname(t) + ': ' + c.title) + nt(branch.text) +
        '<div class="mv-box"><div class="mv-sm">' + esc(branch.lesson) + '</div></div>' +
        btn('Continue', afterClaim);
      R(tname(t) + ': ' + c.title, html);
    }

    function afterClaim() { moral ? policyPhase() : resolveDay(); }

    function policyPhase() {
      var list = alive().filter(function (t) { return t.stores.length; });
      if (!list.length) { decisionPhase(); return; }
      turns(list, function (t, next) {
        // Automated: keep the sensible default every store is already
        // claimed with ('trade' -- three quarters kept, a quarter
        // shared) rather than weigh a three-way split with no richer
        // model of the shelter's collective risk. No change needed --
        // just move on.
        if (t.automated) { next(); return; }
        function draw() {
          var html = h2(tname(t) + ': Store Policies') +
            nt('Set a secret policy on each store. Open Door gives half of its supply to the shared stock and costs you half of it. Trade keeps three quarters for you and shares a quarter. Hoard keeps all of it for you and shares nothing. The council keeps a private ledger of who shares and who hoards.');
          t.stores.forEach(function (id) {
            var pol = t.pol[id] || 'trade';
            html += '<div class="mv-box"><div class="mv-ct">' + esc(STORE[id].name) + '</div><div class="mv-sm">' + supText(STORE[id]) + '</div><div class="mv-seg">' +
              [['open', 'Open Door'], ['trade', 'Trade'], ['hoard', 'Hoard']].map(function (o) {
                return '<button class="' + (pol === o[0] ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { t.pol[id] = o[0]; draw(); }) + ')">' + o[1] + '</button>';
              }).join('') + '</div></div>';
          });
          html += btn('Seal Policies', next);
          R(t.name + ': Policies', html);
        }
        draw();
      }, decisionPhase);
    }

    function decisionPhase() {
      var dec = S.cur.dec;
      turns(alive(), function (t, next) {
        if (t.automated) { S.cur.sealed[t.id] = automatedNightChoice(t, dec); next(); return; }
        var flip = Math.random() < 0.5;
        var opts2 = [{ k: 'give', label: dec.give, sub: 'Costs your team ' + dec.cost + ' points' }, { k: 'keep', label: dec.keep, sub: 'Earns your team ' + dec.gain + ' points' }];
        if (flip) opts2.reverse();
        var html = h2(esc(dec.title)) + '<div class="mv-tag">' + esc(dec.theme) + '</div>' + nt(esc(dec.text)) +
          '<div class="mv-sm" style="margin-bottom:6px;">Talk it over as a team. Your choice is sealed the moment you tap it.</div>';
        opts2.forEach(function (o) { html += card(esc(o.label), o.sub, function () { S.cur.sealed[t.id] = o.k; next(); }); });
        R(t.name + ': Night Decision', html);
      }, afterDecision);
    }

    function afterDecision() {
      var dec = S.cur.dec;
      var senders = alive().filter(function (t) { return allies(t).length > 0; });
      if (dec.type === 'pub' || !senders.length) { resolveDay(); return; }
      turns(senders, function (t, next) {
        // Automated: always report truthfully, backed by a modest,
        // low-risk stake -- there is no benefit modeled for lying
        // (it only risks the stake and council trust if exposed), so
        // honesty is the simple, programmed default, not a weighed
        // decision needing npcDecide.
        if (t.automated) {
          var truePick = S.cur.sealed[t.id] || 'keep';
          var amt = Math.min(1, t.points);
          allies(t).forEach(function (a) { S.cur.claims.push({ from: t, to: a, claim: truePick, stake: amt, bet: 'ignore' }); });
          next();
          return;
        }
        var pick = null, stake = 0;
        function draw() {
          var html = h2('Report to Your Allies') +
            nt('Tell ' + allies(t).map(tname).join(', ') + ' what your team chose last night. You may tell the truth or not. Back it with points to make it believable. A false report forfeits the stake to them and costs your team council trust.') +
            card('We gave: ' + esc(dec.give), '', function () { pick = 'give'; draw(); }, pick === 'give') +
            card('We kept: ' + esc(dec.keep), '', function () { pick = 'keep'; draw(); }, pick === 'keep') +
            '<div class="mv-tag" style="margin-top:12px;">Stake behind the report</div><div class="mv-seg">' +
            [0, 1, 2].map(function (s) { return '<button class="' + (stake === s ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { stake = s; draw(); }) + ')">' + s + ' pts</button>'; }).join('') + '</div>' +
            (pick ? btn('Send Report', function () {
              var amt = Math.min(stake, t.points);
              allies(t).forEach(function (a) { S.cur.claims.push({ from: t, to: a, claim: pick, stake: amt, bet: 'ignore' }); });
              next();
            }) : '<div class="mv-sm" style="margin-top:10px;">Choose what to report.</div>');
          R(t.name + ': Report', html);
        }
        draw();
      }, function () {
        var recv = alive().filter(function (t) { return S.cur.claims.some(function (c) { return c.to === t; }); });
        betPhase(recv);
      });
    }

    function betPhase(recv) {
      if (!recv.length) { resolveDay(); return; }
      turns(recv, function (t, next) {
        var mine = S.cur.claims.filter(function (c) { return c.to === t; });
        // Automated: ignore every incoming report -- no risk, no
        // information advantage modeled to act on without a deeper
        // lie-detection simulation the plan never called for.
        if (t.automated) { mine.forEach(function (c) { c.bet = 'ignore'; }); next(); return; }
        function draw() {
          var html = h2('Reports to Your Team') +
            nt('Each ally says what it chose. Trust is a bet of 1 or 2 points that the report is true. Doubt is a challenge: it pays 2 if you catch a lie and costs 1 if the report was true. Ignore keeps your points safe.');
          mine.forEach(function (c) {
            html += '<div class="mv-box"><div class="mv-ct">' + tname(c.from) + ' says: we ' + (c.claim === 'give' ? 'GAVE' : 'KEPT') + '</div><div class="mv-sm">Backed with ' + c.stake + ' pts.</div><div class="mv-seg">' +
              [['trust1', 'Trust 1'], ['trust2', 'Trust 2'], ['doubt', 'Doubt'], ['ignore', 'Ignore']].map(function (b) {
                return '<button class="' + (c.bet === b[0] ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { c.bet = b[0]; draw(); }) + ')">' + b[1] + '</button>';
              }).join('') + '</div></div>';
          });
          html += btn('Lock Bets', next);
          R(t.name + ': Bets', html);
        }
        draw();
      }, resolveDay);
    }

    /* ---------- supply math ---------- */
    function polFactor(pol) { return !moral ? 1 : (pol === 'open' ? 0.5 : (pol === 'hoard' ? 1 : 0.75)); }
    function poolFactor(pol) { return !moral ? 0 : (pol === 'open' ? 0.5 : (pol === 'trade' ? 0.25 : 0)); }
    /* Boarding School resource/world-state engine (Stage 1). Scoped to
       specific store ids only -- every other location's stores take the
       same path they always have. */
    var FARM_CLUSTER_IDS = ['sc_farmstand', 'sc_silo'];
    var FARM_DAILY_CAP = 3;
    function farmClusterFood(t) {
      // Real prerequisite: the farm cluster produces nothing until the
      // team has actually harvested the farmland (idea s5) -- claiming
      // the stores alone is no longer enough. Capped so owning both
      // stores isn't simply their flat totals added together: this is a
      // genuine renewable-production limit, not a recolored consumable
      // (see Section 17/19 of the design doc for why this wasn't true
      // before this stage).
      if (!t.usedIdeas || !t.usedIdeas.s5) return 0;
      var raw = 0;
      FARM_CLUSTER_IDS.forEach(function (id) { if (t.stores.indexOf(id) !== -1) raw += (STORE[id].sup.food || 0); });
      return Math.min(raw, FARM_DAILY_CAP);
    }

    /* ---------- resource interdependency and renewable mechanics
       (Stage B, full-development expansion) ----------
       The same two patterns the School's farm cluster and Dining Hall
       established in Stage 1, extended to the other five locations --
       each with its own member stores, idea gate, daily cap, and
       dependency, authentic to that location rather than a recolored
       copy of the School's. */
    var RENEWABLE_CLUSTERS = [
      // Mall: a jury-rigged backup grid, not a renewable "harvest" --
      // the same cap-and-gate shape, pointed at the Mall's own
      // electronics/battery stores instead of farmland.
      { loc: 'mall', ideaId: 'm2', ids: ['elec', 'batt'], cap: 3, need: 'power' },
      // Airport: the farmland idea (a3) already existed as flavor text
      // with no store behind it -- the Cargo Hangar's own "Farm
      // Shipment" stock is the real access point this gates.
      { loc: 'airport', ideaId: 'a3', ids: ['ap_cargo'], cap: 2, need: 'food' },
      // Hospital: the pathology lab and supply closet, kept running as
      // an ongoing compounding operation rather than a one-time raid.
      { loc: 'hospital', ideaId: 'h3', ids: ['hp_lab', 'hp_supply'], cap: 2, need: 'medicine' },
      // Hotel: the Loading Dock is the real access point behind the
      // existing "fish the river" idea (ht3) -- what the boats
      // actually bring back is stored and moved through the dock.
      { loc: 'hotel', ideaId: 'ht3', ids: ['ht_dock'], cap: 2, need: 'food' },
      // Military Base: siphoned vehicle fuel/parts from the motor pool,
      // kept up as an ongoing scavenging operation (mb1), not a
      // one-time strip-down.
      { loc: 'military', ideaId: 'mb1', ids: ['mb_motorpool'], cap: 2, need: 'power' }
    ];
    var RENEWABLE_CLUSTER_IDS = RENEWABLE_CLUSTERS.reduce(function (acc, c) { return acc.concat(c.ids); }, []);
    function renewableClusterSupply(t, o) {
      RENEWABLE_CLUSTERS.forEach(function (c) {
        if (!t.usedIdeas || !t.usedIdeas[c.ideaId]) return;
        var raw = 0;
        c.ids.forEach(function (id) { if (t.stores.indexOf(id) !== -1 && STORE[id]) raw += (STORE[id].sup[c.need] || 0); });
        o[c.need] += Math.min(raw, c.cap);
      });
    }
    // True "any other source" check for a dependency below -- counts a
    // role's flat daily bonus too, but never the dependent store's own
    // listed supply (excludeId), so a store that happens to also supply
    // a little of its own dependency can't trivially satisfy itself.
    function hasAnySup(t, need, excludeId) {
      if ((t.bonus[need] || 0) > 0) return true;
      var any = false;
      t.stores.forEach(function (id) { if (id !== excludeId && STORE[id] && (STORE[id].sup[need] || 0) > 0) any = true; });
      return any;
    }
    var SUPPLY_DEPENDENCIES = [
      // Mall: the Food Court Kitchen's fresh food is a real looting
      // target without any security presence nearby.
      { storeId: 'kitchen', need: 'food', ok: function (t, id) { return hasAnySup(t, 'safety', id); } },
      // Airport: the Charging Station Bank runs down fast without the
      // Maintenance Closet's spare parts and upkeep.
      { storeId: 'ap_charge', need: 'power', ok: function (t) { return t.stores.indexOf('ap_maint') !== -1; } },
      // Hospital: the Blood Bank Fridge's cold chain fails without
      // power -- the exact risk its own hidden-item note already
      // names.
      { storeId: 'hp_blood', need: 'medicine', ok: function (t, id) { return hasAnySup(t, 'power', id); } },
      // Hotel: the Banquet Kitchen's food prep needs a real water
      // source of its own, not just what little the kitchen itself
      // happens to carry.
      { storeId: 'ht_kitchen', need: 'food', ok: function (t, id) { return hasAnySup(t, 'water', id); } },
      // Military Base: the Fuel Depot's reserves are a real pilferage
      // risk without the Armory's security presence nearby.
      { storeId: 'mb_fuel', need: 'power', ok: function (t) { return t.stores.indexOf('mb_armory') !== -1; } }
    ];
    function applySupplyDependencies(t, o) {
      SUPPLY_DEPENDENCIES.forEach(function (dep) {
        if (t.stores.indexOf(dep.storeId) === -1) return;
        if (dep.ok(t, dep.storeId)) return;
        o[dep.need] -= (STORE[dep.storeId].sup[dep.need] || 0) * 0.5;
      });
    }
    /* ---------- location challenge pools (Stage C, full-development
       expansion) ----------
       The School's own challenge pool (Stage 5, above) generalized to
       the other five locations -- each pool genuinely distinct, not a
       recolored copy: its own renewable-cluster integrity check (Stage
       B), its own resource-dependency rescue tied to a specialist whose
       expertise actually fits that location (not an arbitrary pick),
       its own security scenario (a different condition per location,
       not the same safety>=2 check renamed), and its own location-
       authentic hazard. Competing priorities and delayed consequences:
       a cluster left to fail (t.locClusterFailed) makes that same
       location's own dependency challenge strictly worse later in the
       same game -- unresolved strain compounds, it does not reset. */
    function clusterMaintained(t, locId) {
      var c = RENEWABLE_CLUSTERS.filter(function (x) { return x.loc === locId; })[0];
      if (!c) return false;
      return !!(t.usedIdeas && t.usedIdeas[c.ideaId]) && c.ids.some(function (id) { return t.stores.indexOf(id) !== -1; });
    }
    function escalatedHealthLoss(t, base) { return Math.max(0, t.health - (t.locClusterFailed ? base + 1 : base)); }
    // Stage D: delayed consequences that extend past a health number --
    // a dependency challenge going badly leaves that one need
    // genuinely diminished for the rest of THIS game, not just a
    // one-day deduction. Capped at -2 so one bad run doesn't spiral
    // into an unrecoverable, unfair permanent disadvantage; never
    // persists into a later game (t.bonus is per-team, per-game state).
    function permanentResourceLoss(t, need) { t.bonus[need] = Math.max(-2, (t.bonus[need] || 0) - 0.5); }
    // Section 8 (Immediate Excitement, Momentum, and the Reward/
    // Punishment System): "Fairness and recovery" -- every delayed
    // punishment above needs a real way back, mirrored after the
    // trust mechanic's own two-way adjustability (Moral Mode's trust
    // moves up AND down from later choices, never a one-way ratchet),
    // not left to sit at its floor for the rest of the game. Never
    // recovers past 0 -- this claws back a loss, it never turns into a
    // net bonus on its own.
    function recoverResourceLoss(t, need, amount) { t.bonus[need] = Math.min(0, (t.bonus[need] || 0) + amount); }
    // Reuses Stage B's own SUPPLY_DEPENDENCIES entry and its exact ok()
    // check -- not a separately reinvented resource threshold -- so a
    // dependency challenge's trigger can never disagree with the real
    // dependency it is about. (An earlier draft checked a flat
    // ownSupply(t).<need> <= 0 instead; for a dependent store that
    // supplies some of its own need, like the Charging Station Bank
    // supplying power itself, that reads as never failing, since the
    // store's own halved contribution alone keeps net supply above
    // zero -- a real bug this fixes by checking the actual dependency
    // instead of a proxy for it.)
    function dependencyFailing(t, storeId) {
      var dep = SUPPLY_DEPENDENCIES.filter(function (d) { return d.storeId === storeId; })[0];
      return !!dep && t.stores.indexOf(storeId) !== -1 && !dep.ok(t, storeId);
    }

    var MALL_CHALLENGES = [
      {
        id: 'mall_grid_sputters', title: 'The Grid Sputters',
        trigger: function (t) { return t.stores.indexOf('elec') !== -1 || t.stores.indexOf('batt') !== -1; },
        branch: function (t) {
          if (clusterMaintained(t, 'mall')) {
            return {
              text: "The loading-dock generator misfires overnight. Because it has actually been kept fed and maintained, not just started once, the team catches it before it stalls out completely.",
              lesson: 'A generator kept on a maintenance routine -- fuel, oil, filters checked on a schedule -- fails in small, catchable ways. One left running unattended fails all at once, usually at the worst time.',
              apply: function () { t.bonus.power += 1; },
              note: 'The generator misfired but a maintained grid caught it early. Power +1 (lasting).'
            };
          }
          return {
            text: "The loading-dock generator was started once and never kept up afterward. It stalls out overnight with nobody noticing until the cold sets in.",
            lesson: 'A generator is a system to maintain continuously, not a one-time fix -- fuel, oil, and filters all need attention on a schedule, or it fails without warning.',
            apply: function () { t.locClusterFailed = true; t.health = Math.max(0, t.health - 1); },
            note: 'An unmaintained generator stalled out overnight. Health -1.'
          };
        }
      },
      {
        id: 'mall_kitchen_looted', title: 'Looters at the Kitchen',
        trigger: function (t) { return dependencyFailing(t, 'kitchen'); },
        branch: function (t) {
          var builderHelped = !!(t.npcRelationship && t.npcRelationship['the Builder'] > 0);
          if (builderHelped) {
            return {
              text: 'Word gets around that the Food Court Kitchen is unguarded. With the Builder already trusted from an earlier reinforcement job, a barricade goes up fast enough to turn the looters away.',
              lesson: 'An unsecured food source in a shared space is a predictable target the moment it becomes known, not a surprise -- a physical barrier is a commonly recommended first layer against opportunistic looting, though it is not a guarantee without a security presence behind it.',
              apply: function () { t.depRescued = t.depRescued || {}; t.depRescued.mall = true; },
              note: 'Looters tried the Food Court Kitchen. A prior reinforcement held. No loss.'
            };
          }
          return {
            text: 'Word gets around that the Food Court Kitchen is unguarded, and with no security presence and no one who already knows how to brace it fast, looters clear out what they can carry.',
            lesson: 'An unsecured food source in a shared space is a predictable target the moment it becomes known, not a surprise -- a physical barrier is a commonly recommended first layer against opportunistic looting, though it is not a guarantee without a security presence behind it.',
            apply: function (t2) { t2.health = escalatedHealthLoss(t2, 1); permanentResourceLoss(t2, 'food'); },
            note: t.locClusterFailed ? 'Looters cleared the unguarded kitchen, on top of an already-failing grid. Health -2.' : 'Looters cleared the unguarded kitchen. Health -1.'
          };
        }
      },
      {
        id: 'mall_crowd_at_doors', title: 'Crowd at the Doors',
        trigger: function (t) { return t.stores.length > 0; },
        branch: function (t) {
          var secured = (ownSupply(t).safety || 0) >= 2 || !!(t.crewId === 'officer' && t.npcRelationship && t.npcRelationship['the Officer'] > 0);
          if (secured) {
            return {
              text: 'A crowd gathers at the mall entrance, drawn by the same rumor everyone else heard. A real security presence, or someone already trained in reading a crowd before it turns, keeps the doors orderly.',
              lesson: 'Reading a crowd and de-escalating it safely is a trained skill, which is why retail security and crowd-management training exist -- an untrained presence is more likely to misjudge the moment, in either direction, until it is too late to act calmly.',
              apply: function () { t.points = Math.min(14, t.points + 1); },
              note: 'A crowd at the doors was managed calmly. Points +1.'
            };
          }
          return {
            text: 'A crowd gathers at the mall entrance, drawn by the same rumor everyone else heard, and with no trained presence to manage it, the doors are forced before anyone can organize a response.',
            lesson: 'Reading a crowd and de-escalating it safely is a trained skill, which is why retail security and crowd-management training exist -- an untrained presence is more likely to misjudge the moment, in either direction, until it is too late to act calmly.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A crowd forced the doors. Health -1.'
          };
        }
      },
      {
        id: 'mall_escalator_jam', title: 'The Escalators Give Out',
        trigger: function (t) { return Object.keys(t.searched || {}).length >= 2; },
        branch: function (t) {
          var hasTools = t.stores.indexOf('hard') !== -1 || t.crewId === 'builder';
          if (hasTools) {
            return {
              text: 'A stalled escalator traps someone climbing it on foot -- the tread gaps that are harmless while it is running become a real pinch hazard once the motor stops. A hardware-store toolkit, or someone who already knows how to free a jammed mechanism, gets them out without injury.',
              lesson: "Escalators depend on their motor and brake to move safely; a stalled escalator climbed by hand is a genuine entrapment and fall hazard, not just an inconvenience, because the tread gaps and steps were never designed to be climbed manually.",
              apply: function () {},
              note: 'A stalled escalator trapped someone briefly. Tools on hand freed them safely. No loss.'
            };
          }
          return {
            text: 'A stalled escalator traps someone climbing it on foot -- the tread gaps that are harmless while it is running become a real pinch hazard once the motor stops, and with no tools and no one who knows the mechanism, freeing them costs an injury.',
            lesson: "Escalators depend on their motor and brake to move safely; a stalled escalator climbed by hand is a genuine entrapment and fall hazard, not just an inconvenience, because the tread gaps and steps were never designed to be climbed manually.",
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A stalled escalator caused an injury freeing someone trapped in it. Health -1.'
          };
        }
      },
      {
        id: 'mall_second_chance_kitchen', title: 'A Second Chance at the Kitchen',
        trigger: function (t) { return (t.bonus.food || 0) < 0; },
        // This one deliberately does NOT reuse the original bad branch's
        // own builderHelped check (t.npcRelationship['the Builder'] > 0)
        // the way every other location's Second Chance below does --
        // confirmed, by actually running it, to be structurally
        // unreachable here specifically: the Builder's own baseline role
        // bonus (Safety +1, every day) already satisfies this exact
        // dependency's own safety check, so a team that ever suffers
        // this loss in the first place cannot have Builder as its crew,
        // and therefore can never be offered the Builder's initiative to
        // build that relationship afterward. A team's own later safety
        // investment -- the Security Office, the one store that
        // satisfies the same dependency check an after-the-fact way --
        // is the reachable equivalent.
        branch: function (t) {
          var nowSecured = t.stores.indexOf('secur') !== -1 || (ownSupply(t).safety || 0) >= 2;
          if (nowSecured) {
            return {
              text: 'The Food Court Kitchen is still short from the earlier looting. With a real security presence in place now, the team reinforces what is left and recovers some of what was taken.',
              lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
              apply: function () { recoverResourceLoss(t, 'food', 0.5); },
              note: 'A security presence helped recover some of what the kitchen looting cost. Food bonus partially restored.'
            };
          }
          return {
            text: 'The Food Court Kitchen is still short from the earlier looting, and with still no real security presence in place, the loss stands.',
            lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
            apply: function () {},
            note: 'The kitchen looting loss still stands. No recovery yet.'
          };
        }
      }
    ];

    var AIRPORT_CHALLENGES = [
      {
        id: 'airport_farm_run_dries_up', title: 'The Farm Run Runs Dry',
        trigger: function (t) { return t.stores.indexOf('ap_cargo') !== -1; },
        branch: function (t) {
          if (clusterMaintained(t, 'airport')) {
            return {
              text: 'A rutted stretch of the access road past the runway threatens to cut off the farmland supply run. Because the route has actually been driven and kept clear day after day, not claimed once and forgotten, the team already knows the detour.',
              lesson: 'A supply route, like a renewable food source, only stays useful if someone keeps actually running it -- the knowledge of how to keep it open is itself part of what maintaining it produces.',
              apply: function () { t.bonus.food += 1; },
              note: 'A blocked access road was already known and worked around. Food +1 (lasting).'
            };
          }
          return {
            text: 'A rutted stretch of the access road past the runway cuts off the farmland supply run. The route was only ever driven once, so nobody on the team actually knows a way around it.',
            lesson: 'A renewable food source only stays reachable if the route to it is kept up continuously -- a route driven once and left is no more reliable than the field would be if nobody ever harvested it again.',
            apply: function () { t.locClusterFailed = true; t.health = Math.max(0, t.health - 1); },
            note: 'A blocked access road cut off the farm run. Health -1.'
          };
        }
      },
      {
        id: 'airport_charging_bank_drains', title: 'The Charging Bank Drains',
        trigger: function (t) { return dependencyFailing(t, 'ap_charge'); },
        branch: function (t) {
          var pilotHelped = !!(t.npcRelationship && t.npcRelationship['the Pilot'] > 0);
          if (pilotHelped) {
            return {
              text: 'The Charging Station Bank drains overnight with no power store feeding it. The Pilot, already trusted from an earlier backup-power call, runs the same kind of contingency check that grounds a pre-flight inspection and rigs a line before it goes fully dead.',
              lesson: 'A charging or power-distribution system that is only ever fed when it happens to have slack runs down exactly when it is needed most -- contingency planning done ahead of a stress point holds up; improvising after it fails usually does not.',
              apply: function () { t.depRescued = t.depRescued || {}; t.depRescued.airport = true; },
              note: 'The Charging Station Bank nearly drained. A prior contingency fix held. No loss.'
            };
          }
          return {
            text: 'The Charging Station Bank drains overnight with no power store feeding it and no one who already knows how to work around it, leaving the team without it for the day.',
            lesson: 'A charging or power-distribution system that is only ever fed when it happens to have slack runs down exactly when it is needed most -- contingency planning done ahead of a stress point holds up; improvising after it fails usually does not.',
            apply: function (t2) { t2.health = escalatedHealthLoss(t2, 1); permanentResourceLoss(t2, 'power'); },
            note: t.locClusterFailed ? 'The Charging Station Bank drained, on top of an already-failing farm run. Health -2.' : 'The Charging Station Bank drained overnight. Health -1.'
          };
        }
      },
      {
        id: 'airport_beyond_fence_line', title: 'Beyond the Fence Line',
        trigger: function (t) { return t.stores.length > 0; },
        branch: function (t) {
          var secured = (ownSupply(t).safety || 0) >= 2 || pactSupply(t).safety > 0;
          if (secured) {
            return {
              text: 'Someone is spotted working along the perimeter fence line. A real checkpoint presence, coordinated with allied teams rather than kept alone, intercepts them before they get through.',
              lesson: 'Airport perimeter security relies on checkpoints and coordinated coverage, not a single guard -- a controlled-access facility is only as secure as its weakest unwatched stretch of fence, which is why coordination across more than one post matters.',
              apply: function () { t.points = Math.min(14, t.points + 1); },
              note: 'A perimeter breach was intercepted at the fence line. Points +1.'
            };
          }
          return {
            text: 'Someone is spotted working along the perimeter fence line, and with no coordinated checkpoint coverage, they get through before anyone can respond.',
              lesson: 'Airport perimeter security relies on checkpoints and coordinated coverage, not a single guard -- a controlled-access facility is only as secure as its weakest unwatched stretch of fence, which is why coordination across more than one post matters.',
              apply: function () { t.health = Math.max(0, t.health - 1); },
              note: 'A perimeter breach at the fence line went unchecked. Health -1.'
          };
        }
      },
      {
        id: 'airport_fumes_on_tarmac', title: 'Fumes on the Tarmac',
        trigger: function (t) { return t.stores.indexOf('ap_fuel') !== -1; },
        branch: function (t) {
          var ventilated = t.stores.indexOf('ap_security') !== -1 || t.stores.indexOf('ap_maint') !== -1;
          if (ventilated) {
            return {
              text: 'Fuel vapor builds up near the Tarmac Fuel Depot overnight. Because the team already has a safety or maintenance presence keeping the area ventilated and clear of ignition sources, nothing comes of it.',
              lesson: 'Aviation and vehicle fuel vapors are flammable and, in enclosed or still air, heavier than the surrounding air -- real safety protocol around fuel storage is ventilation and ignition control, not just keeping the fuel itself contained.',
              apply: function () {},
              note: 'Fuel vapor built up near the depot. Ventilation on hand kept it safe. No loss.'
            };
          }
          return {
            text: 'Fuel vapor builds up near the Tarmac Fuel Depot overnight, and with no one keeping the area ventilated or clear of ignition sources, someone is overcome by the fumes before it is noticed.',
            lesson: 'Aviation and vehicle fuel vapors are flammable and, in enclosed or still air, heavier than the surrounding air -- real safety protocol around fuel storage is ventilation and ignition control, not just keeping the fuel itself contained.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'Unventilated fuel vapor near the depot caused an injury. Health -1.'
          };
        }
      },
      {
        id: 'airport_second_chance_charging', title: 'A Second Chance at the Charging Bank',
        trigger: function (t) { return (t.bonus.power || 0) < 0; },
        branch: function (t) {
          var pilotHelped = !!(t.npcRelationship && t.npcRelationship['the Pilot'] > 0);
          if (pilotHelped) {
            return {
              text: 'The Charging Station Bank is still running thin from the earlier drain. The Pilot, now trusted, rigs the same kind of contingency fix and recovers some of what was lost.',
              lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
              apply: function () { recoverResourceLoss(t, 'power', 0.5); },
              note: 'The Pilot helped recover some of what the charging bank drain cost. Power bonus partially restored.'
            };
          }
          return {
            text: 'The Charging Station Bank is still running thin from the earlier drain, and with no one trusted enough yet to rig a fix, the loss stands.',
            lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
            apply: function () {},
            note: 'The charging bank drain loss still stands. No recovery yet.'
          };
        }
      }
    ];

    var HOSPITAL_CHALLENGES = [
      {
        id: 'hospital_compounding_falters', title: 'The Compounding Line Falters',
        trigger: function (t) { return t.stores.indexOf('hp_lab') !== -1 || t.stores.indexOf('hp_supply') !== -1; },
        branch: function (t) {
          if (clusterMaintained(t, 'hospital')) {
            return {
              text: "The compounding lab's raw-ingredient stock runs low overnight. Because the Supply Closet has actually been kept restocked as an ongoing operation, not left to run on whatever was first on the shelf, the line keeps producing.",
              lesson: 'A compounding operation is only as reliable as its raw-supply chain -- the equipment itself is the easy part; keeping the ingredients flowing day after day is what actually determines whether it keeps producing.',
              apply: function () { t.bonus.medicine += 1; },
              note: 'The compounding line nearly ran short. A kept-up supply chain caught it. Medicine +1 (lasting).'
            };
          }
          return {
            text: "The compounding lab's raw-ingredient stock runs out overnight. The Supply Closet was only ever stocked once, so there is nothing left to keep the line running.",
            lesson: 'A compounding operation is only as reliable as its raw-supply chain -- the equipment itself is the easy part; keeping the ingredients flowing day after day is what actually determines whether it keeps producing.',
            apply: function () { t.locClusterFailed = true; t.health = Math.max(0, t.health - 1); },
            note: 'An unrestocked compounding line ran dry overnight. Health -1.'
          };
        }
      },
      {
        id: 'hospital_cold_chain_breaks', title: 'The Cold Chain Breaks',
        trigger: function (t) { return dependencyFailing(t, 'hp_blood'); },
        branch: function (t) {
          var doctorHelped = !!(t.npcRelationship && t.npcRelationship['the Doctor'] > 0);
          if (doctorHelped) {
            return {
              text: 'The Blood Bank Fridge loses power overnight, putting its cold chain at risk. The Doctor, already trusted from an earlier call, triages what can still be safely used and relocates what cannot before it spoils.',
              lesson: 'Blood products and many medicines must be kept within a narrow refrigerated range to stay safe -- a broken cold chain is a loss of the supply itself, not just an inconvenience, which is why triage has to happen before anyone assumes it is still usable.',
              apply: function () { t.depRescued = t.depRescued || {}; t.depRescued.hospital = true; },
              note: "The Blood Bank Fridge's cold chain broke. A prior relationship with the Doctor saved the stock. No loss."
            };
          }
          return {
            text: 'The Blood Bank Fridge loses power overnight, and with no one trained to triage the cold chain break in time, the stock spoils before anyone notices.',
            lesson: 'Blood products and many medicines must be kept within a narrow refrigerated range to stay safe -- a broken cold chain is a loss of the supply itself, not just an inconvenience, which is why triage has to happen before anyone assumes it is still usable.',
            apply: function (t2) { t2.health = escalatedHealthLoss(t2, 1); permanentResourceLoss(t2, 'medicine'); },
            note: t.locClusterFailed ? "The Blood Bank Fridge's cold chain broke, on top of an already-failing compounding line. Health -2." : "The Blood Bank Fridge's cold chain broke overnight. Health -1."
          };
        }
      },
      {
        id: 'hospital_ward_short_staffed', title: 'A Ward Short-Staffed',
        trigger: function (t) { return t.stores.length > 0; },
        branch: function (t) {
          var covered = t.crewId === 'doctor' || t.crewId === 'nurse' || t.crewId === 'vet';
          if (covered) {
            return {
              text: 'A ward is left short-staffed overnight as everyone else is pulled toward the day’s crisis. With clinically trained hands already on the team, the ward is covered without anyone going untreated.',
              lesson: 'Clinical coverage is a staffing problem, not a supply problem -- the best-stocked ward still fails a patient if nobody trained is actually there to use what is on the shelf.',
              apply: function () { t.points = Math.min(14, t.points + 1); },
              note: 'A short-staffed ward was covered by trained hands. Points +1.'
            };
          }
          return {
            text: 'A ward is left short-staffed overnight as everyone else is pulled toward the day’s crisis, and with nobody clinically trained free to cover it, a patient goes untreated.',
            lesson: 'Clinical coverage is a staffing problem, not a supply problem -- the best-stocked ward still fails a patient if nobody trained is actually there to use what is on the shelf.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A short-staffed ward left a patient untreated. Health -1.'
          };
        }
      },
      {
        id: 'hospital_medication_mixup', title: 'A Medication Mix-Up',
        trigger: function (t) { return t.stores.indexOf('hp_pharm') !== -1 || t.stores.indexOf('hp_icu') !== -1; },
        branch: function (t) {
          var trained = t.crewId === 'doctor' || t.crewId === 'nurse' || t.crewId === 'vet';
          if (trained) {
            return {
              text: 'Two look-alike medications nearly get swapped during a rushed handout. Clinically trained hands on the team catch the labeling before it reaches anyone.',
              lesson: 'Medication mix-ups from look-alike packaging or names are a well-documented, serious source of preventable harm in understaffed or rushed care settings -- the fix is trained double-checking of labels, not caution alone.',
              apply: function () {},
              note: 'A medication mix-up was caught before it reached anyone. No loss.'
            };
          }
          return {
            text: 'Two look-alike medications get swapped during a rushed handout, with no one clinically trained free to double-check the labels first.',
            lesson: 'Medication mix-ups from look-alike packaging or names are a well-documented, serious source of preventable harm in understaffed or rushed care settings -- the fix is trained double-checking of labels, not caution alone.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A medication mix-up went uncaught. Health -1.'
          };
        }
      },
      {
        id: 'hospital_second_chance_cold_chain', title: 'A Second Chance on the Cold Chain',
        trigger: function (t) { return (t.bonus.medicine || 0) < 0; },
        branch: function (t) {
          var doctorHelped = !!(t.npcRelationship && t.npcRelationship['the Doctor'] > 0);
          if (doctorHelped) {
            return {
              text: 'The Blood Bank Fridge’s stock is still thinner from the earlier cold-chain break. The Doctor, now trusted, triages what is left more carefully and recovers some of what was lost.',
              lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
              apply: function () { recoverResourceLoss(t, 'medicine', 0.5); },
              note: 'The Doctor helped recover some of what the cold-chain break cost. Medicine bonus partially restored.'
            };
          }
          return {
            text: 'The Blood Bank Fridge’s stock is still thinner from the earlier cold-chain break, and with no one trusted enough yet to triage it, the loss stands.',
            lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
            apply: function () {},
            note: 'The cold-chain break loss still stands. No recovery yet.'
          };
        }
      }
    ];

    var HOTEL_CHALLENGES = [
      {
        id: 'hotel_river_run_thins', title: 'The River Run Thins Out',
        trigger: function (t) { return t.stores.indexOf('ht_dock') !== -1; },
        branch: function (t) {
          if (clusterMaintained(t, 'hotel')) {
            return {
              text: 'A run of poor weather thins out the river catch for a few days. Because the fishing operation through the Loading Dock has actually been kept up continuously, the team already has technique and timing that a one-off catch never would.',
              lesson: 'A renewable resource like river fishing has natural seasonal and weather swings -- an ongoing operation builds the technique and local knowledge to weather a thin stretch; a single catch has neither.',
              apply: function () { t.bonus.food += 1; },
              note: 'A thin stretch of river fishing was weathered by an ongoing operation. Food +1 (lasting).'
            };
          }
          return {
            text: 'A run of poor weather thins out the river catch for a few days. The fishing was only ever done once, so there is no built-up technique to fall back on and nothing comes in.',
            lesson: 'A renewable resource like river fishing has natural seasonal and weather swings -- an ongoing operation builds the technique and local knowledge to weather a thin stretch; a single catch has neither.',
            apply: function () { t.locClusterFailed = true; t.health = Math.max(0, t.health - 1); },
            note: 'A thin stretch of river fishing produced nothing. Health -1.'
          };
        }
      },
      {
        id: 'hotel_banquet_kitchen_dry', title: 'The Banquet Kitchen Runs Dry',
        trigger: function (t) { return dependencyFailing(t, 'ht_kitchen'); },
        branch: function (t) {
          var chefHelped = !!(t.npcRelationship && t.npcRelationship['the Chef'] > 0);
          if (chefHelped) {
            return {
              text: 'The Banquet Kitchen runs short of its own water for food prep. The Chef, already trusted from an earlier stretch of the pantry, reworks the prep to use less water per portion without losing the meal.',
              lesson: 'Food preparation at any real scale depends on a water source of its own, not just what a kitchen happens to carry -- a cook who already knows how to stretch water-heavy prep steps covers more real need than rationing water blindly after the fact.',
              apply: function () { t.depRescued = t.depRescued || {}; t.depRescued.hotel = true; },
              note: 'The Banquet Kitchen ran short of water. A prior fix from the Chef covered it. No loss.'
            };
          }
          return {
            text: 'The Banquet Kitchen runs short of its own water for food prep, and with no one who already knows how to rework it, the night’s meal comes up short.',
            lesson: 'Food preparation at any real scale depends on a water source of its own, not just what a kitchen happens to carry -- a cook who already knows how to stretch water-heavy prep steps covers more real need than rationing water blindly after the fact.',
            apply: function (t2) { t2.health = escalatedHealthLoss(t2, 1); permanentResourceLoss(t2, 'food'); },
            note: t.locClusterFailed ? 'The Banquet Kitchen ran dry, on top of an already-thin river run. Health -2.' : 'The Banquet Kitchen ran short of water. Health -1.'
          };
        }
      },
      {
        id: 'hotel_trouble_at_riverbank', title: 'Trouble at the Riverbank',
        trigger: function (t) { return t.stores.length > 0; },
        branch: function (t) {
          var secured = (ownSupply(t).safety || 0) >= 2 || !!(t.crewId === 'builder' && t.npcRelationship && t.npcRelationship['the Builder'] > 0);
          if (secured) {
            return {
              text: 'A stranger is spotted wandering down near the riverbank access point after dark. A barricaded, actually-controlled access point, built by someone who already knows how, turns them away before they reach anything.',
              lesson: 'A hotel is an open-access site by design, built for guests to come and go freely -- which means its access points have to be deliberately controlled after the fact, not assumed secure the way a built-for-security site would be.',
              apply: function () { t.points = Math.min(14, t.points + 1); },
              note: 'A stranger at the riverbank access point was turned away. Points +1.'
            };
          }
          return {
            text: 'A stranger is spotted wandering down near the riverbank access point after dark, and with the access point never actually barricaded, they get through before anyone can stop them.',
            lesson: 'A hotel is an open-access site by design, built for guests to come and go freely -- which means its access points have to be deliberately controlled after the fact, not assumed secure the way a built-for-security site would be.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A stranger got through the unbarricaded riverbank access point. Health -1.'
          };
        }
      },
      {
        id: 'hotel_pool_turns_green', title: 'The Pool Turns Green',
        trigger: function (t) { return t.stores.indexOf('ht_pool') !== -1; },
        branch: function (t) {
          var treated = !!(t.usedIdeas && t.usedIdeas.ht1) || t.stores.indexOf('ht_spa') !== -1;
          if (treated) {
            return {
              text: 'The pool water turns cloudy and green without the usual chemical treatment running. Because the team already has a real way to treat standing water, not just filter it, nobody drinks from it before it is caught.',
              lesson: 'Standing pool water without ongoing chemical treatment becomes a breeding ground for algae and bacteria within days -- a pool’s own filtration only removes particles, it does not disinfect, so untreated standing water is a real illness risk even when it looks clear.',
              apply: function () {},
              note: 'The pool turned green untreated, but nobody drank from it. No loss.'
            };
          }
          return {
            text: 'The pool water turns cloudy and green without the usual chemical treatment running, and with no real way on hand to treat standing water, a few people drink from it before anyone notices it has gone bad.',
            lesson: 'Standing pool water without ongoing chemical treatment becomes a breeding ground for algae and bacteria within days -- a pool’s own filtration only removes particles, it does not disinfect, so untreated standing water is a real illness risk even when it looks clear.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'Untreated pool water made someone sick. Health -1.'
          };
        }
      },
      {
        id: 'hotel_second_chance_kitchen', title: 'A Second Chance in the Banquet Kitchen',
        trigger: function (t) { return (t.bonus.food || 0) < 0; },
        branch: function (t) {
          var chefHelped = !!(t.npcRelationship && t.npcRelationship['the Chef'] > 0);
          if (chefHelped) {
            return {
              text: 'The Banquet Kitchen is still running short from the earlier dry spell. The Chef, now trusted, reworks the prep again and recovers some of what was lost.',
              lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
              apply: function () { recoverResourceLoss(t, 'food', 0.5); },
              note: 'The Chef helped recover some of what the banquet kitchen shortfall cost. Food bonus partially restored.'
            };
          }
          return {
            text: 'The Banquet Kitchen is still running short from the earlier dry spell, and with no one trusted enough yet to rework it, the loss stands.',
            lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
            apply: function () {},
            note: 'The banquet kitchen shortfall loss still stands. No recovery yet.'
          };
        }
      }
    ];

    var MILITARY_CHALLENGES = [
      {
        id: 'military_motor_pool_short', title: 'The Motor Pool Runs Short on Parts',
        trigger: function (t) { return t.stores.indexOf('mb_motorpool') !== -1; },
        branch: function (t) {
          if (clusterMaintained(t, 'military')) {
            return {
              text: "The vehicle being worked next turns out to be missing the part the team needs most. Because the scavenging operation has actually been worked through the whole motor pool systematically, not just one vehicle, there is already a second vehicle with it.",
              lesson: 'A motor pool is a renewable source of parts only as long as someone actually works through more than one vehicle -- a single vehicle stripped once runs out exactly when the next part needed happens not to be in it.',
              apply: function () { t.bonus.power += 1; },
              note: 'A missing part was found in a second vehicle from an ongoing scavenging operation. Power +1 (lasting).'
            };
          }
          return {
            text: "The vehicle being worked next turns out to be missing the part the team needs most. The scavenging only ever covered one vehicle, so there is nowhere else to look.",
            lesson: 'A motor pool is a renewable source of parts only as long as someone actually works through more than one vehicle -- a single vehicle stripped once runs out exactly when the next part needed happens not to be in it.',
            apply: function () { t.locClusterFailed = true; t.health = Math.max(0, t.health - 1); },
            note: 'A single stripped vehicle ran out of usable parts. Health -1.'
          };
        }
      },
      {
        id: 'military_fuel_depot_pilfered', title: 'The Fuel Depot Is Pilfered',
        trigger: function (t) { return dependencyFailing(t, 'mb_fuel'); },
        branch: function (t) {
          var soldierHelped = !!(t.npcRelationship && t.npcRelationship['the Soldier'] > 0);
          if (soldierHelped) {
            return {
              text: 'Someone is caught siphoning fuel from the Fuel Depot overnight, with no Armory presence nearby to deter it. The Soldier, already trusted from an earlier drill, runs the same practiced routine and catches it before much is lost.',
              lesson: "A fuel reserve held without a real security presence is a predictable pilferage target on any installation, military or otherwise -- a practiced, drilled routine catches an attempt in progress that an improvised response usually does not.",
              apply: function () { t.depRescued = t.depRescued || {}; t.depRescued.military = true; },
              note: 'Fuel pilferage at the depot was caught by a drilled routine. No loss.'
            };
          }
          return {
            text: 'Someone siphons fuel from the Fuel Depot overnight. With no Armory presence nearby and no one already drilled on catching it, a real amount goes missing before anyone notices.',
            lesson: "A fuel reserve held without a real security presence is a predictable pilferage target on any installation, military or otherwise -- a practiced, drilled routine catches an attempt in progress that an improvised response usually does not.",
            apply: function (t2) { t2.health = escalatedHealthLoss(t2, 1); permanentResourceLoss(t2, 'power'); },
            note: t.locClusterFailed ? 'The Fuel Depot was pilfered, on top of an already-short motor pool. Health -2.' : 'The Fuel Depot was pilfered overnight. Health -1.'
          };
        }
      },
      {
        id: 'military_beyond_the_wire', title: 'Beyond the Wire',
        trigger: function (t) { return t.stores.length > 0; },
        branch: function (t) {
          var secured = (ownSupply(t).safety || 0) >= 2 || !!(t.crewId === 'soldier' && t.npcRelationship && t.npcRelationship['the Soldier'] > 0);
          if (secured) {
            return {
              text: 'Movement is spotted beyond the perimeter wire after dark. A real patrol presence, or someone already drilled on reading a perimeter breach, intercepts it before it reaches the base.',
              lesson: 'A military installation’s perimeter is only as secure as its actively maintained patrol coverage -- the wire itself is a deterrent, not a barrier, and a breach beyond it is a patrol failure to catch, not a fence failure to prevent.',
              apply: function () { t.points = Math.min(14, t.points + 1); },
              note: 'A breach beyond the wire was intercepted by a real patrol. Points +1.'
            };
          }
          return {
            text: 'Movement is spotted beyond the perimeter wire after dark, and with no real patrol coverage to respond, it reaches the base before anyone can stop it.',
            lesson: 'A military installation’s perimeter is only as secure as its actively maintained patrol coverage -- the wire itself is a deterrent, not a barrier, and a breach beyond it is a patrol failure to catch, not a fence failure to prevent.',
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'A breach beyond the wire went unintercepted. Health -1.'
          };
        }
      },
      {
        id: 'military_old_ordnance', title: 'Old Ordnance in Storage',
        trigger: function (t) { return t.stores.indexOf('mb_armory') !== -1 || t.stores.indexOf('mb_bunker') !== -1; },
        branch: function (t) {
          var trained = t.crewId === 'officer' || t.crewId === 'soldier';
          if (trained) {
            return {
              text: 'An unlabeled crate in storage turns out to hold old ordnance, not supplies. Trained hands on the team recognize it immediately and leave it exactly where it sits, untouched.',
              lesson: "Standard safety guidance for any abandoned military site is the same everywhere: never handle, move, or attempt to disarm unidentified ordnance. Report its location and leave it alone -- the risk of an unstable old munition is not worth any supply it might contain.",
              apply: function () {},
              note: 'Old ordnance was recognized and left untouched. No loss.'
            };
          }
          return {
            text: 'An unlabeled crate in storage turns out to hold old ordnance, not supplies, and with no one trained to recognize it in time, it is handled before anyone realizes what it actually is.',
            lesson: "Standard safety guidance for any abandoned military site is the same everywhere: never handle, move, or attempt to disarm unidentified ordnance. Report its location and leave it alone -- the risk of an unstable old munition is not worth any supply it might contain.",
            apply: function () { t.health = Math.max(0, t.health - 1); },
            note: 'Unrecognized old ordnance was mishandled. Health -1.'
          };
        }
      },
      {
        id: 'military_second_chance_fuel', title: 'A Second Chance at the Fuel Depot',
        trigger: function (t) { return (t.bonus.power || 0) < 0; },
        branch: function (t) {
          var soldierHelped = !!(t.npcRelationship && t.npcRelationship['the Soldier'] > 0);
          if (soldierHelped) {
            return {
              text: 'The Fuel Depot is still running short from the earlier pilferage. The Soldier, now trusted, runs the same drilled routine again and recovers some of what was lost.',
              lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
              apply: function () { recoverResourceLoss(t, 'power', 0.5); },
              note: 'The Soldier helped recover some of what the fuel pilferage cost. Power bonus partially restored.'
            };
          }
          return {
            text: 'The Fuel Depot is still running short from the earlier pilferage, and with no one trusted enough yet to run the drill again, the loss stands.',
            lesson: 'A loss from an earlier unsecured resource is not necessarily final -- the same preparedness that would have prevented it in the first place can still partially recover it once it is actually in place, even after the fact.',
            apply: function () {},
            note: 'The fuel pilferage loss still stands. No recovery yet.'
          };
        }
      }
    ];

    // Every location's challenge pool, School's own Stage 5 pool
    // included unchanged -- the lookup below is the only new thing
    // School's own behavior passes through, byte-for-byte the same
    // gating and odds it already had.
    var LOCATION_CHALLENGES = {
      school: SCHOOL_CHALLENGES,
      mall: MALL_CHALLENGES,
      airport: AIRPORT_CHALLENGES,
      hospital: HOSPITAL_CHALLENGES,
      hotel: HOTEL_CHALLENGES,
      military: MILITARY_CHALLENGES
    };
    // Stage C's alternate finales: the same shape as Stage 5's "Farm
    // Held" (School kept unchanged below, referenced here rather than
    // duplicated), one per remaining location, each tied to that
    // location's own Stage B renewable cluster actually having been
    // kept running, not just claimed once.
    var FINALE_CONFIG = {
      school: {
        achievementId: 'farm_held', tag: 'The Farm Held',
        maintained: farmMaintained,
        text: 'The farmland outside the school was actively tended and harvested all the way through, not just claimed once and left. ' +
          '{team} leaves with a renewable food source still intact -- the one part of this shelter built to outlast the eight days counted here.',
        achievementText: 'Harvest Keeper -- completed the Boarding School with the farm cluster actively tended and held through to the end.'
      },
      mall: {
        achievementId: 'grid_held', tag: 'The Grid Held',
        maintained: function (t) { return clusterMaintained(t, 'mall'); },
        text: "The loading-dock generator was kept fed and maintained all the way through, not started once and left to run unattended. " +
          '{team} leaves with a working backup grid still intact.',
        achievementText: 'Grid Keeper -- completed the Mall with the backup generator actively maintained and held through to the end.'
      },
      airport: {
        achievementId: 'farm_run_held', tag: 'The Farm Run Held',
        maintained: function (t) { return clusterMaintained(t, 'airport'); },
        text: 'The farmland supply run past the runway was kept driven all the way through, not claimed once and left. ' +
          '{team} leaves with a renewable food route still intact.',
        achievementText: 'Route Keeper -- completed the Airport with the farmland supply run actively kept open through to the end.'
      },
      hospital: {
        achievementId: 'lab_held', tag: 'The Lab Held',
        maintained: function (t) { return clusterMaintained(t, 'hospital'); },
        text: 'The compounding lab was kept supplied and running all the way through, not started on a single batch and left. ' +
          '{team} leaves with a renewable medicine source still intact.',
        achievementText: 'Compounding Keeper -- completed the Hospital with the compounding lab actively supplied and held through to the end.'
      },
      hotel: {
        achievementId: 'dock_held', tag: 'The Dock Held',
        maintained: function (t) { return clusterMaintained(t, 'hotel'); },
        text: 'The river fishing operation through the Loading Dock was kept up all the way through, not a single catch and left. ' +
          '{team} leaves with a renewable food source still intact.',
        achievementText: 'River Keeper -- completed the Hotel with the river fishing operation actively kept running through to the end.'
      },
      military: {
        achievementId: 'motor_pool_held', tag: 'The Motor Pool Held',
        maintained: function (t) { return clusterMaintained(t, 'military'); },
        text: 'The motor pool was worked through systematically all the way to the end, not stripped from a single vehicle and left. ' +
          '{team} leaves with a renewable source of parts still intact.',
        achievementText: 'Motor Pool Keeper -- completed the Military Base with the motor pool actively worked and held through to the end.'
      }
    };

    /* ---------- Stage D: rewards, achievements, and progression ----------
       Beyond the six FINALE_CONFIG achievements above (one per
       location), a further set covering distinct accomplishments, not
       repeatable farming of the same action: a dependency-rescue
       achievement per location (cooperation -- actually trusting and
       using a specialist, tracked via t.depRescued, set only in each
       location's own dependency challenge's good branch above), five
       cross-location achievements each requiring a genuinely different
       approach to winning (survival competence, adaptability, resource
       management, cooperation, strategic coverage), one requiring
       Moral Mode specifically (the hardest, highest bar), and one meta-
       achievement that cannot be farmed at a single location at all --
       it requires actually having earned every one of the six
       FINALE_CONFIG achievements, across however many games that took. */
    var RESCUE_ACHIEVEMENTS = {
      school: { id: 'school_engineered', tag: 'Jury-Rigged and Running', text: "Engineer Keeper -- completed the Boarding School with the Engineer's workaround already keeping the boiler's igniter and pump running through a power outage." },
      mall: { id: 'mall_reinforced', tag: 'Reinforced in Time', text: "Builder Keeper -- completed the Mall with the Builder's reinforcement already in place when looters tried the Food Court Kitchen." },
      airport: { id: 'airport_contingency', tag: 'Contingency Paid Off', text: "Pilot Keeper -- completed the Airport with the Pilot's contingency fix already in place when the Charging Station Bank lost power." },
      hospital: { id: 'hospital_triage', tag: 'Triage Saved the Stock', text: "Doctor Keeper -- completed the Hospital with the Doctor's triage already in place when the Blood Bank Fridge's cold chain broke." },
      hotel: { id: 'hotel_stretched', tag: 'Stretched But Not Broken', text: "Chef Keeper -- completed the Hotel with the Chef's fix already in place when the Banquet Kitchen ran short of water." },
      military: { id: 'military_drilled', tag: 'The Drill Paid Off', text: "Soldier Keeper -- completed the Military Base with the Soldier's drilled routine already in place when the Fuel Depot was targeted." }
    };
    var GENERIC_ACHIEVEMENTS = [
      {
        id: 'came_back_strong', tag: 'Came Back Strong',
        check: function (t) { return t.health >= 8; },
        text: 'Survival Keeper -- won a game while ending at full health or better, whatever the crises actually cost along the way.'
      },
      {
        id: 'jack_of_all_trades', tag: 'Jack of All Trades',
        check: function (t) { return Object.keys(t.usedIdeas || {}).length >= 3; },
        text: 'Adaptability Keeper -- won a game having actually used three or more different Clever Ideas, not just leaned on one trick.'
      },
      {
        id: 'lean_shelter', tag: 'Lean Shelter',
        check: function (t) { return t.stores.length > 0 && t.stores.length <= 3; },
        text: 'Resourcefulness Keeper -- won a game having claimed three or fewer stores all game, making the most of a small footprint.'
      },
      {
        id: 'allied_through_it', tag: 'Allied Through It',
        check: function (t) { return allies(t).length > 0; },
        text: 'Cooperation Keeper -- won a game with an allied team still standing at the end, not just outlasting everyone alone.'
      },
      {
        id: 'no_surprises', tag: 'No Surprises',
        check: function (t) { return t.daysCovered >= DAYS - 2; },
        text: 'Strategic Keeper -- won a game having fully covered the crisis on all but at most one day.'
      },
      {
        id: 'moral_victory', tag: 'Moral Victory',
        check: function (t) { return moral && t.trust >= 8; },
        text: "Council Keeper -- won a Moral Mode game with the council's trust at 8 or higher."
      }
    ];
    // The full catalog, normalized for display -- every achievement
    // this device could ever earn, whether or not it has yet.
    function achievementCatalog() {
      var list = [];
      Object.keys(FINALE_CONFIG).forEach(function (k) {
        var f = FINALE_CONFIG[k];
        list.push({ id: f.achievementId, tag: f.tag, text: f.achievementText });
      });
      Object.keys(RESCUE_ACHIEVEMENTS).forEach(function (k) { list.push(RESCUE_ACHIEVEMENTS[k]); });
      GENERIC_ACHIEVEMENTS.forEach(function (ga) { list.push({ id: ga.id, tag: ga.tag, text: ga.text }); });
      list.push({ id: 'six_of_six', tag: 'Every Shelter Held', text: 'Mastery Keeper -- earned the alternate finale at all six locations, across however many games it took.' });
      return list;
    }
    // Persistent records screen (Stage D): earned achievements and the
    // cumulative Field Notes lesson record, reached from the main menu
    // at any time, not only right after a qualifying game. Purely
    // informational -- nothing shown here is ever read back into any
    // gameplay number, so there is no permanent advantage to unlock,
    // only a record of what has actually been done.
    function achievementsScreen(back) {
      var earned = loadAchievements();
      var catalog = achievementCatalog();
      var earnedCount = catalog.filter(function (a) { return earned[a.id]; }).length;
      var knowledge = Object.keys(loadKnowledge());
      var html = h2('Achievements and Field Notes') +
        nt('Every achievement and lesson this device has ever actually earned, across any number of games. Nothing here grants any gameplay advantage -- it is a record, not a bonus.') +
        '<div class="mv-box"><div class="mv-tag">Achievements (' + earnedCount + ' of ' + catalog.length + ')</div>' +
        catalog.map(function (a) {
          var got = !!earned[a.id];
          return '<div class="mv-sm" style="margin-top:6px;' + (got ? '' : 'opacity:0.55;') + '"><b>' + (got ? esc(a.tag) : 'Locked') + '</b>' + (got ? ': ' + esc(a.text) : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="mv-box"><div class="mv-tag">Field Notes (' + knowledge.length + ' lesson' + (knowledge.length === 1 ? '' : 's') + ' learned)</div>' +
        (knowledge.length
          ? knowledge.map(function (k) { return '<div class="mv-sm" style="margin-top:4px;">' + esc(k) + '</div>'; }).join('')
          : '<div class="mv-sm">No lessons recorded yet -- play a game to start one.</div>') +
        '</div>' +
        btn('Back', back || setup, 'alt');
      R('Achievements', html);
    }

    // Officer's NPC initiative (Stage A) sharpens search odds for the
    // rest of that one day only (t.npcOfficerTrapReduceDay stamped to
    // S.day on accept) -- every other team keeps the original 0.3 trap
    // chance, unchanged.
    function trapChance(t) { return (t && t.npcOfficerTrapReduceDay === S.day) ? 0.15 : 0.3; }
    function ownSupply(t) {
      var o = zero();
      t.stores.forEach(function (id) {
        if (FARM_CLUSTER_IDS.indexOf(id) !== -1 || RENEWABLE_CLUSTER_IDS.indexOf(id) !== -1) return; // handled below: gated and capped
        var f = polFactor(t.pol[id] || 'trade');
        NEEDS.forEach(function (n) { o[n] += (STORE[id].sup[n] || 0) * f; });
      });
      o.food += farmClusterFood(t);
      renewableClusterSupply(t, o);
      NEEDS.forEach(function (n) { o[n] += t.bonus[n] || 0; });
      // Resource interdependency, scoped to this one store: without any
      // power, the Dining Hall's food is at real spoilage risk (no
      // refrigeration). Not an engine-wide rule -- every other location's
      // food is unaffected by power. The Engineer can jury-rig a fix for
      // that day specifically (NPC_CHARACTERS.engineer, Stage 3).
      if (t.stores.indexOf('sc_dining') !== -1 && o.power <= 0 && t.npcDiningFixedDay !== S.day) {
        o.food -= (STORE.sc_dining.sup.food || 0) * 0.5;
      }
      applySupplyDependencies(t, o);
      return o;
    }
    function pactSupply(t) {
      var o = zero();
      allies(t).forEach(function (a) {
        a.stores.forEach(function (id) {
          if (moral && (a.pol[id] || 'trade') === 'hoard') return;
          NEEDS.forEach(function (n) { o[n] += (STORE[id].sup[n] || 0) * 0.5; });
        });
      });
      return o;
    }
    function poolSupply() {
      var o = zero();
      alive().forEach(function (t) {
        t.stores.forEach(function (id) { var f = poolFactor(t.pol[id] || 'trade'); NEEDS.forEach(function (n) { o[n] += (STORE[id].sup[n] || 0) * f; }); });
      });
      return o;
    }
    function totalSupply() {
      var s = 0;
      alive().forEach(function (t) { t.stores.forEach(function (id) { NEEDS.forEach(function (n) { s += (STORE[id].sup[n] || 0); }); }); });
      return s;
    }

    /* ---------- NPC initiative (Stage 3) ----------
       One eligibility-gated, unprompted action per specialist per team
       per day, driven by the Stage 2 decision engine (npcDecide) rather
       than a bare if-check. Each trigger reads real current game state
       -- not a scripted day number -- so it only fires when it
       genuinely applies. */
    var NPC_CHARACTERS = {
      doctor: {
        name: 'the Doctor',
        trigger: function (t) { return t.health <= 4; },
        urgency: function (t) { return t.health <= 2 ? 1 : 0.6; },
        line: function (t) {
          return t.health <= 2
            ? 'We are losing ground fast. Let me use some of our medicine now, before this gets worse.'
            : "Health is slipping. I'd rather treat this early than scramble later.";
        },
        acceptCost: 1,
        onAccept: function (t) { t.health = Math.min(10, t.health + 1); },
        acceptNote: 'Treated the team right away. Health +1.',
        lesson: 'A doctor on a team is worth more as an early warning than as a last resort.'
      },
      engineer: {
        name: 'the Engineer',
        trigger: function (t) { return t.stores.indexOf('sc_dining') !== -1 && ownSupply(t).power <= 0; },
        urgency: function () { return 0.7; },
        line: function () { return "The Dining Hall's cold storage needs power or that food is going to spoil. I can jury-rig a line from whatever we have, if it is worth spending on."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcDiningFixedDay = S.day; },
        acceptNote: "Jury-rigged a line to the Dining Hall's cold storage. It will hold through today's outage.",
        lesson: 'Power loss has ripple effects beyond its own need -- refrigeration is one of the first things to go.'
      },
      farmer: {
        name: 'the Farmer',
        trigger: function (t) {
          return (t.stores.indexOf('sc_farmstand') !== -1 || t.stores.indexOf('sc_silo') !== -1) && !(t.usedIdeas && t.usedIdeas.s5);
        },
        urgency: function () { return 0.5; },
        line: function () { return "There are still crops in the ground out there. Let me bring them in -- I know this land, and it costs us nothing we don't already have."; },
        acceptCost: 0,
        onAccept: function (t) { t.usedIdeas = t.usedIdeas || {}; t.usedIdeas.s5 = true; },
        acceptNote: 'Brought in the harvest at no cost. The farmland idea is now in effect for the rest of the game.',
        lesson: 'Farmland near a shelter is a renewable food source, but only if someone keeps tending and harvesting it.'
      },
      psychologist: {
        name: 'the Psychologist',
        // Meaningful in both modes, per the owner's own correction --
        // not Moral-Mode-only flavor text wearing a Strategy-Mode
        // costume. Moral Mode: responds to eroding council trust, as
        // before. Strategy Mode (no trust stat exists there): responds
        // to the team having taken reckoning damage on two consecutive
        // days, a real proxy for compounding strain under repeated
        // loss rather than a single bad day.
        trigger: function (t) {
          return moral
            ? (typeof t.npcLastTrust === 'number' && t.trust < t.npcLastTrust)
            : (t.consecutiveDamageDays || 0) >= 2;
        },
        urgency: function () { return moral ? 0.4 : 0.5; },
        line: function () {
          return moral
            ? "Trust took a hit. I can talk to the council and remind them what we've actually done right -- it costs a little, but it's worth doing before it slides further."
            : "We've taken hits two days running. Panic compounds mistakes under repeated strain -- let's talk through what we actually know before the next one, not just react.";
        },
        acceptCost: 1,
        onAccept: function (t) { if (moral) { t.trust += 1; } else { t.npcPsychBoost = 1; } },
        acceptNote: function (t) {
          return moral ? 'Talked to the council. Council trust +1.' : "Walked the team through it. Today's reckoning damage, if any, will be softened.";
        },
        lesson: 'Strain that is never actively addressed compounds on its own -- whether that strain is eroding trust or eroding judgment under repeated loss.'
      },
      // Stage A (full-development expansion): the remaining nine
      // specialists, each gated on real current state rather than a
      // scripted day, each a genuine addition on top of (never a
      // duplicate of) that specialist's existing flat applyRole bonus.
      nurse: {
        name: 'the Nurse',
        trigger: function (t) {
          var dep = depById(t.depId);
          return !!(dep && dep.need) && !t.npcNurseDepRelief;
        },
        urgency: function () { return 0.4; },
        line: function (t) {
          var dep = depById(t.depId);
          return 'Looking after ' + (dep ? dep.name.toLowerCase() : 'this team') + " takes more than a glance once a day. I can take that on directly, so the extra care is actually consistent, not just whenever someone remembers.";
        },
        acceptCost: 1,
        onAccept: function (t) {
          t.npcNurseDepRelief = true;
          var dep = depById(t.depId);
          if (dep && dep.need) NEEDS.forEach(function (n) { if (dep.need[n]) t.extraNeed[n] = Math.max(0, (t.extraNeed[n] || 0) - 1); });
        },
        acceptNote: 'Took over the daily care. The extra need it eased is lower for the rest of the game.',
        lesson: "A dependent's higher needs are ongoing, not a one-time cost -- what actually keeps them met day after day is consistent, hands-on care, not an occasional check-in."
      },
      chef: {
        name: 'the Chef',
        trigger: function (t) { return !!(S.cur && S.cur.crisis && (S.cur.crisis.need.food || 0) > 0); },
        urgency: function () { return 0.5; },
        line: function () { return "Tonight's crisis is going to ask for more food than the pantry shows. I can stretch what we actually have further than it looks like it should go."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcCrisisBoostNeed = 'food'; t.npcCrisisBoost = 1; },
        acceptNote: "Stretched the pantry. Tonight's food need will be covered a little further than the stores alone would reach.",
        lesson: 'A cook who stretches rations before a shortfall hits covers more real need than the same effort spent after rationing has already failed.'
      },
      pilot: {
        name: 'the Pilot',
        trigger: function (t) { return !!(S.cur && S.cur.crisis && (S.cur.crisis.need.power || 0) > 0); },
        urgency: function () { return 0.5; },
        line: function () { return "Tonight's crisis is going to lean hard on power. I can rig a backup line from whatever we're already holding -- it's the same contingency planning as a pre-flight check, just pointed at a generator instead of an engine."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcCrisisBoostNeed = 'power'; t.npcCrisisBoost = 1; },
        acceptNote: "Rigged a backup line. Tonight's power need will be covered a little further than the stores alone would reach.",
        lesson: 'Backup power planned before a system is stressed holds up; backup power improvised after it has already failed usually does not.'
      },
      builder: {
        name: 'the Builder',
        trigger: function (t) { return t.stores.length > 0 && t.npcBuilderBraceDay !== S.day; },
        urgency: function () { return 0.4; },
        line: function () { return "We haven't actually reinforced anything we're holding. Give me today to brace the doors and shore up what we've claimed -- it's a lot cheaper now than rebuilding after someone gets through."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcBuilderBoost = 2; t.npcBuilderBraceDay = S.day; },
        acceptNote: "Reinforced what the team is holding. Today's defense against a raid is stronger.",
        lesson: 'Reinforcing a shelter before trouble arrives is reliably cheaper than repairing the damage a break-in leaves behind.'
      },
      officer: {
        name: 'the Officer',
        trigger: function (t) { return Object.keys(t.searched || {}).length > 0 && t.npcOfficerTrapReduceDay !== S.day; },
        urgency: function () { return 0.4; },
        line: function () { return "Searching a new claim isn't random if you know what to look for. Let me walk it first, systematically, before anyone starts pulling things off shelves."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcOfficerTrapReduceDay = S.day; },
        acceptNote: "Walked today's search systematically. Searches made today are less likely to be a booby trap.",
        lesson: 'A trained, systematic search finds more and risks less than searching at random, even for the exact same amount of effort.'
      },
      soldier: {
        name: 'the Soldier',
        trigger: function (t) { return t.stores.length > 0 && t.npcSoldierBraceDay !== S.day; },
        urgency: function () { return 0.4; },
        line: function () { return "If we get hit today, I'd rather the team fall back on a drill than lose a whole store to it. Let me walk through what we protect first if it comes to that."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcSoldierBraceDay = S.day; t.npcSoldierNoLoss = S.day; },
        acceptNote: "Walked the team through the fallback. If a raid hits today, it won't cost a claimed store.",
        lesson: 'A team with a practiced fallback plan loses less to the same raid than a team that is only ever reacting to it in the moment.'
      },
      teacher: {
        name: 'the Teacher',
        trigger: function (t) { return !!(S.cur && S.cur.crisis && (S.cur.crisis.need.warmth || 0) > 0); },
        urgency: function () { return 0.5; },
        line: function () { return "Tonight's crisis is going to need real warmth, and that only works if everyone actually uses what we're holding the same way. I can get the team organized on it before the cold sets in, not after."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcCrisisBoostNeed = 'warmth'; t.npcCrisisBoost = 1; },
        acceptNote: "Got everyone organized. Tonight's warmth need will be covered a little further than the stores alone would reach.",
        lesson: 'Shared supplies only help as much as a group is organized enough to actually use them -- a disorganized team can own enough warmth and still lose it to how unevenly it gets used.'
      },
      lawyer: {
        name: 'the Lawyer',
        trigger: function (t) {
          var need = S.cur && S.cur.crisis && S.cur.crisis.need;
          if (!need) return false;
          var own = ownSupply(t), found = null;
          Object.keys(need).forEach(function (n) { if (!found && (need[n] || 0) > (own[n] || 0)) found = n; });
          t.npcLawyerWorst = found;
          return !!found;
        },
        urgency: function () { return 0.4; },
        line: function () { return "Tonight's crisis is asking for more than we're holding on our own. I can get the council to put a firmer, specific share of the pool in writing before this turns into a dispute -- a vague understanding never holds up once everyone needs the same thing at once."; },
        acceptCost: 1,
        // A one-time, tonight-only commitment, not a permanent renegotiation
        // of everyone's standing obligations -- reuses the same temporary
        // boost Chef/Pilot/Teacher consume in resolveDay, so it cannot stack
        // into an unbounded permanent gain across many days.
        onAccept: function (t) { if (t.npcLawyerWorst) { t.npcCrisisBoostNeed = t.npcLawyerWorst; t.npcCrisisBoost = 1; } },
        acceptNote: function (t) {
          return t.npcLawyerWorst ? "Got it in writing with the council. Tonight's " + (NL[t.npcLawyerWorst] || t.npcLawyerWorst).toLowerCase() + ' need will be covered a little further than the stores alone would reach.' : 'Got it in writing with the council.';
        },
        lesson: 'A shared arrangement that is only a verbal understanding tends to fall apart exactly when the resource it covers becomes scarce -- a specific, settled share is worth negotiating before that point, not after.'
      },
      vet: {
        name: 'the Vet',
        trigger: function (t) { return (ownSupply(t).medicine || 0) <= 0 && t.health > 4 && t.health <= 7; },
        urgency: function () { return 0.4; },
        line: function () { return "We're not carrying any medicine right now, and the team's starting to show it even though no one's called it serious yet. Triage works the same whether the patient has four legs or two -- catch it early and it costs less."; },
        acceptCost: 1,
        onAccept: function (t) { t.npcVetBoost = 1; },
        acceptNote: "Caught it early, same as any other triage. Today's reckoning damage, if any, will be softened.",
        lesson: 'A problem caught at early, non-specific symptoms is a form of triage in its own right -- waiting until it is unmistakable is what makes it expensive to treat.'
      }
    };
    function npcInitiativeFor(t) {
      var def = t.crewId && NPC_CHARACTERS[t.crewId];
      if (!def) return null;
      if (t.npcLastInitiativeDay === S.day) return null; // at most one unprompted action per day
      var triggerMet = !!def.trigger(t);
      // The Psychologist's trigger compares trust against its value as
      // of the last check -- update that baseline every time this runs,
      // after reading it, so the next check compares against today's
      // value, not a stale one. A no-op for every other specialist.
      t.npcLastTrust = t.trust;
      if (!triggerMet) return null;
      var urgency = def.urgency(t);
      // Memory and relationship have a real effect on whether this
      // specialist actually speaks up, not just a log nobody reads:
      // a history of being turned down raises how urgent a situation
      // has to be before they bother bringing it up again (they stop
      // nagging); a history of being listened to lowers that bar a
      // little (earned trust makes them more forthcoming). This can
      // only ever change whether an ALREADY-eligible initiative fires
      // this time -- it never invents eligibility a real trigger
      // didn't establish, and a genuinely urgent trigger (urgency
      // near 1) still gets through even after a long run of declines.
      var rel = (t.npcRelationship && t.npcRelationship[def.name]) || 0;
      var reluctance = Math.min(0.9, Math.max(0, -rel) * 0.12);
      var confidence = Math.max(0, rel) * 0.05;
      var threshold = Math.max(0, reluctance - confidence);
      var willSpeak = urgency >= threshold;
      var action = { id: t.crewId, eligible: willSpeak, urgency: urgency };
      var chosen = npcDecide([action], null, S.day * 97 + t.id);
      return (chosen && chosen.eligible) ? def : null;
    }
    // Shared accept/decline bookkeeping an NPC initiative always does,
    // whether a human tapped "Listen to X"/"Not now" or an automated
    // team's own check (below) decided the same thing without a
    // screen. Keeps the two paths from ever quietly diverging in how
    // they record the choice.
    // Stage D: a delayed consequence via relationships, not just a
    // flavor number -- a specialist trusted enough (net relationship
    // of +3 or more, i.e. accepted more than declined by a real
    // margin) stops charging for their own initiative from here on, a
    // genuine future opportunity earned from an actual history of
    // listening to them, not a flat discount anyone gets for free.
    function npcAcceptCost(t, def) {
      var rel = (t.npcRelationship && t.npcRelationship[def.name]) || 0;
      return rel >= 3 ? 0 : (def.acceptCost || 0);
    }
    function applyNpcInitiativeChoice(t, def, accepted) {
      t.npcLastInitiativeDay = S.day;
      if (accepted) {
        t.points = Math.max(0, t.points - npcAcceptCost(t, def));
        def.onAccept(t);
      }
      t.npcMemory = t.npcMemory || [];
      t.npcMemory.push({ day: S.day, character: def.name, choice: accepted ? 'accepted' : 'declined' });
      t.npcRelationship = t.npcRelationship || {};
      t.npcRelationship[def.name] = (t.npcRelationship[def.name] || 0) + (accepted ? 1 : -1);
    }
    function npcInitiativeScreen(t, def, onDone) {
      var cost = npcAcceptCost(t, def);
      var html = h2(tname(t) + ': ' + def.name) +
        nt('"' + def.line(t) + '"') +
        '<div class="mv-box"><div class="mv-sm">' + esc(def.lesson) + '</div></div>' +
        btn('Listen to ' + def.name + (cost ? ' (costs ' + cost + ' pt)' : (def.acceptCost ? ' (free -- trusted)' : '')), function () {
          applyNpcInitiativeChoice(t, def, true);
          npcInitiativeConfirm(t, def, onDone);
        }, '', cost > t.points) +
        btn('Not now', function () {
          applyNpcInitiativeChoice(t, def, false);
          onDone();
        }, 'alt');
      R(tname(t) + ': ' + def.name, html);
    }
    // Decision feedback (plan section 8): accepting an NPC initiative
    // used to apply its effect and move straight on, with nothing shown
    // confirming it actually happened -- a number silently updated in
    // the background. One brief acknowledgment screen, reused across
    // every specialist via def.acceptNote (a string, or a function of
    // t for the few whose note depends on current state), closes that
    // gap. "Not now" needs no equivalent screen, since nothing changed
    // to confirm.
    function npcInitiativeConfirm(t, def, onDone) {
      var note = typeof def.acceptNote === 'function' ? def.acceptNote(t) : def.acceptNote;
      var html = h2(tname(t) + ': ' + def.name) +
        '<div class="mv-box good"><div class="mv-sm" style="color:var(--tx);">' + esc(note || 'Accepted.') + '</div></div>' +
        btn('Continue', onDone);
      R(tname(t) + ': ' + def.name, html);
    }
    // Automated teams get the same unprompted NPC initiatives a human
    // team does (claimPhase calls this before automatedClaimTurn) --
    // without this, a specialist assigned to an automated team could
    // never actually do anything, no matter how long the game runs.
    // Cautious default: accept whenever affordable, since every
    // defined initiative is a net-positive trade at its stated cost
    // (the same "never pass up a clearly beneficial, affordable deal"
    // profile the automated search behavior already uses) -- never a
    // weighed npcDecide call, since there is no real downside modeled
    // for any of them to weigh against.
    function automatedNpcInitiative(t) {
      var def = npcInitiativeFor(t);
      if (!def) return;
      applyNpcInitiativeChoice(t, def, npcAcceptCost(t, def) <= t.points);
    }

    /* ---------- resolution ---------- */
    function resolveDay() {
      var cur = S.cur, notes = {};
      var act0 = alive();
      act0.forEach(function (t) { notes[t.id] = []; if (t.eventNote) { notes[t.id].push(t.eventNote); t.eventNote = ''; } });
      var dec = cur.dec;

      if (moral && dec) {
        act0.forEach(function (t) {
          var ch = cur.sealed[t.id] || 'keep';
          if (ch === 'give') {
            var paid = Math.min(t.points, dec.cost); t.points -= paid;
            var tgain = dec.t + (t.npcTrustBoost ? 1 : 0);
            t.trust += tgain; t.gave++;
            notes[t.id].push('Night decision: GAVE. -' + paid + ' pts, council trust +' + tgain + '.');
          } else {
            t.points += dec.gain;
            var tloss = dec.t + (t.npcTrustBoost ? 1 : 0);
            t.trust -= tloss; t.kept++;
            notes[t.id].push('Night decision: KEPT. +' + dec.gain + ' pts, council trust -' + tloss + '.');
          }
          t.hist.push({ pair: dec.pair || '', type: dec.type, choice: ch });
        });
        var liars = {}, honest = {};
        cur.claims.forEach(function (c) {
          var truth = c.claim === (cur.sealed[c.from.id] || 'keep');
          var tb = c.bet === 'trust1' ? 1 : (c.bet === 'trust2' ? 2 : 0);
          if (truth) {
            if (tb) { c.to.points += tb; notes[c.to.id].push('Trusted ' + esc(c.from.name) + ' correctly: +' + tb + ' pts.'); }
            if (c.bet === 'doubt') { c.to.points = Math.max(0, c.to.points - 1); notes[c.to.id].push('Doubted ' + esc(c.from.name) + ' wrongly: -1 pt.'); }
            honest[c.from.id] = true;
          } else {
            c.from.points = Math.max(0, c.from.points - c.stake); c.to.points += c.stake;
            notes[c.from.id].push('False report to ' + esc(c.to.name) + ': -' + c.stake + ' pts.');
            if (tb) { c.to.points = Math.max(0, c.to.points - tb); notes[c.to.id].push('Trusted a false report from ' + esc(c.from.name) + ': -' + tb + ' pts.'); }
            if (c.bet === 'doubt') { c.to.points += 2; notes[c.to.id].push('Caught ' + esc(c.from.name) + ': +2 pts.'); }
            liars[c.from.id] = true;
          }
        });
        act0.forEach(function (t) {
          if (liars[t.id]) { t.lies++; t.trust -= 1; notes[t.id].push('A report was false. Council trust -1.'); }
          else if (honest[t.id]) { t.truths++; t.points += 1; notes[t.id].push('Honest report. +1 pt.'); }
        });
        // policy trust
        act0.forEach(function (t) {
          var o = 0, hd = 0;
          t.stores.forEach(function (id) { var p = t.pol[id] || 'trade'; if (p === 'open') o++; else if (p === 'hoard') hd++; });
          if (o || hd) { t.trust += o - hd; notes[t.id].push('Policies: ' + o + ' open, ' + hd + ' hoarded. Council trust ' + (o - hd >= 0 ? '+' : '') + (o - hd) + '.'); }
        });
      }

      // crisis
      var crisis = cur.crisis;
      var pool = poolSupply();
      var nTeams = act0.length;
      var allDamage = {};
      act0.forEach(function (t) {
        var own = ownSupply(t), pact = pactSupply(t), short = 0, lines = [], worstNeed = null, worstSf = 0;
        var needKeys = {};
        Object.keys(crisis.need).forEach(function (n) { needKeys[n] = true; });
        NEEDS.forEach(function (n) { if (t.extraNeed[n]) needKeys[n] = true; });
        Object.keys(needKeys).forEach(function (n) {
          var sup = 1 + own[n] + pact[n] + (nTeams ? pool[n] / nTeams : 0) + (t.npcCrisisBoostNeed === n ? (t.npcCrisisBoost || 0) : 0);
          var need = (crisis.need[n] || 0) + (t.extraNeed[n] || 0);
          var sf = Math.max(0, need - sup);
          short += sf;
          if (sf > worstSf) { worstSf = sf; worstNeed = n; }
          lines.push(NL[n] + ': need ' + need + ', supply ' + r1(sup) + (sf > 0 ? ' (short ' + r1(sf) + ')' : ' (covered)'));
        });
        var dmgRaw = short > 0 ? Math.min(5, Math.ceil(short)) : 0;
        var reduce = (t.npcDmgReduce || 0) + (t.npcPsychBoost || 0) + (t.npcVetBoost || 0);
        var dmg = (dmgRaw && reduce) ? Math.max(0, dmgRaw - reduce) : dmgRaw;
        if (dmg) { t.health -= dmg; t.consecutiveDamageDays = (t.consecutiveDamageDays || 0) + 1; }
        else { t.health = Math.min(10, t.health + 1); t.daysCovered++; t.consecutiveDamageDays = 0; }
        allDamage[t.id] = dmg;
        notes[t.id].push(lines.join('. '));
        if (dmgRaw && t.npcDmgReduce) notes[t.id].push('The team nurse softened the blow: damage reduced by up to ' + t.npcDmgReduce + '.');
        if (dmgRaw && t.npcPsychBoost) notes[t.id].push("The Psychologist's coping strategies softened the blow: damage reduced by up to " + t.npcPsychBoost + '.');
        if (dmgRaw && t.npcVetBoost) notes[t.id].push("The Vet's early triage softened the blow: damage reduced by up to " + t.npcVetBoost + '.');
        t.npcPsychBoost = 0;
        t.npcVetBoost = 0;
        t.npcCrisisBoost = 0;
        t.npcCrisisBoostNeed = null;
        notes[t.id].push(dmg ? 'Health -' + dmg + '.' : 'All needs covered. Health +1.');
        if (dmg && worstNeed) notes[t.id].push('Adapt: ' + ADAPT_TIPS[worstNeed]);
      });

      // strain
      var strainNote = '';
      if (moral) {
        var ts = totalSupply(), ps = 0;
        NEEDS.forEach(function (n) { ps += pool[n]; });
        if (ts > 0) {
          var ratio = ps / ts;
          if (ratio < 0.25) { S.strain++; strainNote = 'The shared stock is thin (' + Math.round(ratio * 100) + '% of supplies shared). Shelter strain rises to ' + S.strain + '.'; }
          else if (ratio >= 0.4 && S.strain > 0) { S.strain--; strainNote = 'The shared stock is healthy (' + Math.round(ratio * 100) + '% of supplies shared). Shelter strain falls to ' + S.strain + '.'; }
          else strainNote = 'Shared stock at ' + Math.round(ratio * 100) + '% of supplies. Strain holds at ' + S.strain + '.';
        } else strainNote = 'No supplies are claimed. Strain holds at ' + S.strain + '.';
      }

      // eliminations
      var out = [];
      act0.forEach(function (t) {
        if (t.health <= 0) { t.alive = false; t.out = 'Fell on day ' + S.day + ': health reached zero.'; out.push(t); }
        else if (moral && t.trust <= 0) { t.alive = false; t.out = 'Expelled on day ' + S.day + ': the council withdrew its trust.'; out.push(t); }
      });
      out.forEach(function (t) { t.stores.forEach(function (id) { delete S.owner[id]; }); t.stores = []; });

      var html = h2('Reckoning: Day ' + S.day) +
        '<div class="mv-box"><div class="mv-tag">Crisis</div><b>' + esc(crisis.name) + '.</b> Needs: ' + esc(needText(crisis.need)) + '.</div>';
      if (moral) html += '<div class="mv-box"><div class="mv-sm" style="color:var(--tx);">' + esc(strainNote) + '</div></div>';
      act0.forEach(function (t) {
        var gone = out.indexOf(t) >= 0;
        html += '<div class="mv-box' + (gone ? ' bad' : (allDamage[t.id] ? '' : ' good')) + '"><div class="mv-ct">' + tname(t) + ' - health ' + Math.max(0, t.health) + ', ' + t.points + ' pts' + (moral ? ', council trust ' + t.trust : '') + '</div>';
        notes[t.id].forEach(function (n) { html += '<div class="mv-sm">' + n + '</div>'; });
        if (gone) html += '<div style="color:var(--red,#ef4444);font-size:13px;font-weight:700;margin-top:4px;">ELIMINATED. ' + esc(t.out) + '</div>';
        html += '</div>';
      });
      var left = alive().length;
      var end = left <= 1 || S.day >= DAYS || (moral && S.strain >= 3);
      html += end ? btn('See the Outcome', outcome) : btn('Next Day', startDay);
      R('Reckoning', html);
    }

    function useful(t) {
      var s = 0;
      t.stores.forEach(function (id) { NEEDS.forEach(function (n) { s += (STORE[id].sup[n] || 0); }); });
      NEEDS.forEach(function (n) { s += (t.bonus[n] || 0); });
      return s;
    }
    function survived(t) { return t.daysCovered * 2 + t.raidsRepelled * 2; }
    function score(t) { return t.health * 3 + (moral ? t.trust * 2 : 0) + useful(t) + survived(t); }

    function outcome() {
      // The game has genuinely ended -- nothing left to resume into,
      // so the save is cleared here rather than lingering stale.
      clearSavedGame();
      var html, left = alive();
      if (moral && S.strain >= 3) {
        html = h2('The Shelter Falls') + nt('Too few supplies were shared. The shelter collapsed and every team lost, including the teams that hoarded and kept the most for themselves.');
      } else if (!left.length) {
        html = h2('No Survivors') + nt('Every team fell. Nobody outlasted the crises.');
      } else {
        var rank = left.slice().sort(function (a, b) { return score(b) - score(a); });
        var w = rank[0];
        html = h2(tname(w) + ' Survives and Wins') +
          nt(left.length === 1 ? 'The last team standing.' : 'Survivors ranked by health' + (moral ? ', council trust,' : '') + ' useful supplies, and how well they actually survived, not just what they stockpiled.');
        // Stage 5's alternate finale, generalized in Stage C to every
        // location via FINALE_CONFIG -- School's own entry reproduces
        // the exact same text and achievement id as before, byte for
        // byte, so its existing behavior (and school-finale-branch.js /
        // achievement-no-duplicate.js) is unchanged. Still reachable
        // only for the actual winner, by having genuinely kept that
        // location's own renewable cluster running through to the end
        // -- not a flag set by anything else. S.locId may be a '+'-
        // joined merged pair (begin()'s own small-game merge, the most
        // common case: a default 2-team game always merges) -- the
        // ORIGINAL School-only code tested this with a plain /school/
        // regex, which still matched a merged id; checking every '+'-
        // split part here restores that, and extends it so any
        // included location's finale can show, not only School's.
        S.locId.split('+').forEach(function (locPart) {
          var fin = FINALE_CONFIG[locPart];
          if (!fin || !fin.maintained(w)) return;
          html += '<div class="mv-box good"><div class="mv-tag">' + fin.tag + '</div><div class="mv-sm">' + fin.text.replace('{team}', tname(w)) + '</div></div>';
          // Stage 6's achievement pattern, tied to this genuine
          // accomplishment. awardAchievement() returns true only the
          // very first time this id is ever awarded on this device --
          // every later qualifying game still shows the finale box
          // above, but never this notice again.
          if (awardAchievement(fin.achievementId)) {
            html += '<div class="mv-box good"><div class="mv-tag">Achievement Unlocked</div><div class="mv-sm">' + fin.achievementText + '</div></div>';
          }
        });
        // Stage D's own achievements: a dependency-rescue achievement
        // per location (set only in that location's own dependency
        // challenge's good branch, via t.depRescued), the cross-
        // location set, and the meta-achievement that needs all six
        // FINALE_CONFIG ones already earned (across any number of
        // games, not just this one).
        Object.keys(RESCUE_ACHIEVEMENTS).forEach(function (locPart) {
          var ra = RESCUE_ACHIEVEMENTS[locPart];
          if (!(w.depRescued && w.depRescued[locPart])) return;
          if (awardAchievement(ra.id)) {
            html += '<div class="mv-box good"><div class="mv-tag">Achievement Unlocked: ' + ra.tag + '</div><div class="mv-sm">' + ra.text + '</div></div>';
          }
        });
        GENERIC_ACHIEVEMENTS.forEach(function (ga) {
          if (!ga.check(w)) return;
          if (awardAchievement(ga.id)) {
            html += '<div class="mv-box good"><div class="mv-tag">Achievement Unlocked: ' + ga.tag + '</div><div class="mv-sm">' + ga.text + '</div></div>';
          }
        });
        if (Object.keys(FINALE_CONFIG).every(function (k) { return !!loadAchievements()[FINALE_CONFIG[k].achievementId]; })) {
          if (awardAchievement('six_of_six')) {
            html += '<div class="mv-box good"><div class="mv-tag">Achievement Unlocked: Every Shelter Held</div><div class="mv-sm">Mastery Keeper -- earned the alternate finale at all six locations, across however many games it took.</div></div>';
          }
        }
        rank.forEach(function (t, i) {
          html += '<div class="mv-box' + (i === 0 ? ' good' : '') + '"><div class="mv-ct">' + (i + 1) + '. ' + tname(t) + ' - score ' + score(t) + '</div><div class="mv-sm">Health ' + t.health + (moral ? ', council trust ' + t.trust : '') + ', stores ' + t.stores.length + '. Adapted and converted: ' + useful(t) + ' supply points. Actually survived: ' + t.daysCovered + ' day(s) fully covered, ' + t.raidsRepelled + ' raid(s) repelled.</div></div>';
        });
      }
      html += btn('See the Full Record', recap);
      R('Outcome', html);
    }

    function recap() {
      var allLessons = {};
      S.teams.forEach(function (t) {
        Object.keys(t.searched).forEach(function (id) {
          hiddenFor(id).forEach(function (hh) { if (hh.lesson) allLessons[hh.lesson] = true; });
        });
        Object.keys(t.usedIdeas).forEach(function (id) {
          var idea = ideaById(id); if (idea && idea.lesson) allLessons[idea.lesson] = true;
        });
        Object.keys(t.trapLessons).forEach(function (l) { allLessons[l] = true; });
        Object.keys(t.eventLessons).forEach(function (l) { allLessons[l] = true; });
        // NPC-initiative lessons (Doctor/Engineer/Farmer/Psychologist)
        // were collected into npcMemory but never actually surfaced
        // anywhere afterward -- a real gap for every game, human or
        // automated, closed here the same way every other lesson
        // source already feeds this same summary.
        (t.npcMemory || []).forEach(function (m) {
          if (m.choice !== 'accepted') return;
          Object.keys(NPC_CHARACTERS).forEach(function (k) {
            if (NPC_CHARACTERS[k].name === m.character && NPC_CHARACTERS[k].lesson) allLessons[NPC_CHARACTERS[k].lesson] = true;
          });
        });
      });
      var lessonKeys = Object.keys(allLessons);
      // Stage D: every lesson this game actually surfaced joins the
      // permanent Field Notes record, win or lose -- the same source
      // this screen already shows, just also kept past this one game.
      recordKnowledge(lessonKeys);
      var html = h2(moral ? 'What Your Choices Showed Under Pressure' : 'The Full Record') +
        nt(moral ? 'This is a record of how each team chose in this game. It shows behavior under these conditions. It is not a verdict on anyone.' : 'How each team fared.');
      if (lessonKeys.length) {
        html += '<div class="mv-box"><div class="mv-tag">What You Learned This Game</div>' +
          lessonKeys.map(function (l) { return '<div class="mv-sm">' + esc(l) + '</div>'; }).join('') + '</div>';
      }
      S.teams.forEach(function (t) {
        var role = roleById(t.crewId), dep = depById(t.depId);
        var extra = '';
        if (moral) {
          var pairs = {};
          t.hist.forEach(function (h) { if (h.pair) { pairs[h.pair] = pairs[h.pair] || {}; pairs[h.pair][h.type] = h.choice; } });
          var gaps = [], same = 0;
          Object.keys(pairs).forEach(function (k) {
            var x = pairs[k];
            if (x.pub && x.sec) {
              if (x.pub === x.sec) same++;
              else gaps.push('Public round: ' + (x.pub === 'give' ? 'gave' : 'kept') + '. Sealed, higher cost: ' + (x.sec === 'give' ? 'gave' : 'kept') + '.');
            }
          });
          extra = 'Gave ' + t.gave + ', kept ' + t.kept + '. Honest reports ' + t.truths + ', false reports ' + t.lies + '. Council trust ' + t.trust + '.<br>' +
            (same ? 'Held the same choice from the public round to the higher-cost sealed round: ' + same + ' time(s).<br>' : '') +
            (gaps.length ? gaps.map(esc).join('<br>') + '<br>' : '');
        }
        html += '<div class="mv-box"><div class="mv-ct">' + tname(t) + ' (' + t.size + (t.size === 1 ? ' player' : ' players') + ')' + (t.alive ? '' : ' - out') + '</div><div class="mv-sm">' +
          (role ? 'Crew: ' + esc(role.name) + '. ' : '') + (dep ? 'Sheltered: ' + esc(dep.name) + '. ' : '') +
          'Health ' + Math.max(0, t.health) + '. ' + extra + (t.out ? esc(t.out) : '') + '</div></div>';
      });
      html += btn('Play Again', setup) + (opts.onClose ? btn('Close', function () { opts.onClose(); }, 'alt') : '');
      R('Record', html);
    }

    return { open: openOrResume };
  }

  global.MallEngine = {
    create: create,
    h: function (i, v) {
      var e = H[i];
      if (!e || e.g !== GEN) return;
      e.f(v);
    },
    npcDecide: npcDecide
  };
})(window);

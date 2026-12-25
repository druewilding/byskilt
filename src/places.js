// What makes each town itself: the landscape round it, how its houses look, and something it is known for. The last two
// texts finish the sentence "Look out for: ", with a comma between them.
//
// setting  coast   open sea, a lighthouse and wind turbines
//          fjord   water with green hills on the other side
//          lake    a lake with woods round it
//          river   a river through the middle, fields beyond
//          inland  fields and woods all round
// canal    a canal with boats through the middle of town
// bridge   the landmark stands in the water, with a bridge to the shore
// at       where the landmark goes: "right" or "middle" (behind the warehouse or the hall on the sign), "shore" or
//          "water" for things by the sea, "square" for statues in the middle of town, or "wide" for things too big to
//          hide. The landmarks themselves are built in landmarks.js

// ── Towns ───────────────────────────────────────────────────────────────────

const YELLOW = [0xe9b83c, 0xe3a83a, 0xf0c95a];
const RED_ROOFS = [0xb5472f, 0xc2573a];
const VILLAGE = { floors: 2 };
const SEASIDE = { floors: 2, walls: YELLOW, roofs: RED_ROOFS };
const OLD = { floors: 2, timber: 0.75 };

const town = (setting, landmark, at, title, text, more = {}) => ({ setting, landmark, at, title, text, ...more });

export const TOWNS = {
  Aarhus: town("coast", "aros", "right", "ARoS", "the art museum with a rainbow you can walk round on its roof", {
    canal: true,
  }),
  København: town(
    "coast",
    "mermaid",
    "water",
    "the Little Mermaid",
    "who everybody says is smaller than they expected",
    { canal: true, style: { floors: 4 } }
  ),
  Odense: town("river", "andersen", "middle", "H.C. Andersen's house", "where the storyteller was born in 1805"),
  Aalborg: town(
    "fjord",
    "latticeTower",
    "right",
    "Aalborgtårnet",
    "the tower on three legs, with a view over the Limfjord"
  ),
  Esbjerg: town("coast", "menBySea", "shore", "Mennesket ved Havet", "four white giants looking out to sea", {
    behind: true,
  }),
  Ribe: town(
    "river",
    "ribe",
    "right",
    "Ribe Cathedral",
    "with a big square tower you can climb, in Denmark's oldest town",
    { style: OLD }
  ),
  Skagen: town("coast", "skagen", "right", "Det Grå Fyr", "the grey lighthouse, near the point where two seas meet", {
    style: SEASIDE,
    sand: true,
    spit: true,
  }),
  Ebeltoft: town("coast", "frigate", "water", "Fregatten Jylland", "one of the world's longest wooden ships", {
    style: OLD,
  }),
  Ærøskøbing: town("coast", "huts", "shore", "the beach huts", "a row of tiny painted houses by the water", {
    style: { ...OLD, timber: 0.4 },
    sand: true,
  }),
  Svendborg: town("fjord", "svendborgBridge", "wide", "Svendborgsundbroen", "the bridge over to the island of Tåsinge"),
  Helsingør: town("coast", "kronborg", "shore", "Kronborg", "the castle where Shakespeare set Hamlet"),
  Dragør: town("coast", "oresundBridge", "wide", "Øresundsbroen", "the bridge to Sweden, out on the horizon", {
    style: SEASIDE,
  }),
  Tønder: town(
    "river",
    "waterTower",
    "right",
    "the water tower",
    "full of chairs by Hans J. Wegner, who was born in town",
    { style: VILLAGE }
  ),
  Thisted: town("fjord", "surfers", "shore", "surfers", "on their way to Cold Hawaii, just up the road", {
    sand: true,
  }),
  Rønne: town(
    "coast",
    "roundChurch",
    "right",
    "a round church",
    "one of four on Bornholm, with the nearest in Nylars",
    { style: OLD }
  ),
  Gudhjem: town(
    "coast",
    "smokehouse",
    "shore",
    "the smokehouse",
    "home of smoked herring with an egg yolk on top: sun over Gudhjem",
    { style: SEASIDE, hills: true }
  ),
  Hjørring: town(
    "inland",
    "threeChurches",
    "middle",
    "three medieval churches",
    "all just a stone's throw from each other"
  ),
  Silkeborg: town(
    "lake",
    "paddleSteamer",
    "water",
    "Hjejlen",
    "the paddle steamer that has sailed these lakes since 1861",
    { hills: true }
  ),
  Middelfart: town(
    "fjord",
    "littleBelt",
    "wide",
    "Lillebæltsbroen",
    "the old bridge from Funen to Jutland, with porpoises underneath"
  ),
  Hundested: town("coast", "seals", "water", "the seals", "who probably gave the town its name, rather than any dogs"),
  Tarm: town("river", "salmon", "river", "wild salmon", "from Skjern Å, Denmark's biggest river, just north of town", {
    style: VILLAGE,
  }),
  Lem: town(
    "inland",
    "turbines",
    "wide",
    "wind turbines",
    "because Vestas began here in 1898, as the local blacksmith's",
    { style: VILLAGE }
  ),
  Ry: town("lake", "himmelbjerget", "wide", "Himmelbjerget", "the Sky Mountain, all 147 metres of it", {
    style: VILLAGE,
  }),
  Faaborg: town(
    "coast",
    "bellTower",
    "right",
    "Klokketårnet",
    "the yellow bell tower that stayed when its church was pulled down",
    { style: OLD }
  ),
  Marstal: town("coast", "schooner", "water", "the schooners", "sent all over the world by this small island town", {
    style: VILLAGE,
  }),
  Møgeltønder: town(
    "inland",
    "schackenborg",
    "middle",
    "Schackenborg",
    "the white manor house at the end of a street of old lime trees",
    { style: { floors: 1, walls: [0xa9452f, 0xb8553a], roofs: [0x9a8253] } }
  ),
  Kerteminde: town("coast", "amanda", "square", "Amanda", "the girl from the old song, in solid granite", {
    style: OLD,
  }),
  Løgstør: town(
    "fjord",
    "canalHouse",
    "middle",
    "Frederik VII's canal",
    "dug by hand to get ships past the sandbanks, and opened in 1861",
    { canal: true, style: VILLAGE }
  ),
  Roskilde: town("fjord", "roskilde", "right", "Roskilde Cathedral", "where Denmark's kings and queens are buried", {
    vikings: true,
  }),
  Kolding: town(
    "lake",
    "koldinghus",
    "right",
    "Koldinghus",
    "the royal castle that burned in 1808 and was put back together"
  ),
  Vejle: town("fjord", "wave", "shore", "Bølgen", "flats shaped like waves, with real hills behind them", {
    hills: true,
  }),
  Horsens: town("fjord", "prison", "middle", "Fængslet", "the old state prison, where people now go for concerts"),
  Viborg: town("lake", "viborg", "right", "Viborg Cathedral", "with its two towers, high above the lakes"),
  Nyborg: town("coast", "nyborg", "middle", "Nyborg Castle", "and the bridge over the Great Belt, out on the horizon", {
    wide: "greatBelt",
  }),
  Assens: town("coast", "willemoes", "square", "Peter Willemoes", "the naval hero, born here in 1783"),
  Mariager: town("fjord", "steamTrain", "shore", "the vintage railway", "which chugs from the fjord to Handest", {
    style: OLD,
  }),
  Stege: town("coast", "millGate", "right", "Mølleporten", "one of the last medieval town gates in Denmark", {
    style: OLD,
  }),
  Billund: town(
    "inland",
    "bricks",
    "right",
    "giant bricks",
    "because a carpenter's workshop here gave the world LEGO",
    { style: VILLAGE }
  ),
  Jelling: town(
    "inland",
    "jelling",
    "middle",
    "the Jelling stones",
    "between two great mounds, the big one put up by Harald Bluetooth",
    { style: VILLAGE }
  ),
  Frederikshavn: town("coast", "palms", "shore", "Palmestranden", "a beach with real palm trees, in North Jutland", {
    sand: true,
  }),
  Randers: town("river", "rainforest", "middle", "Randers Regnskov", "a rainforest under domes by the river"),
  Herning: town("inland", "elia", "right", "Elia", "the black steel sculpture that now and then breathes fire"),
  Løkken: town(
    "coast",
    "whiteHuts",
    "shore",
    "the white beach huts",
    "lining the beach in their hundreds every summer",
    { style: SEASIDE, sand: true, open: true }
  ),
  Sønderborg: town("fjord", "sonderborg", "shore", "Sønderborg Castle", "four red wings, right by the water"),
  Fredericia: town(
    "fjord",
    "soldier",
    "square",
    "Landsoldaten",
    "the brave foot soldier, in a town ringed by ramparts"
  ),
  Skanderborg: town("lake", "stage", "right", "Smukfest", "the festival among the beech trees"),
  Ballerup: town("inland", "arena", "middle", "Ballerup Super Arena", "where they race bikes round a wooden track"),
  Skovlunde: town("inland", "brickChurch", "right", "Skovlunde Church", "all red brick and straight lines, from 1972", {
    style: VILLAGE,
  }),
  Albertslund: town("inland", "giant", "right", "Thomas on the Mountain", "one of Thomas Dambo's wooden giants"),
  Rødovre: town(
    "inland",
    "sleepingGiant",
    "right",
    "Sleeping Louis",
    "one of Thomas Dambo's wooden giants, having a nap"
  ),
  Hvidovre: town(
    "inland",
    "wavingGiant",
    "right",
    "Hill Top Trine",
    "one of Thomas Dambo's wooden giants, looking out over Avedøresletten"
  ),
  Taastrup: town(
    "inland",
    "wavingGiant",
    "right",
    "Teddy Friendly",
    "one of Thomas Dambo's wooden giants, hiding in Hakkemosen"
  ),
  Vallensbæk: town(
    "lake",
    "giant",
    "right",
    "Little Tilde",
    "one of Thomas Dambo's wooden giants, and she isn't very little"
  ),
  Ishøj: town("coast", "giant", "right", "Oscar Under the Bridge", "one of Thomas Dambo's wooden giants"),
  Brøndby: town("inland", "stadium", "middle", "Brøndby Stadium", "home of the football team in blue and yellow"),
  Kastrup: town("coast", "bluePlanet", "shore", "Den Blå Planet", "the aquarium shaped like a whirlpool"),
  Frederiksberg: town(
    "inland",
    "elephants",
    "right",
    "the elephants",
    "who you can see from the park, without going into the zoo",
    { style: { floors: 4 } }
  ),
  "Kongens Lyngby": town(
    "inland",
    "farmMuseum",
    "right",
    "Frilandsmuseet",
    "full of old farms and mills from all over the country"
  ),
  Klampenborg: town(
    "coast",
    "rollercoaster",
    "middle",
    "Bakken",
    "the world's oldest amusement park, with a wooden roller coaster from 1932"
  ),
  Humlebæk: town("coast", "mobile", "shore", "Louisiana", "the art museum with its sculptures out by the Sound"),
  Hillerød: town("lake", "frederiksborg", "water", "Frederiksborg Castle", "in the middle of its own lake", {
    bridge: true,
  }),
  Fredensborg: town(
    "lake",
    "fredensborg",
    "middle",
    "Fredensborg Palace",
    "where the royal family like to spend spring and autumn"
  ),
  Frederiksværk: town("fjord", "cannons", "middle", "the cannons", "which the town was built to make"),
  Frederikssund: town("fjord", "longship", "water", "Vikings", "who put on a play here every summer"),
  Lejre: town(
    "inland",
    "longhouse",
    "middle",
    "Viking halls",
    "in the place where legend says the first Danish kings lived",
    { style: VILLAGE }
  ),
  Køge: town(
    "coast",
    "oldHouse",
    "right",
    "the old house",
    "from 1527, the oldest half-timbered house in Denmark that we have a date for",
    { style: OLD }
  ),
  Ringsted: town("inland", "ringsted", "right", "St Bendt's Church", "where medieval kings and queens are buried"),
  Sorø: town("lake", "soro", "right", "Sorø Abbey Church", "where Bishop Absalon is buried", { style: OLD }),
  Slagelse: town(
    "inland",
    "ringFort",
    "middle",
    "Trelleborg",
    "the perfectly round Viking fortress, just west of town"
  ),
  Korsør: town("coast", "greatBelt", "wide", "Storebæltsbroen", "the bridge to Funen"),
  Kalundborg: town("fjord", "fiveTowers", "right", "Vor Frue Kirke", "the church with five towers"),
  Næstved: town(
    "river",
    "tinyHorseman",
    "square",
    "Peder Bodilsen",
    "Denmark's smallest statue on horseback, only 42 cm tall"
  ),
  Rønnede: town(
    "inland",
    "forestTower",
    "right",
    "Skovtårnet",
    "the spiral tower you can walk up, high above the trees",
    { style: VILLAGE, hills: true }
  ),
  Højerup: town("coast", "cliffChurch", "right", "the old church", "which lost its chancel over the cliff in 1928", {
    style: { floors: 1 },
  }),
  Vordingborg: town("coast", "gooseTower", "right", "Gåsetårnet", "the medieval tower with a golden goose on top"),
  "Nykøbing Falster": town("fjord", "trebuchet", "right", "the trebuchet", "a giant medieval catapult, and it works"),
  Maribo: town("lake", "maribo", "right", "Maribo Cathedral", "right on the edge of the lake"),
  Bandholm: town("coast", "giraffes", "right", "giraffes", "at Knuthenborg, the safari park next door", {
    style: VILLAGE,
  }),
  Bogense: town(
    "coast",
    "littleBoy",
    "square",
    "Manneken Pis",
    "the same little boy as in Brussels, doing the same thing",
    { style: OLD }
  ),
  Kværndrup: town("lake", "egeskov", "water", "Egeskov", "the castle that stands in a lake", { style: VILLAGE }),
  Rudkøbing: town("coast", "orsted", "square", "H.C. Ørsted", "who was born here, and discovered electromagnetism", {
    style: OLD,
  }),
  Tranekær: town("inland", "tranekaer", "middle", "Tranekær Castle", "bright red, on top of its hill", {
    style: VILLAGE,
  }),
  Allinge: town("coast", "hammershus", "right", "Hammershus", "the huge castle ruin up on the cliffs", { style: OLD }),
  Svaneke: town(
    "coast",
    "utzonTower",
    "right",
    "the water tower",
    "by Jørn Utzon, before he drew the Sydney Opera House",
    { style: OLD }
  ),
  Grenaa: town("coast", "sharks", "water", "sharks", "but only at Kattegatcentret, the aquarium by the harbour"),
  Rønde: town(
    "fjord",
    "kalo",
    "shore",
    "Kalø Castle",
    "a ruin almost on its own island, at the end of a long medieval road",
    { style: VILLAGE }
  ),
  Hobro: town("fjord", "ringFort", "middle", "Fyrkat", "the round Viking fortress just outside town"),
  Struer: town("fjord", "hifi", "middle", "hi-fi", "because Bang & Olufsen started here in 1925"),
  Holstebro: town(
    "river",
    "womanOnCart",
    "square",
    "Maren",
    "the Giacometti sculpture that goes underground every night in her own lift"
  ),
  Lemvig: town("fjord", "planets", "middle", "the planets", "a solar system you can walk through, along the Limfjord", {
    hills: true,
  }),
  Thyborøn: town(
    "coast",
    "shellHouse",
    "middle",
    "Sneglehuset",
    "the house a fisherman covered in shells for his wife",
    { style: VILLAGE, sand: true }
  ),
  Søndervig: town("coast", "sandSculpture", "middle", "sand sculptures", "as big as houses, and new every year", {
    style: VILLAGE,
    sand: true,
  }),
  Klitmøller: town("coast", "surfers", "shore", "Cold Hawaii", "where the surfers go, whatever the weather", {
    style: VILLAGE,
    sand: true,
  }),
  Hanstholm: town("coast", "hanstholm", "right", "the lighthouse", "with old bunkers all around it"),
  Lønstrup: town(
    "coast",
    "duneLight",
    "right",
    "Rubjerg Knude",
    "the lighthouse they moved 70 metres to save it from the sea",
    { style: SEASIDE, sand: true }
  ),
  Hirtshals: town(
    "coast",
    "sunfish",
    "right",
    "giant sunfish",
    "which Nordsøen Oceanarium has whenever the sea sends one"
  ),
  Hjallerup: town("inland", "horses", "middle", "horses", "at one of the biggest horse markets in northern Europe", {
    style: VILLAGE,
  }),
  Sæby: town(
    "coast",
    "ladyFromSea",
    "shore",
    "Fruen fra Havet",
    "the Lady from the Sea, who watches over the harbour",
    { style: OLD }
  ),
  Brande: town(
    "inland",
    "murals",
    "middle",
    "the painted houses",
    "with giant pictures on their gable ends since 1968"
  ),
  Givskud: town("inland", "lions", "right", "lions", "at the zoo you can drive through", { style: VILLAGE }),
  Vejen: town("river", "trollFountain", "square", "the troll", "sitting in his fountain, sniffing the air"),
  Blåvand: town("coast", "blavand", "right", "Blåvandshuk Fyr", "the lighthouse at Denmark's westernmost point", {
    style: VILLAGE,
    sand: true,
  }),
  Nordby: town(
    "coast",
    "kites",
    "middle",
    "kites",
    "thousands of them, when kite flyers from all over the world come to Fanø in June",
    { style: { ...OLD, roofs: [0x9a8253, 0xb5472f] }, sand: true }
  ),
  Haderslev: town(
    "lake",
    "haderslev",
    "right",
    "Haderslev Cathedral",
    "with some of the tallest church windows in Scandinavia",
    { style: OLD }
  ),
  Christiansfeld: town(
    "inland",
    "moravian",
    "middle",
    "the Moravian Church",
    "in the middle of a town famous for its honey cakes",
    { style: { floors: 2, walls: [0xe6cf8e, 0xdcc07a], roofs: RED_ROOFS } }
  ),
  Gråsten: town("fjord", "graasten", "shore", "Gråsten Palace", "where the royal family spend their summers"),
  Dybbøl: town(
    "fjord",
    "whiteMill",
    "right",
    "Dybbøl Mølle",
    "the white mill that was shot down twice and built up again",
    { style: VILLAGE, hills: true }
  ),
  Nordborg: town(
    "lake",
    "blueCube",
    "right",
    "Universe",
    "the science park with a big blue cube that came from a world fair"
  ),
};

const UNKNOWN = {
  coast: ["windmill", "plainWaterTower"],
  fjord: ["windmill", "manor"],
  lake: ["manor", "plainWaterTower"],
  river: ["windmill", "manor"],
  inland: ["plainWaterTower", "windmill", "manor"],
};
const NAMED = {
  windmill: ["the old mill", "which still turns when the wind is right"],
  plainWaterTower: ["the water tower", "which you can see from miles away"],
  manor: ["the manor house", "which they say has a ghost"],
};

// Other names for the same place, or somewhere right beside it
const ALSO = {
  copenhagen: "københavn",
  elsinore: "helsingør",
  lyngby: "kongens lyngby",
  bakken: "klampenborg",
  "høje tåstrup": "tåstrup",
  "nykøbing f": "nykøbing falster",
  stevns: "højerup",
  "store heddinge": "højerup",
  fanø: "nordby",
  kalø: "rønde",
};

// Towns we don't know get a landscape from their name if it gives a clue, and otherwise by chance
export function placeFor(name, random) {
  const plain = (text) => text.toLocaleLowerCase("da").replaceAll("aa", "å").replace(/\s+/g, " ").trim();
  const wanted = ALSO[plain(name)] ?? plain(name);
  const known = Object.keys(TOWNS).find((key) => plain(key) === wanted);
  if (known) return TOWNS[known];
  const clues = [
    [/(havn|strand|sund|hav|ø)$/, "coast"],
    [/(fjord|vig|nor)$/, "fjord"],
    [/sø$/, "lake"],
    [/(å|bro|vad)$/, "river"],
    [/(skov|lunde?|rød|holt|hede)$/, "inland"],
  ];
  // "sø" also ends in "ø", so it has to be tried first
  const clue = [clues[2], ...clues].find(([ending]) => ending.test(wanted));
  const setting = clue?.[1] ?? random.pick(Object.keys(UNKNOWN));
  const landmark = random.pick(UNKNOWN[setting]);
  const style = random.pick([undefined, VILLAGE, OLD, { floors: 4 }]);
  const canal = setting === "coast" && random.chance(0.4);
  return town(setting, landmark, "right", ...NAMED[landmark], { style, canal, hills: random.chance(0.25) });
}

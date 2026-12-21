import type { Difficulty, WordPair } from "./types";

export const CATEGORIES = [
  "Food",
  "Movies",
  "Technology",
  "Daily Life",
  "Travel",
  "Sports",
  "Indian Culture",
  "Bollywood",
  "Mumbai",
  "Cricket",
] as const;

export type Category = (typeof CATEGORIES)[number];

type Row = [civilian: string, imposter: string, category: Category, hint: string, difficulty: Difficulty];

/*
 * Curated offline bank. Each pair is two related but distinct concepts.
 * Difficulty increases as words become MORE dissimilar:
 * Difficulty 1: Very similar (easy for imposters to blend in)
 * Difficulty 2: Somewhat related (moderate challenge)
 * Difficulty 3: Different but conceptual overlap (harder for imposters)
 * Difficulty 4: Clearly distinct (expert - imposters must be very clever)
 */
const ROWS: Row[] = [
  // Food - Level 1 (Most Similar)
  ["Espresso", "Cappuccino", "Food", "A strong coffee drink", 1],
  ["Butter chicken", "Chicken tikka", "Food", "A chicken dish from the north", 1],
  ["Paneer", "Tofu", "Food", "A soft white block of protein", 1],
  
  // Food - Level 2
  ["Samosa", "Kachori", "Food", "A fried snack with a spiced filling", 2],
  ["Mango", "Papaya", "Food", "A tropical fruit", 2],
  
  // Food - Level 3
  ["Coffee", "Tea", "Food", "A popular hot beverage", 3],
  
  // Food - Level 4 (Most Different)
  ["Pizza", "Burger", "Food", "Something you order when hungry", 4],

  // Movies - Level 1 (Most Similar)
  ["Director", "Producer", "Movies", "A key person behind a film", 1],
  ["Subtitles", "Dubbing", "Movies", "Ways of making a film understandable", 1],
  ["Sequel", "Remake", "Movies", "A follow-up to an existing film", 1],
  ["Comedy", "Satire", "Movies", "A genre meant to make you laugh", 1],
  
  // Movies - Level 2
  ["Oscar", "Filmfare", "Movies", "A prestigious film award", 2],
  
  // Movies - Level 3
  ["Horror", "Thriller", "Movies", "A genre built to make you uneasy", 3],

  // Technology - Level 1 (Most Similar)
  ["Compiler", "Interpreter", "Technology", "A tool that turns code into something runnable", 1],
  ["Server", "Mainframe", "Technology", "A large machine that serves requests", 1],
  ["Cache", "Cookie", "Technology", "Something a browser stores locally", 1],
  ["Router", "Modem", "Technology", "Hardware that connects you online", 1],
  
  // Technology - Level 2
  ["Firewall", "Antivirus", "Technology", "A tool that guards your computer", 2],
  ["Bluetooth", "Wi-Fi", "Technology", "A wireless connection method", 2],
  
  // Technology - Level 3
  ["Laptop", "Tablet", "Technology", "A personal computing device", 3],

  // Daily Life - Level 1 (Most Similar)
  ["Waiting room", "Lobby", "Daily Life", "A place where people sit and wait", 1],
  ["Chores", "Errands", "Daily Life", "Tasks around the house or town", 1],
  ["Nap", "Snooze", "Daily Life", "A short rest during the day", 1],
  ["Breakfast", "Brunch", "Daily Life", "The first meal of a day", 1],
  
  // Daily Life - Level 2
  ["Umbrella", "Raincoat", "Daily Life", "Something you use in the rain", 2],
  ["Commute", "Traffic jam", "Daily Life", "Something you deal with on the road", 2],
  ["Wallet", "Purse", "Daily Life", "A small thing that holds money", 2],
  
  // Daily Life - Level 3
  ["Alarm", "Doorbell", "Daily Life", "Something that makes a sound at home", 3],

  // Travel - Level 1 (Most Similar)
  ["Layover", "Stopover", "Travel", "A pause in the middle of a journey", 1],
  ["Tourist", "Traveller", "Travel", "Someone visiting a new place", 1],
  ["Ticket", "Boarding pass", "Travel", "Proof you may enter a vehicle", 1],
  
  // Travel - Level 2
  ["Passport", "Visa", "Travel", "A document needed to cross borders", 2],
  ["Hostel", "Hotel", "Travel", "A place to sleep while away", 2],
  ["Map", "Compass", "Travel", "A tool for finding your way", 2],
  
  // Travel - Level 3
  ["Backpack", "Suitcase", "Travel", "A bag you carry on a trip", 3],
  
  // Travel - Level 4
  ["Airport", "Railway station", "Travel", "A place where journeys start", 4],

  // Sports - Level 1 (Most Similar)
  ["Hat-trick", "Brace", "Sports", "Scoring a number of goals in a match", 1],
  ["Referee", "Linesman", "Sports", "An official who keeps the game fair", 1],
  ["Offside", "Foul", "Sports", "Something that stops play", 1],
  ["Goalkeeper", "Defender", "Sports", "A position on the team", 1],
  
  // Sports - Level 2
  ["Tennis", "Badminton", "Sports", "A racket sport played over a net", 2],
  ["Marathon", "Sprint", "Sports", "A running event", 2],
  
  // Sports - Level 3
  ["Football", "Basketball", "Sports", "A ball sport played with feet or hands", 3],

  // Indian Culture - Level 1 (Most Similar)
  ["Raksha Bandhan", "Bhai Dooj", "Indian Culture", "A festival honouring siblings", 1],
  ["Sitar", "Veena", "Indian Culture", "A string instrument of classical music", 1],
  ["Pongal", "Onam", "Indian Culture", "A harvest festival in the south", 1],
  ["Rangoli", "Mehendi", "Indian Culture", "Decorative art made for celebrations", 1],
  
  // Indian Culture - Level 2
  ["Kurta", "Sherwani", "Indian Culture", "Traditional clothing for men", 2],
  ["Chai", "Lassi", "Indian Culture", "A drink served across India", 2],
  ["Dhol", "Tabla", "Indian Culture", "A traditional percussion instrument", 2],
  
  // Indian Culture - Level 3
  ["Diwali", "Holi", "Indian Culture", "A festival of lights and colours", 3],

  // Bollywood - Level 1 (Most Similar)
  ["Dialogue", "Monologue", "Bollywood", "Spoken lines in a film", 1],
  ["Item song", "Qawwali", "Bollywood", "A musical number in a film", 1],
  ["Playback singer", "Music director", "Bollywood", "A key person in a film song", 1],
  ["Trailer", "Teaser", "Bollywood", "A promotional clip for a film", 1],
  
  // Bollywood - Level 2
  ["Sholay", "Dhoom", "Bollywood", "A classic Hindi film", 2],
  
  // Bollywood - Level 3
  ["Hero", "Villain", "Bollywood", "A character type in a film", 3],

  // Mumbai - Level 1 (Most Similar)
  ["Irani cafe", "Udupi restaurant", "Mumbai", "A type of eatery in the city", 1],
  ["Dabbawala", "Courier", "Mumbai", "A person who delivers something by hand", 1],
  ["Gateway of India", "Haji Ali", "Mumbai", "A landmark by the water", 1],
  
  // Mumbai - Level 2
  ["Vada Pav", "Pav Bhaji", "Mumbai", "A beloved street food of the city", 2],
  ["Marine Drive", "Juhu Beach", "Mumbai", "A famous seafront spot", 2],
  
  // Mumbai - Level 3
  ["Local train", "Metro", "Mumbai", "A way to travel across the city", 3],
  
  // Mumbai - Level 4
  ["Auto-rickshaw", "Taxi", "Mumbai", "A vehicle for short city trips", 4],

  // Cricket - Level 1 (Most Similar)
  ["Googly", "Doosra", "Cricket", "A tricky spin delivery", 1],
  ["Long-on", "Long-off", "Cricket", "Boundary fielding positions", 1],
  ["Powerplay", "Death overs", "Cricket", "A phase of an innings", 1],
  ["Slip", "Gully", "Cricket", "A fielding position", 1],
  
  // Cricket - Level 2
  ["Yorker", "Bouncer", "Cricket", "A type of fast delivery", 2],
  ["Test", "T20", "Cricket", "A format of the game", 2],
  ["Wicketkeeper", "Umpire", "Cricket", "A person behind the stumps or in the middle", 2],
  
  // Cricket - Level 3
  ["Bat", "Ball", "Cricket", "Essential cricket equipment", 3],
];

export const WORD_BANK: WordPair[] = ROWS.map(([civilian, imposter, category, hint, difficulty], i) => ({
  id: `bank-${String(i + 1).padStart(3, "0")}`,
  civilian,
  imposter,
  category,
  hint,
  difficulty,
  source: "bank" as const,
}));

export const DIFFICULTY_META: Record<Difficulty, { label: string; name: string; blurb: string }> = {
  1: { label: "LEVEL 01", name: "EASY", blurb: "Very similar words. Easy for imposters to blend in." },
  2: { label: "LEVEL 02", name: "MEDIUM", blurb: "Somewhat related. Imposters must be careful." },
  3: { label: "LEVEL 03", name: "HARD", blurb: "Different concepts. Imposters need to be clever. Mr. White mode unlocks." },
  4: { label: "LEVEL 04", name: "CHAOS", blurb: "Clearly distinct words. Imposters must improvise brilliantly." },
};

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
 * Difficulty 1: clearly distinguishable. 2: closely related.
 * Difficulty 3: subtle conceptual difference. 4: expert-level distinction.
 */
const ROWS: Row[] = [
  // Food
  ["Coffee", "Tea", "Food", "A popular hot beverage", 1],
  ["Pizza", "Burger", "Food", "Something you order when hungry", 1],
  ["Samosa", "Kachori", "Food", "A fried snack with a spiced filling", 2],
  ["Paneer", "Tofu", "Food", "A soft white block of protein", 2],
  ["Mango", "Papaya", "Food", "A tropical fruit", 2],
  ["Butter chicken", "Chicken tikka", "Food", "A chicken dish from the north", 3],
  ["Espresso", "Cappuccino", "Food", "A strong coffee drink", 4],

  // Movies
  ["Horror", "Thriller", "Movies", "A genre built to make you uneasy", 2],
  ["Oscar", "Filmfare", "Movies", "A prestigious film award", 2],
  ["Sequel", "Remake", "Movies", "A follow-up to an existing film", 3],
  ["Subtitles", "Dubbing", "Movies", "Ways of making a film understandable", 4],
  ["Director", "Producer", "Movies", "A key person behind a film", 4],
  ["Comedy", "Satire", "Movies", "A genre meant to make you laugh", 3],

  // Technology
  ["Laptop", "Tablet", "Technology", "A personal computing device", 1],
  ["Router", "Modem", "Technology", "Hardware that connects you online", 3],
  ["Compiler", "Interpreter", "Technology", "A tool that turns code into something runnable", 4],
  ["Cache", "Cookie", "Technology", "Something a browser stores locally", 3],
  ["Bluetooth", "Wi-Fi", "Technology", "A wireless connection method", 2],
  ["Firewall", "Antivirus", "Technology", "A tool that guards your computer", 3],
  ["Server", "Mainframe", "Technology", "A large machine that serves requests", 4],

  // Daily Life
  ["Alarm", "Doorbell", "Daily Life", "Something that makes a sound at home", 1],
  ["Umbrella", "Raincoat", "Daily Life", "Something you use in the rain", 2],
  ["Breakfast", "Brunch", "Daily Life", "The first meal of a day", 3],
  ["Commute", "Traffic jam", "Daily Life", "Something you deal with on the road", 2],
  ["Waiting room", "Lobby", "Daily Life", "A place where people sit and wait", 4],
  ["Wallet", "Purse", "Daily Life", "A small thing that holds money", 2],
  ["Chores", "Errands", "Daily Life", "Tasks around the house or town", 4],
  ["Nap", "Snooze", "Daily Life", "A short rest during the day", 3],

  // Travel
  ["Passport", "Visa", "Travel", "A document needed to cross borders", 2],
  ["Airport", "Railway station", "Travel", "A place where journeys start", 1],
  ["Hostel", "Hotel", "Travel", "A place to sleep while away", 2],
  ["Backpack", "Suitcase", "Travel", "A bag you carry on a trip", 1],
  ["Layover", "Stopover", "Travel", "A pause in the middle of a journey", 4],
  ["Tourist", "Traveller", "Travel", "Someone visiting a new place", 4],
  ["Ticket", "Boarding pass", "Travel", "Proof you may enter a vehicle", 3],
  ["Map", "Compass", "Travel", "A tool for finding your way", 2],

  // Sports
  ["Football", "Basketball", "Sports", "A ball sport played with feet or hands", 1],
  ["Tennis", "Badminton", "Sports", "A racket sport played over a net", 2],
  ["Goalkeeper", "Defender", "Sports", "A position on the team", 3],
  ["Marathon", "Sprint", "Sports", "A running event", 2],
  ["Referee", "Linesman", "Sports", "An official who keeps the game fair", 3],
  ["Hat-trick", "Brace", "Sports", "Scoring a number of goals in a match", 4],
  ["Offside", "Foul", "Sports", "Something that stops play", 3],

  // Indian Culture
  ["Diwali", "Holi", "Indian Culture", "A festival of lights and colours", 1],
  ["Kurta", "Sherwani", "Indian Culture", "Traditional clothing for men", 2],
  ["Chai", "Lassi", "Indian Culture", "A drink served across India", 2],
  ["Dhol", "Tabla", "Indian Culture", "A traditional percussion instrument", 2],
  ["Rangoli", "Mehendi", "Indian Culture", "Decorative art made for celebrations", 3],
  ["Sitar", "Veena", "Indian Culture", "A string instrument of classical music", 3],
  ["Pongal", "Onam", "Indian Culture", "A harvest festival in the south", 3],
  ["Raksha Bandhan", "Bhai Dooj", "Indian Culture", "A festival honouring siblings", 4],

  // Bollywood
  ["Sholay", "Dhoom", "Bollywood", "A classic Hindi film", 2],
  ["Hero", "Villain", "Bollywood", "A character type in a film", 1],
  ["Playback singer", "Music director", "Bollywood", "A key person in a film song", 3],
  ["Item song", "Qawwali", "Bollywood", "A musical number in a film", 4],
  ["Trailer", "Teaser", "Bollywood", "A promotional clip for a film", 3],
  ["Dialogue", "Monologue", "Bollywood", "Spoken lines in a film", 4],

  // Mumbai
  ["Vada Pav", "Pav Bhaji", "Mumbai", "A beloved street food of the city", 2],
  ["Local train", "Metro", "Mumbai", "A way to travel across the city", 1],
  ["Marine Drive", "Juhu Beach", "Mumbai", "A famous seafront spot", 2],
  ["Dabbawala", "Courier", "Mumbai", "A person who delivers something by hand", 4],
  ["Auto-rickshaw", "Taxi", "Mumbai", "A vehicle for short city trips", 1],
  ["Gateway of India", "Haji Ali", "Mumbai", "A landmark by the water", 3],
  ["Irani cafe", "Udupi restaurant", "Mumbai", "A type of eatery in the city", 4],

  // Cricket
  ["Bat", "Ball", "Cricket", "Essential cricket equipment", 1],
  ["Yorker", "Bouncer", "Cricket", "A type of fast delivery", 2],
  ["Googly", "Doosra", "Cricket", "A tricky spin delivery", 4],
  ["Slip", "Gully", "Cricket", "A fielding position", 3],
  ["Wicketkeeper", "Umpire", "Cricket", "A person behind the stumps or in the middle", 2],
  ["Test", "T20", "Cricket", "A format of the game", 2],
  ["Powerplay", "Death overs", "Cricket", "A phase of an innings", 3],
  ["Long-on", "Long-off", "Cricket", "Boundary fielding positions", 4],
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

export const DIFFICULTY_META: Record<Difficulty, { label: string; name: string; timer: number; blurb: string }> = {
  1: { label: "LEVEL 01", name: "EASY", timer: 180, blurb: "Distinct related words. Imposter sees the category." },
  2: { label: "LEVEL 02", name: "MEDIUM", timer: 120, blurb: "Closely related concepts. No category hint." },
  3: { label: "LEVEL 03", name: "HARD", timer: 90, blurb: "Overlapping concepts. Mr. White mode unlocks." },
  4: { label: "LEVEL 04", name: "CHAOS", timer: 60, blurb: "Razor-thin distinctions. Vote counts are hidden." },
};

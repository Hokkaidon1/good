export interface BuyLink {
  store: string;
  url: string;
}

export interface Tier {
  tier: string;
  name: string;
  priceRange: string;
  description: string;
  features: string[];
  bestFor: string;
  buyLinks: BuyLink[];
  imageUrl?: string;
}

export interface Recommendation {
  product: string;
  tiers: Tier[];
}

export const tierStyles = {
  Good: {
    border: "border-zinc-200 dark:border-zinc-700",
    badge: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
    accent: "text-zinc-600 dark:text-zinc-400",
    check: "text-zinc-400 dark:text-zinc-500",
  },
  Better: {
    border: "border-blue-200 dark:border-blue-800 ring-1 ring-blue-100 dark:ring-blue-900",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    accent: "text-blue-600 dark:text-blue-400",
    check: "text-blue-500 dark:text-blue-400",
  },
  Best: {
    border: "border-green-200 dark:border-green-800 ring-1 ring-green-100 dark:ring-green-900",
    badge: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    accent: "text-green-600 dark:text-green-400",
    check: "text-green-500 dark:text-green-400",
  },
} as const;

export const SUGGESTIONS = [
  "Headphones", "Wireless earbuds", "Bluetooth speaker",
  "Monitor", "Gaming monitor", "Ultrawide monitor",
  "Laptop", "Gaming laptop", "Chromebook",
  "Mechanical keyboard", "Gaming mouse", "Webcam",
  "Running shoes", "Hiking boots", "Trail running shoes",
  "Office chair", "Standing desk", "Desk lamp",
  "Espresso machine", "Coffee maker", "Electric kettle",
  "Air purifier", "Robot vacuum", "Humidifier",
  "Backpack", "Luggage", "Duffel bag",
  "TV", "Soundbar", "Projector",
  "Camera", "Drone", "Action camera",
  "Tablet", "E-reader", "Stylus pen",
  "Microphone", "Audio interface", "Studio monitors",
  "Smart watch", "Fitness tracker", "Smart ring",
  "Electric toothbrush", "Hair dryer", "Electric shaver",
  "Blender", "Air fryer", "Instant pot",
  "Mattress", "Pillow", "Weighted blanket",
  "Bike", "Electric scooter", "Skateboard",
  "Sunglasses", "Winter jacket", "Rain jacket",
  "Gym membership", "Yoga mat", "Dumbbells",
  "Haircut in NYC", "Sushi in San Francisco", "Pizza in Chicago",
];

export function getLoadingPhrases(query: string): string[] {
  const q = query.toLowerCase();
  const specific: [RegExp, string[]][] = [
    [/monitor|display|screen/, ["Comparing pixel densities...", "Calibrating color accuracy...", "Measuring refresh rates with a stopwatch...", "Judging bezels very judgmentally...", "Staring at screens so you don't have to..."]],
    [/headphone|earbud|airpod/, ["Listening to every frequency known to man...", "Noise-canceling the competition...", "Untangling the wired vs wireless debate...", "Testing bass drops in the lab...", "Ranking comfort levels for 8-hour listening sessions..."]],
    [/laptop|macbook|notebook/, ["Benchmarking everything in sight...", "Counting cores like sheep...", "Weighing laptops on a very precise scale...", "Measuring battery life in Netflix episodes...", "Judging keyboard clickiness professionally..."]],
    [/phone|iphone|android|samsung/, ["Taking 1,000 test selfies...", "Measuring screen-to-body ratios obsessively...", "Dropping phones from various heights (for science)...", "Speed-testing every app known to humanity...", "Counting megapixels on our fingers..."]],
    [/shoe|sneaker|boot|running/, ["Lacing up for a test run...", "Measuring arch support with laser precision...", "Bouncing on foam midsoles...", "Consulting the shoe whisperer...", "Testing grip on every surface imaginable..."]],
    [/coffee|espresso|latte/, ["Pulling a few test shots...", "Dialing in the perfect grind...", "Steaming milk to microfoam perfection...", "Tasting notes: patience with hints of anticipation...", "Arguing about water temperature (it matters)..."]],
    [/chair|desk|office/, ["Testing lumbar support personally...", "Spinning in chairs for quality assurance...", "Measuring ergonomic angles with a protractor...", "Sitting down on the job (literally)...", "Rating armrest comfort on a 10-point scale..."]],
    [/tv|television/, ["Binge-watching for research purposes...", "Comparing blacks that are blacker than black...", "Measuring screens with a very long tape measure...", "Arguing about OLED vs QLED (again)...", "Finding the perfect viewing angle..."]],
    [/camera|photo/, ["Snapping test photos of everything...", "Pixel-peeping at 400% zoom...", "Comparing bokeh blur artistically...", "Counting autofocus points obsessively...", "Judging low-light performance in a dark room..."]],
    [/keyboard|mouse|gaming/, ["Click-testing every switch type...", "Measuring DPI with surgical precision...", "RGB-ing all the things...", "Speedrunning product comparisons...", "Checking polling rates at 1000Hz..."]],
    [/bike|bicycle|cycling/, ["Shifting through all the gears...", "Weighing frames down to the gram...", "Testing brakes on a steep hill...", "Measuring handlebar width with calipers...", "Pumping tires to the perfect PSI..."]],
    [/cook|kitchen|pan|pot|knife/, ["Seasoning cast iron pans ceremoniously...", "Testing knife sharpness on tomatoes...", "Sauteing our way through the options...", "Checking heat distribution with a thermal camera...", "Consulting grandma's kitchen wisdom..."]],
  ];
  for (const [pattern, phrases] of specific) { if (pattern.test(q)) return phrases; }
  return ["Scouring the internet for the best deals...", "Comparing specs like our life depends on it...", "Separating the good from the great...", "Reading every review so you don't have to...", "Crunching numbers and crushing indecision...", "Consulting the deal gods...", "Building your perfect shortlist...", "Analyzing price-to-quality ratios..."];
}

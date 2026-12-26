using LetsPlay.Data.Enums;
using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class GuideDialog
{
    private static readonly Game[] s_games =
    [
        new(
            "cursorParty",
            "Cursor Party",
            false,
            ["2 to 10 Players", "5 to 50 Mini Games"],
            [
                "You play 5 to 50 of the 76 mini games",
                "Everyone takes turns to pick one of two",
                "A game pays 1 star and 1 for each rival you beat",
                "The last game pays double",
                "Surprise rounds bring a twist like Lights Out",
                "A boss comes halfway for all of you to beat",
                "The last winner wears the crown",
                "Finish above the crown for 1 star more",
                "Touch a lucky star first for 1 star more",
                "Hold Tab for the scoreboard and press 1 to 6 to react",
            ]
        ),
        new(
            "targetRush",
            "Target Rush",
            true,
            ["45s", "Pointer"],
            [
                "Click targets before they shrink away",
                "Smaller ones pay more and gold pays 5",
                "A red bomb costs 3",
                "Three hits in a row double the next one",
                "A miss locks your clicks for a moment",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "cursorTag",
            "Cursor Tag",
            true,
            ["1m", "Runner"],
            [
                "Whoever is It passes it on by touch",
                "The least time as It wins",
                "It runs faster but freezes a moment after a tag",
                "From 6 players two are It",
            ]
        ),
        new(
            "mazeRace",
            "Maze Race",
            true,
            ["1m30s", "Runner"],
            [
                "Find the way through a fresh maze to the right",
                "Walls stun you for a moment",
                "Red bars and orbs send you back to your checkpoint",
                "The middle is dark",
                "The first finish leaves everyone else 20s",
            ]
        ),
        new(
            "kingOfTheHill",
            "King of the Hill",
            true,
            ["45s", "Runner"],
            [
                "Stay on the wandering hill to score",
                "Everyone on it shares its points",
                "Right click dashes to shove rivals off",
                "From 6 players there are two hills",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "paintGrab",
            "Paint Grab",
            true,
            ["45s", "Runner"],
            [
                "Run over cells to paint them your color",
                "Fresh paint stays wet so nobody can cover it at once",
                "Buckets splash a big patch",
                "A roller paints wider for 3s",
                "The most cells wins",
            ]
        ),
        new(
            "cashOut",
            "Cash Out",
            true,
            ["10 Rounds", "Pointer"],
            [
                "The pot grows faster until it crashes",
                "Click to bank it before the crash",
                "Anyone still in gets nothing",
                "The last to bank gets 50% more",
            ]
        ),
        new(
            "meteorShower",
            "Meteor Shower",
            true,
            ["40s", "Runner"],
            [
                "A red shadow shows where each meteor lands",
                "Most are aimed at a runner",
                "A fallen star gives a shield that takes one hit",
                "The fewest hits wins",
            ]
        ),
        new(
            "lightTrails",
            "Light Trails",
            true,
            ["5 Rounds", "Runner"],
            [
                "Your runner never stops and leaves a trail",
                "Your mouse only steers it",
                "Touching a trail or a red wall puts you out",
                "From round 2 red walls stand inside too",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "sumoRing",
            "Sumo Ring",
            true,
            ["3 or 5 Rounds", "Runner"],
            [
                "Stay inside the shrinking ring",
                "It closes in on a chalk circle somewhere new each round",
                "Right click dashes to shove rivals out",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "musicalChairs",
            "Musical Chairs",
            true,
            ["45s", "Runner"],
            [
                "Chairs appear when the music stops",
                "There are never enough for everyone",
                "Grab one or you are out until the next round",
                "The last one left wins the round",
            ]
        ),
        new(
            "colorCall",
            "Color Call",
            true,
            ["2 Rounds", "Runner"],
            [
                "Stand on a tile of the called kind",
                "The other tiles drop",
                "From the third call some are tricks",
                "Calls come quicker each time",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "coinRush",
            "Coin Rush",
            true,
            ["45s", "Runner"],
            [
                "Grab coins as they appear",
                "Gold ones pay 3",
                "A magnet pulls coins to you for 3s",
                "Dash into a rival to knock some of their coins loose",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "steadyHand",
            "Steady Hand",
            true,
            ["45s", "Pointer"],
            [
                "Keep your pointer inside the gliding ring",
                "Staying in for 2s doubles your points",
                "Staying in for 5s triples them",
                "The ring speeds up and shrinks",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "quickDraw",
            "Quick Draw",
            true,
            ["12 Rounds", "Pointer"],
            [
                "Click the moment the light turns green",
                "The three fastest score",
                "A light with a cross is a trick",
                "Click too soon and you sit the round out",
            ]
        ),
        new(
            "memoryLights",
            "Memory Lights",
            true,
            ["1m", "Pointer"],
            [
                "Watch the pads light up",
                "Click them back in the same order",
                "Each round adds a light",
                "A wrong pad or running out of time puts you out",
            ]
        ),
        new(
            "oddOneOut",
            "Odd One Out",
            true,
            ["11 Rounds", "Pointer"],
            [
                "Click the one shape that differs",
                "It differs in shape and later in shade, size or turn",
                "The first three to find it score",
                "A wrong click locks you for a second",
            ]
        ),
        new(
            "gemHeist",
            "Gem Heist",
            true,
            ["45s", "Runner"],
            [
                "Carry a gem to your own pad to score",
                "A gem slows you down",
                "Dash into a carrier to steal theirs",
                "From 6 players there are two gems",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "treasureDig",
            "Treasure Dig",
            true,
            ["45s", "Runner"],
            [
                "Stand on a tile to dig it",
                "An empty hole tells how many tiles away a treasure is",
                "Every treasure scores 1 and another hides at once",
            ]
        ),
        new(
            "statues",
            "Statues",
            true,
            ["3 Rounds", "Runner"],
            [
                "Run for the finish while the music plays",
                "Freeze when it stops",
                "Moving while it is quiet sends you back to the start",
                "Every rival you beat scores a point",
            ]
        ),
        new(
            "wordTrap",
            "Word Trap",
            true,
            ["14 Rounds", "Pointer"],
            [
                "Click the shape you see or the shape the word says",
                "The task above tells you which",
                "The first three right answers score",
                "A wrong one and you sit the round out",
            ]
        ),
        new(
            "blindStop",
            "Blind Stop",
            true,
            ["10 Rounds", "Pointer"],
            [
                "Click the moment the ball reaches the flag",
                "It rolls on hidden in the fog",
                "Every pointer is hidden",
                "The three closest score",
            ]
        ),
        new(
            "cupShuffle",
            "Cup Shuffle",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Watch which cup hides the ball",
                "Click it once they stop",
                "Four cups grow to six and they shuffle faster",
                "A right guess scores 2 and the first one 3",
            ]
        ),
        new(
            "towerStack",
            "Tower Stack",
            true,
            ["3 Rounds", "Pointer"],
            [
                "Click to drop your moving block",
                "Each round has its own width and crane",
                "What hangs over the edge is cut off",
                "Land it dead center to keep its width",
                "Miss your tower and it is done",
                "All three towers count together",
            ]
        ),
        new(
            "spinJump",
            "Spin Jump",
            true,
            ["2 Rounds", "Pointer"],
            [
                "Click to jump over the red bars",
                "Stay down under the blue one",
                "Amber means the bars are about to turn back",
                "Jump to catch a heart",
                "Three hits and you are out",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "slalom",
            "Slalom",
            true,
            ["45s", "Runner"],
            [
                "Slide left and right through the gates",
                "Gates come quicker and narrower toward the finish",
                "Gates with arrows swing from side to side",
                "A tree knocks you dizzy",
                "The most gates wins",
            ]
        ),
        new(
            "loneWolf",
            "Lone Wolf",
            true,
            ["12 Rounds", "Pointer"],
            [
                "Pick one prize each round",
                "A prize nobody else picked is yours",
                "A shared one pays nobody",
                "The last round pays double",
            ]
        ),
        new(
            "pairUp",
            "Pair Up",
            true,
            ["1m", "Pointer"],
            [
                "Flip two cards at a time",
                "A matching pair is yours",
                "Everyone plays the same deck",
                "Remember what the others turned",
            ]
        ),
        new(
            "lapDash",
            "Lap Dash",
            true,
            ["50s", "Runner"],
            [
                "Your runner never stops",
                "Steer it round one of five racetracks",
                "Stay close behind a rival or hit a pad for speed",
                "Right click uses the item from a box",
                "The further back you are the stronger your item",
                "A magnet or a rocket goes for the next rival ahead",
                "A storm slows everyone ahead of you",
                "The most laps wins",
            ]
        ),
        new(
            "blendIn",
            "Blend In",
            true,
            ["1m", "Runner"],
            [
                "Everyone is a plain walker in a crowd",
                "Only your own screen shows which one is you",
                "Stars light up anywhere on the square",
                "Walk onto one to score",
                "Right click tackles a rival for 2 points",
                "Tackling anyone else costs 1 and gives you away",
            ]
        ),
        new(
            "jaywalk",
            "Jaywalk",
            true,
            ["45s", "Runner"],
            [
                "Cross six lanes of traffic and back again",
                "Every crossing scores",
                "A car knocks you back to the curb you left",
                "The cars speed up as the game goes on",
            ]
        ),
        new(
            "wallBall",
            "Wall Ball",
            true,
            ["1m", "Pointer"],
            [
                "Your pointer slides your paddle along your goal",
                "Where the ball hits your paddle steers it",
                "A ball that gets past costs a life",
                "Three and your goal is boarded up",
            ]
        ),
        new(
            "slideShot",
            "Slide Shot",
            true,
            ["8 Rounds", "Pointer"],
            [
                "The target and the pucks lie somewhere else each round",
                "Point where your puck should stop",
                "All pucks slide at once",
                "Pucks knock each other away",
                "The three closest on the target score",
            ]
        ),
        new(
            "sketchIt",
            "Sketch It",
            true,
            ["8 Rounds", "Pointer"],
            [
                "A drawing shows for 2s",
                "Redraw it from memory in one line",
                "Click to start your line and again to finish it",
                "The closer your line the more points",
                "Your shape counts more than its place",
            ]
        ),
        new(
            "caveFlight",
            "Cave Flight",
            true,
            ["4 Rounds", "Pointer"],
            [
                "Click to flap through the cave",
                "Touch the rock and you are out",
                "The cave narrows and speeds up",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "thinIce",
            "Thin Ice",
            true,
            ["3 Rounds", "Runner"],
            [
                "You never stop gliding",
                "Tiles crack and open after a few crossings",
                "Later rounds begin with ponds in the ice",
                "Right click leaps over open water",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "beatDrop",
            "Beat Drop",
            true,
            ["50s", "Pointer"],
            [
                "Click as each note rolls into the ring",
                "Perfect pays 2 and Good pays 1",
                "Ten hits in a row double every point",
                "A click off the beat costs a point",
            ]
        ),
        new(
            "pipeRush",
            "Pipe Rush",
            true,
            ["4 Rounds", "Pointer"],
            [
                "Click a pipe to turn it a quarter",
                "Lead the water from the left to the drain on the right",
                "The first three across score",
                "Boards grow bigger every round",
            ]
        ),
        new(
            "sheepdog",
            "Sheepdog",
            true,
            ["50s", "Runner"],
            [
                "Sheep run from your dog so get behind them",
                "Every sheep in your own pen is a point",
                "The black one is worth 3",
                "Right click barks and scares every sheep near you",
            ]
        ),
        new(
            "fairShare",
            "Fair Share",
            true,
            ["10 Rounds", "Pointer"],
            [
                "One click cuts the treat through the pin",
                "Make both halves as equal as you can",
                "Some have holes and some lie there in pieces",
                "You have 7s and no second try",
                "The three closest score",
            ]
        ),
        new(
            "foodFight",
            "Food Fight",
            true,
            ["45s", "Runner"],
            [
                "Right click throws a pie the way you run",
                "A hit is a point and 2 from far away",
                "Tables stop pies",
                "Grab the cake for a throw that splashes",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "fruitSlice",
            "Fruit Slice",
            true,
            ["1m20s", "Pointer"],
            [
                "Swipe quickly through the fruit without clicking",
                "From the third fruit in one swipe each counts 2",
                "The small golden one pays 5",
                "A bomb costs 3 points",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "goldenGoal",
            "Golden Goal",
            true,
            ["6 Rounds", "Runner"],
            [
                "Run into the ball to kick it",
                "Right click dashes to shoot or to shove a rival",
                "A goal pays your team 1 and the scorer 2",
                "Goals in the last 5s count double",
                "Every round draws new teams",
            ]
        ),
        new(
            "hoops",
            "Hoops",
            true,
            ["45s", "Pointer"],
            [
                "Click to shoot toward your pointer",
                "Aim further away to shoot harder",
                "A basket scores 2",
                "Long shots and golden balls score 3",
                "The hoop moves in the last 15s",
            ]
        ),
        new(
            "shortFuse",
            "Short Fuse",
            true,
            ["1m", "Runner"],
            [
                "Right click drops a bomb that goes off after 2s",
                "Its blast runs along the lanes and breaks crates",
                "Crates can hide Longer Blast, Faster Feet or a Shield",
                "Nobody walks through a bomb",
                "Getting caught costs a life",
                "Three and you are out",
            ]
        ),
        new(
            "chainReaction",
            "Chain Reaction",
            true,
            ["7 Rounds", "Pointer"],
            [
                "One click a round lights a firework",
                "Every lantern it touches goes up too",
                "Each one your chain sets off scores a point",
                "Wait until they drift together for more",
            ]
        ),
        new(
            "glassBridge",
            "Glass Bridge",
            true,
            ["3 Rounds", "Runner"],
            [
                "Only one pane in each step holds",
                "The first to find it scores a point",
                "A wrong pane sends you back to the start",
                "Right click shoves a rival onto the glass",
                "The first three across score more",
            ]
        ),
        new(
            "orderUp",
            "Order Up",
            true,
            ["45s", "Pointer"],
            [
                "Click the fillings on your ticket from the bottom up",
                "Each right one scores a point",
                "A burger without a mistake pays a tip",
                "A wrong tray stops your hands for a moment",
            ]
        ),
        new(
            "headCount",
            "Head Count",
            true,
            ["5 Rounds", "Pointer"],
            [
                "Animals walk by both ways and some wear hats",
                "Count only what it asks for",
                "The last round asks only once they are gone",
                "Your pointer hides while you count",
                "Pick your number within 6s",
                "An exact count pays 5 points and each one off costs 1",
            ]
        ),
        new(
            "drawAndGuess",
            "Draw and Guess",
            true,
            ["10 Rounds at Most", "Pointer"],
            [
                "Everyone draws at least two words with 15s for each",
                "Click to put the chalk down and again to lift it",
                "The others click one of four words",
                "The quickest right guesses score most",
                "The artist scores for every right guess",
            ]
        ),
        new(
            "tugOfWar",
            "Tug of War",
            true,
            ["5 Rounds", "Pointer"],
            [
                "Click anywhere as the ring meets the drum",
                "The closer to the beat the harder you pull",
                "A click off the beat slips",
                "Everyone on the winning side gets 3 points",
                "The best puller of each side gets 1 more",
            ]
        ),
        new(
            "rockPaperScissors",
            "Rock Paper Scissors",
            true,
            ["1m5s", "Runner"],
            [
                "Everyone carries rock, paper or scissors",
                "Catch whoever your sign beats for a point",
                "Green rings can be caught and red rings catch you",
                "Whoever you catch comes back with a sign that beats you",
                "Signs change every 12s or every 6s with 2 players",
                "Every game has another playground to run round",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "miniGolf",
            "Mini Golf",
            true,
            ["10 Holes", "Pointer"],
            [
                "Point where the ball should roll and click",
                "Further away means a harder putt",
                "One putt pays 6 and every further one takes 1 off",
                "The first ball in earns 1 extra",
                "Arrows and fans push the ball and pipes carry it on",
                "Kickers shoot it back and bowls pull it in",
                "Hit a ramp hard to fly over water and walls",
                "The last hole has wheels that carry the ball round",
                "Water puts the ball back where you putted",
            ]
        ),
        new(
            "duckLine",
            "Duck Line",
            true,
            ["1m10s", "Runner"],
            [
                "Swim into ducklings to add them to your line",
                "Lead them to the nest in your color",
                "Every duckling home is a point",
                "A line of 5 or more pays double",
                "Swim through a rival's line to cut it loose",
                "Every game has another pond to swim round",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "hotPotato",
            "Hot Potato",
            true,
            ["1m30s", "Pointer"],
            [
                "Holding a hot thing pays a point every half second",
                "Click a rival to throw it to them",
                "Whoever holds it when it bursts is out",
                "Being out costs half of what you held for",
                "Everyone else gets 2 and the last one left 3 more",
                "Every other thing has a trick said on its sign",
            ]
        ),
        new(
            "bigFish",
            "Big Fish",
            true,
            ["1m10s", "Runner"],
            [
                "Eat small fry and any striped bream lighter than you",
                "A green ring is food and a red ring eats you",
                "A bite takes a fifth of a smaller rival",
                "Only fish up to 20 kg fit in the hiding place",
                "Leave the red lane before the shark comes",
                "Three of six happenings come by in every game",
                "The heaviest fish wins",
            ]
        ),
        new(
            "timber",
            "Timber",
            true,
            ["4 Trees", "Pointer"],
            [
                "Click left or right of the tree to chop from that side",
                "Every piece is a point and a golden one is 3",
                "A branch on your side knocks you dizzy for 1s",
                "Every tree grows its branches in its own way",
                "Pieces in ice take two chops and pay 2",
            ]
        ),
        new(
            "ghostMunch",
            "Ghost Munch",
            true,
            ["2 Mazes", "Runner"],
            [
                "Every dot is worth 1 point",
                "A ghost's touch costs 3 points",
                "Every kind of ghost hunts in its own way",
                "Take a lantern and ghosts near you are worth 4",
                "Touch a rival while you glow to take 3 points",
                "The second maze has another shape and one more ghost",
            ]
        ),
        new(
            "mineSweep",
            "Mine Sweep",
            true,
            ["1m15s", "Pointer"],
            [
                "Everyone clears the same minefield",
                "A number counts the mines around its tile",
                "Every tile you open pays 1",
                "A tile without mines opens its neighbors for free",
                "A mine costs 3 and stops your clicks for 2.5s",
                "A cleared field makes way for one of another shape",
            ]
        ),
        new(
            "broadside",
            "Broadside",
            true,
            ["1m10s", "Runner"],
            [
                "Your ship never stops and turns toward your mouse",
                "Right click fires three balls from each side",
                "A hit scores 1 and sinking a ship 2 more",
                "Islets stop cannonballs and crates pay 2",
                "A crate with a heart mends your ship too",
                "Two of six perils come up in every game",
                "A sunk ship is back after 1.5s",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "greatMinds",
            "Great Minds",
            true,
            ["10 Rounds", "Pointer"],
            [
                "Everyone gets the same question and pictures",
                "Pick the one you think the others pick",
                "Each other player on your picture is a point",
                "The first of a matching group gets one more",
                "It starts with three pictures and ends with five",
                "The last round counts double",
            ]
        ),
        new(
            "highTide",
            "High Tide",
            true,
            ["1m10s", "Runner"],
            [
                "Shells further out are worth more",
                "Shells count once you stand on the dry sand",
                "A heavy load slows you",
                "The sea draws back in the shape of the next wave",
                "A wave takes everything you carry",
                "Rocks, piers and boats break a wave",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "goneFishing",
            "Gone Fishing",
            true,
            ["1m5s", "Pointer"],
            [
                "Click to drop your hook where you point",
                "It takes the first catch it meets",
                "Deeper fish pay more and the golden one pays 6",
                "Old shoes are worth nothing and come up slowly",
                "What stings or pinches holds your line for 1.5s",
                "Every water has its own fish and its own trick",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "midnightSnack",
            "Midnight Snack",
            true,
            ["1m10s", "Runner"],
            [
                "Everything in a ring of light can be eaten",
                "Crumbs are worth 1 and the cheese 4",
                "Stay out of the cats' light",
                "Hide behind the furniture or in a mouse hole",
                "Getting caught costs 3 points and sends you home",
                "Every cat has its own habits and one more joins later",
                "Lights, plates and cookie jars stir up the kitchen",
            ]
        ),
        new(
            "jellyPop",
            "Jelly Pop",
            true,
            ["1m6s", "Pointer"],
            [
                "Click two neighbors or drag one onto the other to swap them",
                "A row of three pays 1, four pay 3 and five pay 6",
                "Each step of a chain pays one more",
                "A swap that makes no row goes back and stops you for 1s",
                "Four leave a bomb and five a rainbow that joins any kind",
                "Everyone gets the same jellies and a new box every 22s",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "balloonBash",
            "Balloon Bash",
            true,
            ["4 Rounds", "Runner"],
            [
                "Three balloons trail behind you",
                "Dash through a rival's balloon for a point",
                "Without a balloon you are out for the round",
                "Everyone you outlast is a point too",
                "From 12s a bird pops a balloon of whoever has most",
                "Later rounds bring wind, thorns and a small ring",
            ]
        ),
        new(
            "plinko",
            "Plinko",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Click a spot above the board within 5s",
                "You can still move it until time is up",
                "All balls drop at once and bump each other",
                "The slot you land in is what you score",
                "Every round has another kind of board",
                "Round 8 pays double",
            ]
        ),
        new(
            "dontSpill",
            "Don't Spill",
            true,
            ["1m10s", "Runner"],
            [
                "Touch the bar to take 5 full glasses",
                "Bring them to a table with its lamp on",
                "Every full glass is worth 1 point",
                "Sudden moves tip your glasses over",
                "Bump a rival to spill their tray",
                "Rain, wind, a dog or dancers get in your way",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "switchTrack",
            "Switch Track",
            true,
            ["3 Rounds", "Pointer"],
            [
                "Everyone gets the same trains on their own tracks",
                "Click a switch to turn it",
                "A train in the station with its sign pays 1",
                "Every fifth in a row pays 2 more",
                "A switch under a train cannot turn",
                "Each new table has one more station and faster trains",
            ]
        ),
        new(
            "spotTheDifference",
            "Spot the Difference",
            true,
            ["7 Rounds", "Pointer"],
            [
                "Two pictures differ in 4 or 5 places",
                "Something is gone, new, bigger, turned or another color",
                "Click a difference in either picture",
                "The first to click it gets 1 point",
                "A wrong click stops your clicks for 1s",
                "Every round is another scene with more in it",
            ]
        ),
        new(
            "numberRush",
            "Number Rush",
            true,
            ["6 Rounds", "Pointer"],
            [
                "Every round has another way of counting",
                "The order shows just before the stars do",
                "Click the stars in that order",
                "Every right star is a point",
                "A wrong star stops your clicks for 0.6s",
                "The first three to finish get 5, 3 and 1 more",
            ]
        ),
        new(
            "windShot",
            "Wind Shot",
            true,
            ["10 Rounds", "Pointer"],
            [
                "One arrow each round within 7s",
                "The wind carries it aside by the number on the sign",
                "A wind of 3 is 3 rings so aim that far against it",
                "Your aim sways so time your click",
                "Every round has another target",
                "In every even round from 4 the wind turns once",
                "The small sign shows the wind to come and when",
            ]
        ),
        new(
            "keepyUppy",
            "Keepy Uppy",
            true,
            ["1m", "Pointer"],
            [
                "Click a falling ball to kick it back up",
                "It flies away from the side you hit",
                "A kick pays as many points as you have balls up",
                "More balls come in and each flies its own way",
                "Twins part at the first kick and then count as two",
                "A ball in the water is gone for 2.5s",
                "Points count double in the last 8s",
            ]
        ),
        new(
            "untangle",
            "Untangle",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Click a button to lift it and click again to drop it",
                "Red threads cross or run under a button",
                "Be done when no thread is red",
                "Buttons with stitches around them are sewn fast",
                "Lead every thread around the pincushion where one lies",
                "The first three get 4, 3 and 2 and the rest 1",
                "A tie goes to the fewest crossings left",
            ]
        ),
        new(
            "safeCracker",
            "Safe Cracker",
            true,
            ["6 Safes", "Pointer"],
            [
                "Move round the dial to turn it",
                "The needle swings when a number is near",
                "Click where it swings most to slide a bolt back",
                "A wrong click jams the dial for 0.8s",
                "Each bolt is a point and the first three get 3, 2 and 1",
                "Every safe after the first has a trick of its own",
            ]
        ),
        new(
            "blindAuction",
            "Blind Auction",
            true,
            ["8 Lots", "Pointer"],
            [
                "Everyone starts with 100 coins and gets 10 each lot",
                "Click the slider to bid and again to lock it in",
                "The highest bid wins and only the winner pays",
                "Equal bids cancel each other out",
                "Half of the lots have a rule of their own on a sign",
                "Every 20 coins left at the end are a point",
            ]
        ),
        new(
            "bossBattle",
            "Boss Battle",
            true,
            ["2m", "Runner"],
            [
                "Run into the glowing crystals to hit the golem",
                "Dash into them for 3 hits",
                "It gets quicker and angrier in each of its 5 stages",
                "Stand in a green lane when it stomps",
                "Run along with its beam",
                "Step out of everything red before it bursts",
                "Keep away from the boulder that rolls after you",
                "In its last stage storms leave only the green ground safe",
                "Beating it gives everyone a star",
            ]
        ),
        new(
            "treasureTrail",
            "Treasure Trail",
            false,
            ["2 to 10 Players", "6 Boards"],
            [
                "Collect the most treasures on a board between mini games",
                "The host picks the board or the player count does",
                "Use one of 35 items before you roll",
                "Click to roll and pick your way at every fork",
                "Pass a shop or the merchant to spend your stars",
                "Bring the key to the chest for 3 treasures",
                "Once a round rivals who meet play one of 6 duels for stars",
                "A ghost hunts whoever leads and takes a treasure",
                "At 0 hearts you drop a treasure",
                "Hover anything to see what it does",
            ]
        ),
    ];

    private string? _picked = s_games[0].Id;
    private string? _search;

    public static IEnumerable<Game> MiniGames => s_games.Where(game => game.Mini);

    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    private Game Picked => s_games.FirstOrDefault(game => game.Id == _picked) ?? s_games[0];

    private bool CanPractice => Picked.Mini && Party.State == PartyState.Off;

    public static IEnumerable<Game> Matching(string? search) => Matching(MiniGames, search);

    private static IEnumerable<Game> Matching(IEnumerable<Game> games, string? search) =>
        games.Where(game =>
            game.Title.Contains(search?.Trim() ?? "", StringComparison.OrdinalIgnoreCase)
        );

    private async Task PracticeAsync()
    {
        MudDialog.Close();
        await Party.PracticeAsync(JavaScript, Picked.Id);
    }

    public sealed record Game(string Id, string Title, bool Mini, string[] Facts, string[] Lines);
}

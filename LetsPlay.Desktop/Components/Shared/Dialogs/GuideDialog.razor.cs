using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class GuideDialog
{
    // In lineup order, each with its picture in wwwroot/Guide drawn by Tests/guide.mjs
    private static readonly Game[] s_games =
    [
        new(
            "cursorParty",
            "Cursor Party",
            false,
            ["2 to 10 Players", "5 to 50 Mini Games"],
            [
                "You play 5 to 50 of the 51 mini games",
                "Everyone takes turns to pick one of two",
                "You win a star for every player you beat",
                "The last game pays double",
                "A boss comes halfway for all of you to beat",
                "The last winner wears the crown until someone beats them",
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
            ["45s", "Runner"],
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
            ["3 Rounds", "Runner"],
            [
                "Your runner never stops and leaves a trail",
                "Your mouse only steers it",
                "Touching a trail or the wall puts you out",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "sumoRing",
            "Sumo Ring",
            true,
            ["3 Rounds", "Runner"],
            [
                "Stay inside the shrinking ring",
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
            ["45s", "Runner"],
            [
                "Stand on a tile of the called kind",
                "The other tiles drop",
                "From the third call some are tricks",
                "Calls come quicker each time",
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
                "Dash into a rival to knock their coins loose",
            ]
        ),
        new(
            "steadyHand",
            "Steady Hand",
            true,
            ["28s", "Pointer"],
            [
                "Keep your pointer inside the gliding ring",
                "Staying in for 2s doubles your points",
                "Staying in for 5s triples them",
                "The ring speeds up and shrinks",
            ]
        ),
        new(
            "quickDraw",
            "Quick Draw",
            true,
            ["7 Rounds", "Pointer"],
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
                "A wrong pad puts you out",
            ]
        ),
        new(
            "oddOneOut",
            "Odd One Out",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Click the one shape that differs",
                "It differs in shape and later in shade or turn",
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
            ["1m", "Runner"],
            [
                "Run for the finish while the music plays",
                "Freeze when it stops",
                "Moving while it is quiet sends you back to the start",
            ]
        ),
        new(
            "wordTrap",
            "Word Trap",
            true,
            ["10 Rounds", "Pointer"],
            [
                "Click the shape you see or the shape the word says",
                "The task above tells you which",
                "The first three right answers score",
                "A wrong one sits the round out",
            ]
        ),
        new(
            "blindStop",
            "Blind Stop",
            true,
            ["6 Rounds", "Pointer"],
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
            ["40s", "Pointer"],
            [
                "Click to drop your sliding block",
                "What hangs over the edge is cut off",
                "Land it dead center to keep its width",
                "Miss your tower and you are out",
                "The tallest one wins",
            ]
        ),
        new(
            "spinJump",
            "Spin Jump",
            true,
            ["50s", "Pointer"],
            [
                "Click to jump over the red bars",
                "Stay down under the blue one",
                "Amber means the bars are about to turn back",
                "Jump to catch a heart",
                "Three hits and you are out",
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
            ["8 Rounds", "Pointer"],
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
            ["60s", "Pointer"],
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
                "Walk onto a lit star to score",
                "Right click tackles a rival for 2 points",
                "Tackling a bot costs 1 and gives you away",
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
                "A car knocks you back to the kerb you left",
                "The cars speed up as the game goes",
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
                "Point where your puck should stop",
                "All pucks slide at once",
                "Pucks knock each other away",
                "The three closest to the target score",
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
                "The shape counts most even a little off its place",
            ]
        ),
        new(
            "caveFlight",
            "Cave Flight",
            true,
            ["3 Rounds", "Pointer"],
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
                "Every tile you cross cracks and then opens",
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
                "Right click barks and scares them all",
            ]
        ),
        new(
            "fairShare",
            "Fair Share",
            true,
            ["8 Rounds", "Pointer"],
            [
                "One click cuts the treat through the pin",
                "Make both halves as equal as you can",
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
            ]
        ),
        new(
            "fruitSlice",
            "Fruit Slice",
            true,
            ["65s", "Pointer"],
            [
                "Swipe quickly through the fruit without clicking",
                "From the third fruit in one swipe each counts 2",
                "The small golden one pays 5",
                "A bomb costs 3 points",
            ]
        ),
        new(
            "goldenGoal",
            "Golden Goal",
            true,
            ["3 Halves", "Runner"],
            [
                "Run into the ball to kick it",
                "Right click dashes to shoot or to shove a rival",
                "A goal pays your team 1 and the scorer 2",
                "Goals in the last 5s count double",
                "Every half draws new teams",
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
            ["5 Rounds", "Pointer"],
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
                "An exact count pays 5 points",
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
            ["3 Rounds", "Pointer"],
            [
                "Click anywhere as the ring meets the drum",
                "The closer to the beat the harder you pull",
                "A click off the beat slips",
                "A round pays your side 3 points",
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
                "It gets quicker and angrier in each of its 4 stages",
                "Stand in a green lane when it stomps",
                "Run along with its beam",
                "Step out of everything red before it bursts",
                "Keep away from the boulder that rolls after you",
                "Beating it gives everyone a star",
            ]
        ),
        new(
            "treasureTrail",
            "Treasure Trail",
            false,
            ["2 to 10 Players", "5 Boards"],
            [
                "Walk a board between the mini games",
                "The most treasures win",
                "Click to roll and pick your way at every fork",
                "Walk past a shop or the merchant to spend your stars",
                "Bring the key to the chest for 3 treasures",
                "Stop where a rival stands to duel for stars",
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

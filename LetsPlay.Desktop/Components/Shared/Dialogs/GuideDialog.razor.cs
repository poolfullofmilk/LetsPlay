using LetsPlay.Services.Session;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;
using MudBlazor;

namespace LetsPlay.Desktop.Components.Shared.Dialogs;

public partial class GuideDialog
{
    // Each Game In Lineup Order, Its Picture In wwwroot/Guide Drawn By Tests/guide.mjs; games.ts Checks Every Mini Game Is Here
    private static readonly Game[] s_games =
    [
        new(
            "cursorParty",
            "Cursor Party",
            false,
            ["2 to 10 Players", "5 to 48 Mini Games"],
            [
                "A party of 5 to all 48 mini games, each paying a star for every player you beat, the last one double",
                "Everyone takes turns to pick one of two, then all click when ready and it counts 3 2 1 Go",
                "In runner games your mouse steers and right click dashes, Escape frees it in any game",
                "In pointer games your mouse is your pointer and left clicks count",
                "Hold Tab for the scoreboard, press 1 to 6 to react, and pause or end from the top bar once everyone agrees",
            ]
        ),
        new(
            "targetRush",
            "Target Rush",
            true,
            ["45s", "Pointer"],
            [
                "Click targets before they shrink away: smaller ones pay more and gold pays 5",
                "Red bombs cost 3, and three hits in a row double the next one",
                "A miss locks your clicks for a moment, so spamming loses",
            ]
        ),
        new(
            "cursorTag",
            "Cursor Tag",
            true,
            ["1m", "Runner"],
            [
                "Whoever is It passes it on by touching another runner, two are It from 6 players",
                "The least time as It wins; It runs faster but freezes a moment after a tag",
                "Pillars help you juke, and right click dashes to escape or lunge",
            ]
        ),
        new(
            "mazeRace",
            "Maze Race",
            true,
            ["1m30s", "Runner"],
            [
                "Race through a fresh maze of tight corridors to the finish on the right, the long way round",
                "Walls stun you for a moment, red bars and orbs send you back to your last checkpoint",
                "The middle is dark: you see only what is near you, and the orbs rolling through it",
                "The first finish leaves everyone else 20s",
            ]
        ),
        new(
            "kingOfTheHill",
            "King of the Hill",
            true,
            ["45s", "Runner"],
            [
                "Stay on the wandering hill to score, its points shared by everyone on it",
                "Right click dashes to shove rivals off, and from 6 players there are two hills",
            ]
        ),
        new(
            "paintGrab",
            "Paint Grab",
            true,
            ["45s", "Runner"],
            [
                "Run over cells to paint them your colour, even over others' paint",
                "Fresh paint stays wet a moment so nobody paints over it, and buckets splash a big patch",
                "The most cells wins",
            ]
        ),
        new(
            "cashOut",
            "Cash Out",
            true,
            ["10 Rounds", "Pointer"],
            [
                "The pot grows faster and faster until it crashes at a hidden moment",
                "Click to bank it before the crash, anyone still in gets nothing",
                "The last to bank before the crash gets 50% more",
            ]
        ),
        new(
            "meteorShower",
            "Meteor Shower",
            true,
            ["45s", "Runner"],
            [
                "Dodge the meteors, a red shadow shows where each one lands, and most are aimed at a runner",
                "A hit stuns you for a moment and flashes your rim red, and the fewest hits wins",
                "The first to reach a fallen star gets a shield that takes one hit",
            ]
        ),
        new(
            "lightTrails",
            "Light Trails",
            true,
            ["3 Rounds", "Runner"],
            [
                "Your runner never stops and leaves a trail, your mouse only steers it round",
                "Touching any trail, yours included, or the wall puts you out",
                "Every rival you outlast scores a point",
            ]
        ),
        new(
            "sumoRing",
            "Sumo Ring",
            true,
            ["3 Rounds", "Runner"],
            [
                "Stay inside the shrinking ring and push your rivals out of it",
                "Right click dashes to shove, and each rival you outlast scores a point",
            ]
        ),
        new(
            "musicalChairs",
            "Musical Chairs",
            true,
            ["45s", "Runner"],
            [
                "When the music stops chairs appear anywhere, but not enough for everyone",
                "Grab one before they are gone, or you are out until the next round",
                "Outlasting rivals scores, and the last one left wins the round",
            ]
        ),
        new(
            "colorCall",
            "Color Call",
            true,
            ["45s", "Runner"],
            [
                "Stand on a tile of the called kind before the others drop",
                "From the third call some are tricks: Follow the Picture, Follow the Name or Anything But",
                "Calls come quicker each time, and anyone off a called tile is out",
            ]
        ),
        new(
            "coinRush",
            "Coin Rush",
            true,
            ["45s", "Runner"],
            [
                "Grab coins as they appear, gold ones pay 3",
                "Dash into a rival to knock some of their coins loose for anyone to take",
            ]
        ),
        new(
            "steadyHand",
            "Steady Hand",
            true,
            ["28s", "Pointer"],
            [
                "Keep your pointer inside the gliding ring to score",
                "Staying in for 2s doubles your points and 5s triples them, while the ring speeds up and shrinks",
            ]
        ),
        new(
            "quickDraw",
            "Quick Draw",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Click the moment the light turns green, the three fastest score",
                "Click too soon and you sit the round out",
            ]
        ),
        new(
            "memoryLights",
            "Memory Lights",
            true,
            ["1m", "Pointer"],
            [
                "Watch the pads light up, then click them back in the same order",
                "Each round adds a light, and a wrong pad puts you out",
            ]
        ),
        new(
            "oddOneOut",
            "Odd One Out",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Click the one shape that differs, first in shape, then in shade, then in turn",
                "The first three to find it score, and a wrong click locks you for a second",
            ]
        ),
        new(
            "gemHeist",
            "Gem Heist",
            true,
            ["45s", "Runner"],
            [
                "Carry the gem to your own pad to score, it slows you down",
                "Dash into the carrier to steal it",
            ]
        ),
        new(
            "treasureDig",
            "Treasure Dig",
            true,
            ["45s", "Runner"],
            [
                "Stand on a tile to dig the one outlined, and an empty hole shows how many tiles away the nearest treasure is",
                "Every treasure found scores 1, and another hides at once",
            ]
        ),
        new(
            "statues",
            "Statues",
            true,
            ["1m", "Runner"],
            [
                "Run for the finish on the right while the music plays, freeze when it stops",
                "Moving while it is quiet sends you back to the start",
            ]
        ),
        new(
            "wordTrap",
            "Word Trap",
            true,
            ["10 Rounds", "Pointer"],
            [
                "Click the shape you see or the shape the word says, as the task above asks",
                "The first three right answers score, and a wrong one sits the round out",
            ]
        ),
        new(
            "blindStop",
            "Blind Stop",
            true,
            ["6 Rounds", "Pointer"],
            [
                "Click the moment the ball reaches the flag, it rolls on hidden in the fog",
                "Every pointer is hidden, yours too, and the three closest score, early or late",
            ]
        ),
        new(
            "cupShuffle",
            "Cup Shuffle",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Watch which cup hides the ball while they shuffle, then click it",
                "Four cups grow to six, and from the second round two swaps run at once, faster every time",
                "A right guess scores 2, and the first right guess 1 more",
            ]
        ),
        new(
            "towerStack",
            "Tower Stack",
            true,
            ["40s", "Pointer"],
            [
                "Click to drop your sliding block onto your tower",
                "Whatever hangs over the edge is cut off, so the tower narrows",
                "Land it dead centre for a perfect that keeps its width",
                "Miss your tower and you are out, the tallest one wins",
            ]
        ),
        new(
            "spinJump",
            "Spin Jump",
            true,
            ["50s", "Pointer"],
            [
                "Click to jump the red bars, and stay down under the blue one, in a new order every game",
                "Amber means the bars are about to stop and turn back, the arrows show the new way",
                "Hearts float in over whoever has the fewest lives, jump to catch one",
                "Three hits and you are out, and the most lives left wins",
            ]
        ),
        new(
            "slalom",
            "Slalom",
            true,
            ["45s", "Runner"],
            [
                "Slide left and right to ski through the gates as they rush toward you",
                "Gates come quicker and narrower toward the finish, and the ones with arrows swing from side to side",
                "The bright trees with a padded trunk knock you dizzy, the most gates wins",
            ]
        ),
        new(
            "loneWolf",
            "Lone Wolf",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Pick one prize each round, everyone's picks show at the reveal",
                "A prize nobody else picked is yours, a shared one pays nobody",
                "The last round pays double",
            ]
        ),
        new(
            "pairUp",
            "Pair Up",
            true,
            ["60s", "Pointer"],
            [
                "Flip two cards at a time, a matching pair is yours",
                "Everyone plays the same deck, so remember what the others turned",
            ]
        ),
        new(
            "lapDash",
            "Lap Dash",
            true,
            ["50s", "Runner"],
            [
                "Your runner never stops, steer it round one of three racetracks",
                "Stay close behind a rival or hit a pad for speed",
                "Boxes give oil, a turbo or a shield, right click uses it",
                "The most laps wins",
            ]
        ),
        new(
            "blendIn",
            "Blend In",
            true,
            ["1m", "Runner"],
            [
                "Everyone is a plain grey walker in a crowd of look-alikes, only a ring on your own screen shows which is you",
                "Walk onto a lit star to score, the bots walk the same way and take nothing",
                "Right click dashes to tackle: a rival pays 2, a bot costs 1 and shows everyone who you are",
            ]
        ),
        new(
            "jaywalk",
            "Jaywalk",
            true,
            ["45s", "Runner"],
            [
                "Cross six lanes of traffic to the far kerb, then back again, every crossing scores",
                "A car knocks you back to the kerb you left and stuns you for a moment",
                "Right click dashes through a gap, and the cars speed up as the game goes",
            ]
        ),
        new(
            "wallBall",
            "Wall Ball",
            true,
            ["1m", "Pointer"],
            [
                "Everyone guards a goal on one side, your pointer slides your paddle along it",
                "A ball that gets past costs a life, three and your goal is boarded up",
                "Where the ball hits your paddle steers it, and paddles shrink after 15s",
            ]
        ),
        new(
            "slideShot",
            "Slide Shot",
            true,
            ["8 Rounds", "Pointer"],
            [
                "Point where your puck should stop, then everyone's pucks slide at once",
                "Pucks knock each other away, and the three closest to the target score 3, 2 and 1",
            ]
        ),
        new(
            "sketchIt",
            "Sketch It",
            true,
            ["9 Rounds", "Pointer"],
            [
                "A drawing shows for 2s, then everyone redraws it from memory in one line",
                "Click to put your pen down and click again to finish, within 8s",
                "The closer your line to the original the higher your percent, and percents are your points",
                "Nobody sees a rival's drawing before the reveal",
            ]
        ),
        new(
            "caveFlight",
            "Cave Flight",
            true,
            ["3 Rounds", "Pointer"],
            [
                "Click to flap through the same cave as everyone else, touch the rock and you are out",
                "The cave narrows, bends and speeds up, and every round starts harder",
                "Outlast your rivals for a point each, they fly right behind you and never block you",
            ]
        ),
        new(
            "thinIce",
            "Thin Ice",
            true,
            ["3 Rounds", "Runner"],
            [
                "You never stop gliding, and every tile you cross cracks, then opens",
                "Right click leaps over open water or shoves a rival in",
                "Each rival you outlast scores a point",
            ]
        ),
        new(
            "beatDrop",
            "Beat Drop",
            true,
            ["50s", "Pointer"],
            [
                "Click anywhere exactly as each note rolls into the ring, Perfect pays 2 and Good pays 1",
                "Everyone plays every note, and ten hits in a row double every point until you miss",
                "A click off the beat ends your combo and costs a point, so never spam",
            ]
        ),
        new(
            "pipeRush",
            "Pipe Rush",
            true,
            ["4 Rounds", "Pointer"],
            [
                "Everyone gets the same board of twisted pipes, bigger every round",
                "Click a pipe to turn it a quarter, and lead the water from the left to the drain on the right",
                "The first three across score 3, 2 and 1, and the tanks show how far everyone is",
            ]
        ),
        new(
            "sheepdog",
            "Sheepdog",
            true,
            ["50s", "Runner"],
            [
                "Sheep run from your dog, so get behind them",
                "Every sheep in your own pen is a point, the black one is 3",
                "Right click barks and sends every sheep nearby running",
                "Scared sheep bunch up, so drive a few home together",
            ]
        ),
        new(
            "fairShare",
            "Fair Share",
            true,
            ["8 Rounds", "Pointer"],
            [
                "One click cuts the treat straight through the pin, towards your pointer, and there is no second try",
                "Make both halves as equal as you can by eye within 7s, the three closest score 3, 2 and 1",
                "Nobody sees a rival's cut before the reveal, where the best one opens the treat",
            ]
        ),
        new(
            "foodFight",
            "Food Fight",
            true,
            ["45s", "Runner"],
            [
                "Right click throws a pie the way you run",
                "A hit is a point, 2 from far away, and tables stop pies",
                "Grab the cake and your next throw splashes everyone near",
            ]
        ),
        new(
            "fruitSlice",
            "Fruit Slice",
            true,
            ["65s", "Pointer"],
            [
                "Swipe your mouse quickly through the fruit to slice it, no clicking, and everyone slices their own",
                "From the third fruit in one swipe each counts 2, and the small golden one pays 5",
                "A bomb costs 3 points and blunts your blade for a second",
            ]
        ),
        new(
            "goldenGoal",
            "Golden Goal",
            true,
            ["3 Halves", "Runner"],
            [
                "Run into the ball to kick it, right click dashes to shoot or to shove a rival away",
                "A goal scores 1 for everyone in your team and 2 for the last of you to touch the ball",
                "Goals in the last 5s count double, and every half draws new teams",
            ]
        ),
        new(
            "hoops",
            "Hoops",
            true,
            ["45s", "Pointer"],
            [
                "Click to shoot toward your pointer, harder the further away it is",
                "A basket scores 2, or 3 from behind the line, and sends you to the next spot",
                "Three misses send you on too",
                "The hoop slides up and down in the last 15s",
            ]
        ),
        new(
            "shortFuse",
            "Short Fuse",
            true,
            ["1m", "Runner"],
            [
                "Right click drops a bomb on your cell, it goes off after 2s and nobody walks through it",
                "A blast runs along the lanes, breaks the first crate it meets and sets off other bombs",
                "Blasts reach one cell further every 10s",
                "Getting caught costs a life, by your own bomb too, and three put you out",
            ]
        ),
        new(
            "chainReaction",
            "Chain Reaction",
            true,
            ["5 Rounds", "Pointer"],
            [
                "One click a round lights a firework, and every lantern it touches goes up as another in your colour",
                "Each lantern your chain sets off scores a point, and whoever reaches one first keeps it",
                "Click early for a full sky, or wait until the lanterns drift together",
            ]
        ),
        new(
            "glassBridge",
            "Glass Bridge",
            true,
            ["3 Rounds", "Runner"],
            [
                "Only one pane in each step holds, and the first to find it scores a point",
                "A wrong pane shatters and sends you back to the start, but now everyone knows",
                "Right click dashes into a rival and shoves them onto glass nobody tried",
                "The first three across score 3, 2 and 1",
            ]
        ),
        new(
            "orderUp",
            "Order Up",
            true,
            ["45s", "Pointer"],
            [
                "Click the fillings your ticket shows from the bottom up, each right one scores a point",
                "The last one serves the burger and the next order is up at once, growing from 3 fillings to 7",
                "A burger without a wrong tray pays a tip, 1 for the first, then 2, then 3 for each one in a row",
                "A wrong tray stops your hands for 0.8s, and the trays change places after every third burger",
            ]
        ),
        new(
            "headCount",
            "Head Count",
            true,
            ["4 Rounds", "Pointer"],
            [
                "Ducks, frogs and mice walk by, and you count only what it asks for, hats in the last round",
                "Then pick your number within 6s, and click another to change your mind",
                "An exact count pays 5 points, one less for each you are off",
            ]
        ),
        new(
            "treasureTrail",
            "Treasure Trail",
            false,
            ["2 to 10 Players", "3 Boards"],
            [
                "Cursor Party's mini games with a board between them, on one of three maps the host picks",
                "You take turns, best placed first: click to roll, then pick a direction at every fork until your steps run out",
                "Walk over gems to take them, the most wins, while gifts, stars and Roll Again only count where you stop",
                "Stars buy items in the shop on your go, one to use before each roll, to move, gather, guard, hurt or rob",
                "Everyone has 5 hearts, and losing the last only sends you back to the start",
                "Mind the ghost, and point at anything to read what it does",
            ]
        ),
    ];

    // Id And Title Of Every Mini Game, In Lineup Order
    public static IEnumerable<(string Id, string Title)> MiniGames =>
        s_games.Where(game => game.Mini).Select(game => (game.Id, game.Title));

    private string? _picked = s_games[0].Id;

    [Inject]
    public required Party Party { get; set; }

    [Inject]
    public required IJSRuntime JavaScript { get; set; }

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    private Game Picked => s_games.FirstOrDefault(game => game.Id == _picked) ?? s_games[0];

    private async Task PracticeAsync()
    {
        MudDialog.Close();
        await Party.PracticeAsync(JavaScript, Picked.Id);
    }

    // A Mini Game Sits Indented Under Cursor Party
    private sealed record Game(string Id, string Title, bool Mini, string[] Facts, string[] Lines);
}

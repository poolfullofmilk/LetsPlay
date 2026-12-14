using Microsoft.AspNetCore.Components;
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
            ["2 to 10 Players", "8, 16 or 37 Mini Games"],
            [
                "A party of 8, 16 or all 37 mini games, each paying a star for every player you beat, the last one double",
                "Everyone takes turns to pick one of two, then all click when ready and it counts 3 2 1 Go",
                "In runner games your mouse steers and right click dashes, Escape frees it in any game",
                "In pointer games your mouse is your pointer and left clicks count",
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
            ["8 Rounds", "Pointer"],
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
            ["40s", "Pointer"],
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
            ["6 Rounds", "Pointer"],
            [
                "Watch which cup hides the ball while they shuffle, then click it",
                "Four cups grow to six, and from the third round two swaps run at once",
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
                "Click to jump the red bars, and stay down under the blue one",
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
                "Gates come quicker and narrower toward the finish",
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
            ["5 Rounds", "Pointer"],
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
                "Click anywhere exactly as a ring meets its pad, Perfect pays 2 and Good pays 1",
                "Ten hits in a row double every point until you miss",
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
            "treasureTrail",
            "Treasure Trail",
            false,
            ["2 to 10 Players", "3 Boards"],
            [
                "Cursor Party's mini games with a board between them, on one of three maps the host picks",
                "You take turns, best placed first: click to roll, then pick a direction at every fork until your steps run out",
                "Walk over gems to take them, the most wins, while gifts, stars and Roll Again only count where you stop",
                "Play items before you roll, mind the ghost and the map, and point at anything to read what it does",
            ]
        ),
    ];

    private string? _picked = s_games[0].Id;

    [CascadingParameter]
    public required IMudDialogInstance MudDialog { get; set; }

    private Game Picked => s_games.FirstOrDefault(game => game.Id == _picked) ?? s_games[0];

    // A Mini Game Sits Indented Under Cursor Party
    private sealed record Game(string Id, string Title, bool Mini, string[] Facts, string[] Lines);
}

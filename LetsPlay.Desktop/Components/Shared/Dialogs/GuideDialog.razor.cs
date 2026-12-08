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
            ["2 to 10 Players", "6 or 12 Mini Games"],
            [
                "A party of mini games, 6 when Short and 12 when Long, each paying a point for every player you beat",
                "Before each one the last placed player picks one of two, and the last one counts double",
                "In runner games click the board to capture your mouse: it steers your runner, right click dashes and Escape lets go",
                "In pointer games your mouse is your pointer and left clicks count",
            ]
        ),
        new(
            "targetRush",
            "Target Rush",
            true,
            ["45 s", "Pointer"],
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
            ["60 s", "Runner"],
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
            ["90 s", "Runner"],
            [
                "Race through a fresh maze to the finish on the right",
                "Walls stun you for a moment, and a sweeping bar sends you back to your last checkpoint",
                "The first finish leaves everyone else 20 s",
            ]
        ),
        new(
            "kingOfTheHill",
            "King Of The Hill",
            true,
            ["45 s", "Runner"],
            [
                "Stay on the wandering hill to score, its points shared by everyone on it",
                "Right click dashes to shove rivals off, and from 6 players there are two hills",
            ]
        ),
        new(
            "paintGrab",
            "Paint Grab",
            true,
            ["45 s", "Runner"],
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
            ["45 s", "Runner"],
            [
                "Dodge the meteors, a red shadow shows where each one lands",
                "A hit stuns you for a moment, and the fewest hits wins",
            ]
        ),
        new(
            "lightTrails",
            "Light Trails",
            true,
            ["3 Rounds", "Runner"],
            [
                "Your runner leaves a trail, and running into any trail, yours included, puts you out",
                "A point for every cell you mark, 20 more for the last one standing",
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
            ["45 s", "Runner"],
            [
                "When the music stops chairs appear, but not enough for everyone",
                "Grab one before they are gone, or you are out until the next round",
                "Outlasting rivals scores, and the last one left wins the round",
            ]
        ),
        new(
            "colorCall",
            "Color Call",
            true,
            ["45 s", "Runner"],
            [
                "Stand on a tile of the called kind before the others drop",
                "Calls come quicker each time, and anyone off a called tile is out",
            ]
        ),
        new(
            "coinRush",
            "Coin Rush",
            true,
            ["45 s", "Runner"],
            [
                "Grab coins as they appear, gold ones pay 3",
                "Dash into a rival to knock some of their coins loose for anyone to take",
            ]
        ),
        new(
            "steadyHand",
            "Steady Hand",
            true,
            ["40 s", "Pointer"],
            [
                "Keep your pointer inside the gliding ring to score",
                "Staying in for 2 s doubles your points and 5 s triples them, while the ring speeds up and shrinks",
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
            ["60 s", "Pointer"],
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
            ["45 s", "Runner"],
            [
                "Carry the gem to your own pad to score, it slows you down",
                "Dash into the carrier to steal it",
            ]
        ),
        new(
            "treasureDig",
            "Treasure Dig",
            true,
            ["45 s", "Runner"],
            [
                "Stand on a tile to dig it, and an empty hole shows how many tiles away the nearest treasure is",
                "Every treasure found scores 1, and another hides at once",
            ]
        ),
        new(
            "statues",
            "Statues",
            true,
            ["60 s", "Runner"],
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
                "The three closest score, early or late",
            ]
        ),
        new(
            "cupShuffle",
            "Cup Shuffle",
            true,
            ["6 Rounds", "Pointer"],
            [
                "Watch which cup hides the ball while they shuffle, then click it",
                "A right guess scores 2, and the first right guess 1 more",
            ]
        ),
        new(
            "whosDriving",
            "Who's Driving",
            false,
            ["3 to 10 Players", "One Shared Cursor"],
            [
                "Everyone steers one cursor in short secret turns, to touch 4 landmarks in order",
                "One player, two from 7, is the Saboteur and wants the route to fail without being caught",
                "Afterwards everyone claims the legs they drove, talks it over and votes on who it was",
                "A done route pays the honest players, a failed route or a Saboteur not caught pays the Saboteur",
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

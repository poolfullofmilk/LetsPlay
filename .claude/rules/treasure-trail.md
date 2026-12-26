---
paths:
  - "LetsPlay.Desktop/Scripts/Games/TreasureTrail/**"
  - "LetsPlay.Desktop/Scripts/Games/Toy/*Isle.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/*Life.ts"
  - "LetsPlay.Desktop/Scripts/Games/Toy/Trail*.ts"
  - "Tests/Games/TreasureTrail.ts"
  - "Tests/Games/TreasureTrailDuels.ts"
  - "Tests/Games/TreasureTrailPanels.ts"
---

# Treasure Trail

The party around it: `games.md`, Cursor Party. Spaces, items, events and tricks are data in the code.

## Boards

- Each board is one file in `Boards`. It comes or goes with that file, its line in `Map.ts` and its Guide picture.
- A board never changes and every page holds it (`boards`), so only its id travels.
- Every board is a net of roads, never one long road: a junction for every 6 spaces at least, 5 plain spaces in a row at most, spaces about 100 px apart, wider on a small board (`spacing`), as closer read as too many dots to the owner.
- No board mirrors itself (the owner): flipped or turned round, under half its spaces land on another. Each has its own outline, a dense corner, an open one and a short cut against a long way round.
- Only a trail has pale dots under round spaces, so nothing else reads as a way to walk.
- A board's drawing comes from a fixed seed, its special spaces from the party's seed, near the spots it likes (`homes`), so it makes sense and still differs.
- A space is told apart by its picture as well as its colour.
- `suits` in `Map.ts` says for how many players a board is best, and the lobby's list shows the smallest first.
- The smallest board that fits is chosen by itself (`mapFor`) and follows as players come and go, which starts no game and takes back nobody's Ready. A board the host picked by hand (`party.map`) stays while it has room for everybody, also under the next host.
- Cloud Castle takes 6 players at most (`roomFor`): with more its chest may find no free space and the key may lie on the rainbow. The lobby greys it with the reason, and a party that outgrows it plays the suggested board. Somebody who joins a running game as the seventh plays there all the same.
- A board's still parts are graded brighter, while `moving`, the trick and the events show their colours as written.
- The land is drawn wider all round than the board, or the blur fades it out at the edge.

## Life

- The owner wants a map alive, `typical game-like`: about ten things move by themselves, small ones often, large ones seldom, one crossing at a time. The rest stays on its spot, and all of it lies under spaces, pawns and words.
- What stands more than twice on a map differs in size, tint and side, never two alike side by side (the owner).
- Life follows from `now` and the turn alone. `Stir` is what a map hears of a turn: the push through the trees (`lean`), how glad a place is after a gem or an event (`joy`), the time since a pawn passed (`since`) and whose go to look at (`look`).
- Loose trees only lean, with `gustAt` as the one wind of both looks. The painting keeps them in one sheet (`paintWoods`) drawn over the still layer, so there a tree close behind one of the `landmarks` belongs to that layer and stands.
- The models of a board are the `toy` of its spec: `toy.md`, Maps. `life` lies under the spaces, so no smoke may rise beneath one, `space` is its plain space by region (`step` one on a bridge), `mood` a light of its own (a night board, whose lamps come with the rounds because its dusk never changes), and a trick in `Tricks.ts` first asks the map's `Life` file for its toys (`drawMonorail`). A board without `toy` is a toy of its painting, whose trees stand still.
- What carried a pawn goes on without it for 1.2 s (`past` of the `Rider` in `Tricks.ts`): the ferry sails back to its pier of the round, the train drives out of the station, and the line's own train stays away for the rest of its lap, or it would stand in the middle of the line in the next picture.
- A moving thing takes the land's colours from `day`, as those of `terrain` are too dark beside the brighter still layer.
- A space sinks under a step by its layer drawn once more, moved, under a small clip (`drawSteps`), never by the canvas copied onto itself: that is 14 MiB a space at 2560 x 1440. It comes before anything that lies on a space. The spaces of a trick that sinks lie on a small layer of their own (`spaces that sink`), asked for in every picture, and go under with the trick's clock: a new key of the layer would come 0.1 to 0.5 s late.
- The rounds go from day over a pink hour to a blue night (`drawEvening`): one wash that multiplies, as a colour laid over the map turns it grey. Lamps add their light to it (`lighter`), or a glowing thing such as the lava turns brown.

## Turns

- After every mini game each player has one go, in the order they placed. Tied players take turns (`lastOrder`).
- Shops open only on shop spaces (the owner), as a pawn walks onto or over one with room in the bag and stars for something.
- Stars are money and tie breaker, treasures win (the owner). Stars are scarce (the owner): a mini game pays a third of Cursor Party's (`trailShare`).
- The road asks for a direction at every split, so a big roll is never wasted (the owner). Time out walks by `bestWay`.
- Gems are taken in passing and the walk goes on. Gifts, stars, Roll Again, healing, traps, mines and portals count only where the last step ends.
- A rival's Banana Peel ends the walk in passing, so `roadsFor` makes its space a dead end and no way is offered past it.
- Two more gems than players, ten and one for every 6 spaces at most (`gemsFor`): one a player left too many empty handed, 8 on Cloud Castle covered its special spaces. A gem never lies on a fork: the pawn waiting there for a direction read as stopping for it.
- Gems, coins, the key and the chest lie in the one ring of light (`lure`), as amber on wood and sand was lost among the houses. No chest stands about as scenery beside a road.
- A new gem lands off the path being walked, far from the leader, and only while the board holds fewer than its count.
- Hearts: everyone has 5. At 0 a pawn wakes at the start with 5 again, its items and stars, but a treasure falls where it stood (the owner).
- Thunderstorm hits every rival for 2, so two hits knock most players out (the owner).
- Star Trail is never sold, it would pay for itself. Nor is Star Grab.
- Nothing on a map punishes (the owner): no space, event or weather takes anything, only the ghost and rivals do. Events are kind to everyone and shown a round ahead.
- The start lane is one way and safe: nobody there is hurt, hunted or hurts others (`isSafe`).

## Items

- An item is its line in `prices`, its texts and glyph in `Items.ts`, its card's picture in `Pictures.ts`, its rule in `play` and its sound. One that would do nothing says why (`idleOf`), which greys its card and keeps bots from playing it.
- Every item used leaves one `Use` in `turn.uses` for its show, and everybody it moves a `Jump`. The rules change at once, so hearts, numbers and words wait for the times in them (`lands`, `struck.at`, `jump.at`).
- A show is one entry a use: one's own items in `Shows.ts`, what hits a rival in `Strikes.ts`, what lies on a space or stays on a pawn in `Worn.ts`. It is brightest in its first quarter and nothing of it covers who was hit.
- What has a shape in a show, a duel or a find is a model in the table of `Toy/TrailProps.ts`, asked for with the `drawStill` of that file under its name (`prop rocket`, `duel cabin #ffb02a`, `trap #3f8cff 3`): a key without a model falls to Theme's. The painting under it stays for a PC without WebGL2. Light, smoke, sparks, arrows and words stay flat.
- A stage of a model is a number from 0 to 5 at the end of its key, never a running number: a trap shuts and a chest opens in six pictures.
- A long thing that bends (the rope, the thief's arm) is short pieces along its line (`drawAlong`), a sling's band one piece stretched.
- The map is drawn from `asShown`, which holds shields, mirrors, traps and marks back until their show brings them. Where a pawn is comes from `pawnOf`, its space in the rules is already the one after the show.
- A show never makes anyone wait: after an item without a victim its player rolls after `soonFor` while the show runs on. An attack takes until `struckFor` after its last hit, a Mystery Box `showFor` until the item it became starts.
- Shield and mirror both stop the Bowling Ball there. A mirrored hit never reaches a user who is in the start lane by then.
- Cannon, UFO and Balloon drop on plain empty spaces off every trick's trail. A small board has few of them, so `farSteps` becomes as far as there is room.
- In an Earthquake a gem keeps off its own old space alone (`shakeGems`), as a small full board has no other free ones left.

## Duels

- Whoever walks onto or over a rival duels them: the walk stops there and goes on afterwards, as at a shop. One a round at most, none in the start lane or with someone Away (`rivalOn`). The winner gets 3 stars of the loser's and the chest's key.
- A kind is its file in `Duels` and its line in `kinds`: which click counts (`takes`), who has won (`winner`), when a bot clicks (`wants`), its scene and its sounds. Its stage of models is its line in `stages` of `Toy/Places/DuelStages.ts`, laid out in the pixels of `paint`, which stays for a PC without WebGL2. `Duel.ts` holds what all share: frame, countdown, ending, stars.
- Kinds come out of a bag (`treasure.duels`), so all six come up and never the same twice in a row.
- A duel is its seed and the times of the clicks, nothing else. So a page judges its own click in the same frame (`seenBy`, `duelSound`), and the host comes to the same with the time the click was seen.
- What nobody may know yet (the bells, the size a balloon bursts at) stands in `hidden`, which `shownOf` empties, and moves to `told` `lead` before it counts.
- Your rival's side is drawn `lead` late, so their clicks are there before they show and nothing jumps back.
- The host waits `grace` before it judges, for clicks on their way. The next go begins `shownFor` after the end while the card stays on: long enough that a click meant for the duel never rolls or leaves a shop.
- The map under a duel is one kept picture, drawn `paces.word` ahead, or a half-finished word or flight stands still in it. A practice duel of the next kind is drawn under the map as a board opens (`rehearseDuel`), whole and with its three endings, because the graphics card builds much on the first and second use: a duel's second frame took 90 ms. In the worker it runs through in one go (`isFinding`), so all its toys are there before a duel begins. It, a made-up go and the card itself are drawn in `withLight(null, ...)`, or the map's lamps go out for a second and the sea mirrors the card's clouds.
- Winner and loser go from the pose of their last frame into the ending (`turned`, 200 ms), and what a duel moves (the plank's zone, the pump's handle) fades or slides to its new place.
- The countdown stands in the middle of the card, or at a kind's `countAt` where it would hide the fighters.
- A new kind is over within 8 s, needs the click alone and is measured with bots: with four players 7 duels of 6.5 s come up in 15 rounds, 3.2 s a board.

## Clicks And Stalls

- Only whose go it is has a pointer and nobody else's click counts. A click counts by when it was seen, so the host waits for ones on their way (`pickGrace`).
- Nobody stalls: someone Away or watching is rolled for at once, uses no item and walks by `bestWay`, a leaver's go passes on.
- A leaver loses the duel they are in, its stars too. After that their pawn stays, faded, neither hurt nor robbed, count kept. The same install back keeps both, a newcomer in the seat neither.
- A newcomer in the seat also ends every show the leaver is in (`forget`), as a show without its pawn breaks the picture on every page.
- An item whose last possible rival left before one was picked stays in the bag and the go carries on at once.

## Shown

- Everything explains itself on hover, on every page and whoever's go it is (`tipOf`), and the first round says so.
- Every pawn wears its name under it (the owner), yours `You`.
- The board's UI is `Panels.ts`, its small pictures are in `Emblems.ts`. The mini games keep their own top bar.
- Numbers, hearts and items on a plate change when their show brings them, what is bought at the click. A new way to win or lose something goes into `changesOf`, or the plate tells it too early: the test plays 400 boards and compares.
- Cards lie where `cardsOf` in `Turn.ts` says, because the host judges the click. One up to 48 px beside them rolls nothing, it was meant for a card.
- A card takes no click while it is dealt (`paces.deal`), or a double click on an item picks the rival who lands under the pointer and a stray one shuts a shop unseen. The first cards of a go take one at once, as its die does.
- An item's card under the pointer unfolds and tells its long text itself, so no tip shows for cards.
- A card's paper is a still, its picture, icon, marker, emblems and price lie over it in the frame (`dressCard`), then its words, so a picture is the model its show uses and stands ready before the item is played.
- A name too long for its plate or its place on the map ends in an initial (`shortened`: `Christopher W.`), as three dots read as a fault.
- Words over the map lie over shows and plates, under the bars and cards. Each keeps the first free row above its pawn, or below it, for its whole life: a rival, a rival's name, the waiting die and the spaces its walker still crosses with its number are not free (`drawWords`).
- The waiting die and its button lie on the map, under lifted pawns and shows (`drawDice`). Read, the die goes up into the ribbon.
- A dark tone of a player's colour comes from `shadeOf` in `Theme.ts`, as yellow mixed with black turns olive.
- A ghost on the space of a pawn stands 36 px beside it, or it hides who is there.
- At a fork the arrows lie under the pawn that picks, and its name (`drawNames`) and its number of steps (`stepsAt`) slide (`slideTo`) to the first spot no arrow covers. A walker's own name keeps off that number too. A name whose pawn leaps over 200 px (knocked out, a portal) shrinks and comes back with it instead of sliding there.
- What a pointer moves (a card, an arrow, the way under it) goes by `smooth(glideOf(...))`: `ease` is at six tenths in its first picture, so a pointer that only passes made it flash.
- Cards, news and the band of `Your Turn` note themselves as unlit (`noteThing` with -9), or lava, lamps and bangs shine on them.
- A board's `die` lies below the cards, from y 420 on so that an opened one stays clear of it (tested for the row, from y 332), and 100 px off every space, for the button under it (tested).
- Nothing of the UI holds up a click: `Your Turn` sweeps by while the die already takes one.
- A made-up go is drawn under the map in the first two frames of a page's first board (`rehearseGo`), or the graphics card builds its first cards and die 250 ms long on a new profile. In the worker it also asks for the picture and the props of every item, the merchant, the chest, the key and the news' emblems, or each one's first use stands painted for some frames: a new item's own props go into that list, what it wears of its player's colour into `inColour`, which `keepBags` asks for as soon as somebody holds it.
- No tip shows under the news, nor after a click on a card until the pointer moves, or it hides the show.
- A card opens once the pointer has rested on something for 160 ms (`opened` in `Panels.ts`), or a pointer that runs across the spaces flashes one after the other, and under a resting pointer only while nobody walks, or every pawn that passes flashes one for two pictures (tested).
- The view holds the whole board state, nothing secret. Of a turn's moves, jumps and uses only the current go's and the recent ones travel (`shownOf`), since a list is sent whole when it grows.
- Standings, podium and the awards that read them rank by treasures, then stars.

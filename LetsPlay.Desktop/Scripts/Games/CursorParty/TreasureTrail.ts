// Treasure Trail: Cursor Party's Mini Games With A Board Between Them, Most Treasures Wins
import { partyOf } from "./CursorParty.ts";

// From 2 Players To 10, A Go Takes 5 S
export default partyOf({ id: "treasureTrail", title: "Treasure Trail", board: true, minutes: ["10 to 17m", "21 to 35m", "62 to 102m"] });

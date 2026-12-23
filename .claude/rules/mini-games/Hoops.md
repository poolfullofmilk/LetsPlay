---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/Hoops.ts"
  - "Tests/Games/Hoops.ts"
---

# Hoops (45 s, `point`)

- Everyone throws at one hoop from the same list of spots (`spotsOf`, x 240 to 1250, each 160 px at least from the one before). A basket sends you on to the next, and so do three misses, so nobody is stuck at a hard one; the balls left there lie under your feet.
- The ball leaves toward the pointer at 2.4 times its distance a second, 2000 px/s at most, and falls at 1500 px/s². Dots show the first 0.5 s of the arc on your own page and a faint cross where you aimed your last miss from there. One ball at a time: the next is ready 0.2 s after a basket, or once the last has hit the floor or left the board, 0.6 s after the throw at the earliest.
- A throw's whole flight is worked out the moment it leaves, 120 steps a second in sums and a square root alone (`flightOf`), so the view holds only where from, how fast and when, and every page draws the same ball, bounces and basket. It bounces off the ring's two edges and the backboard and never goes up through the net. A basket drops through the ring from above and pays 2 as it does, or 3 from behind the three point line (x under 700).
- About one spot in five is a money spot (`goldsOf`), from the seed and the same for everyone, never two in a row and only where a basket pays 2: the ball is golden with a 3 on it, the ring under your feet golden too, and a basket pays 3.
- In the last 15 s the hoop slides 90 px up and down every 5 s, its height from the clock alone (`ringAt`), and a notice tells whoever plays.
- A click counts at the moment it was seen, up to 40 ms before a ball is ready too, since a page's clock may run that little ahead. Your own ball leaves at your click (`yourThrow`), and the few ms the host's time differs are made up on its way. Throws seen before 45 s count, so the game ends once the last ball is down, up to about 4 s later.
- Every pointer is hidden. Rivals stand faint behind you on a spot you share, each ball with its thrower's shape on it, yours full. Away players throw nothing and nobody waits for them. Ranked by points. Nothing but Net: the most baskets touching neither ring nor board, 2 at least.
- The place: a street court at dusk: a brick wall with a painted ball rising as a sun over hills and a cat on top, a chain link fence, roofs with water towers whose windows light up one by one, a street lamp that flickers on after Go, hopscotch, a 3 and a 2 in chalk on the asphalt, the three point line and the key painted, a radio by the fence, and a net that bulges and swings as a ball drops through.

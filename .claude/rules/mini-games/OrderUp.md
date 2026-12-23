---
paths:
  - "LetsPlay.Desktop/Scripts/Games/MiniGames/OrderUp.ts"
  - "Tests/Games/OrderUp.ts"
---

# Order Up (45 s, `point`)

- Everyone gets the same run of orders from the seed, 3 fillings at first and one more every second order up to 7, each with a patty and about half of them with the same one twice running. The first shows 600 ms after Go and starts the 45 s, the next always hangs small beside it.
- Eight trays stand along the counter. Click the fillings from the bottom up as your ticket shows, the next one marked and the done ones faded. Each right one scores a point as it lands, the burger you are still on included: everyone stacks the same orders, so paying whole burgers alone would tie most players. A burger without a wrong tray pays a tip on top: 1, then 2, then 3 for every perfect one in a row, coins that hop into a jar by your plate, and a wrong tray starts that over. The last closes the bun and serves it, and the next order is up at once.
- A wrong tray lands nothing and stops your hands for 0.8 s; a click beside the trays is nothing. After every third burger the trays slide to new places over 250 ms, a click meanwhile counting for nothing. Where to comes from the seed and how many you served, so everyone meets the same.
- Clicks count by seen time, up to 150 ms past the end when made before it. `pressed` judges a click alike on the host and on your page, so your burger grows at your click. `secret` holds only your own orders and trays, none while you watch, the view only what lies on each plate. Hidden pointers.
- Everyone else's burger grows on the pass with how many they served; who watches sees the leader's on the big plate.
- Ranked by points; the longest streak without a wrong tray, 10 at least, feeds Employee of the Month.
- The place: a diner on a rainy night, with a neon sign, a smoking grill, stools along the window and your orders hanging from a rail over the steel counter.

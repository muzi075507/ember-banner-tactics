# ember-banner-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/muzi075507/ember-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/muzi075507/ember-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Ember Banner: a four-map turn-based tactics campaign. Command a knight, archer, mage and cleric across a river ford, haunted ruins, the Warchief's stand and the Ember Throne itself.

- **Skills (press S):** Knight Shield Bash stuns, Archer Piercing Shot ignores cover at range 2-4, Mage Ember Nova splashes neighbours, Cleric Radiance heals the whole line. Each has a cooldown.
- **Level-ups:** survivors of each map gain +3 max HP and +1 attack for the rest of the campaign.
- **Terrain matters:** forests and ruins give cover (-3 damage), hills extend a shooter's range, rivers force you over bridges.
- **Real tactics rules:** Dijkstra movement over terrain costs, counterattacks, archers cannot shoot point-blank, mages ignore cover, and the enemy AI focus-fires your weakest unit and seeks cover.
- **Campaign rank:** finish all four maps and earn an S/A/B/C rank by total turns.

## Run it

```sh
python3 -m http.server --directory game
# then open http://localhost:8000
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)</sub>

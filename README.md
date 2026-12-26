# Dragon Dash

An arcade dragon racer that runs in the browser. Dart always points up the screen while the track turns around him. The art, music and sound effects are all generated in code, so there are no image or audio files.

![Dragon Dash title screen and races in four worlds](docs/screenshot.png)

## Play

Open `index.html` in a browser. There is nothing to install. The menu fonts come from Google Fonts, and the game falls back to system fonts offline.

| | Keyboard | Touch |
|---|---|---|
| Turn | A / D or left / right | Left/right pad, or drag |
| Fly, brake | W / S or up / down | Automatic, pull down to brake |
| Boost | Space | Boost |
| Body-check | Shift | Bash |
| Ability | E | Purple button |
| Pause | P or Esc | Pause button |

Bluetooth and USB controllers (Xbox, PlayStation, Nintendo) work for racing and menus: left stick turns, the bottom button boosts, left bashes, top uses the ability, right brakes. Press any button to wake one up. If it is not picked up on the Claude version, use the website.

You can also hold the mouse left or right of Dart to steer. Steering has three levels (Calm, Normal, Quick) in Settings and in the pause menu.

## What's in it

- 25 tracks in five worlds, three laps each, with bosses in later races
- Body-checks, stamina, knockouts and four abilities: Fireball, Flame Shield, Sky Dash and Gust Push
- Rivals with their own racing styles
- XP and stat points, Toasty's Shop, gear and skins
- Eight dragons to buy or earn, free paint colors, and your own dragon name
- A funk soundtrack with a different groove for each world
- Progress saved in the browser with `localStorage`, plus a save code to carry it to another phone or browser

## Change it

Edit the files in `src/`, then rebuild (needs Node 18 or later):

```
npm run build    # writes index.html
npm run check    # checks index.html matches src/
```

`index.html` is generated, so don't edit it by hand. The files in `src/` are joined in name order and share one scope.

| File | What it holds |
|---|---|
| `page.html` | Screens, buttons and CSS |
| `01-config.js` | Flight, boost, bash and camera numbers |
| `02-utils.js` | Maths helpers and the save file |
| `03-data.js` | Tracks, worlds, rivals, abilities, gear, skins and stats |
| `04-track.js` | Turns waypoints into a track, walls and racing line |
| `05-elements.js` | Rings, orbs, scales and hazards |
| `06-dragon.js`, `07-pilots.js` | Flight physics, steering feel and rival AI |
| `08-input.js`, `08b-controller.js` | Keyboard, mouse, touch and controllers |
| `09-fx.js`, `09b-sound.js` | Particles, sound effects and music |
| `10-camera.js` to `13-hud.js` | Camera, drawing and HUD |
| `14-race.js`, `15-game.js` | Race rules, combat, rewards and screens |

### Accounts and cloud saves

Players can sign in with Google or email, and their progress follows them. It's optional: without a Firebase config, a connection or an account, the game uses the save in the browser.

| File | What it holds |
|---|---|
| `firebase-config.js` | The project's public web config. Loaded as is, so changing it needs no rebuild |
| `firebase/firebase.js` | Firebase setup, sign-in, `saveGame`, `loadGame` and account deletion |
| `firebase/firestore.rules` | Security rules. Publish changes in the Firebase console |
| `firebase.bundle.js` | Generated: the file above plus the Firebase SDK |
| `src/14b-cloud.js` | When to sync, what to do if two devices disagree, and the account screen |

After changing `firebase/firebase.js`, run `npm install` once and then `npm run build:firebase`.

There is no `.env` file on purpose. GitHub Pages serves these files as they are, and a Firebase web config is public anyway. The rules and the authorized domains list are what protect saves. Never commit a service account key.

### Add a dragon

Add an entry to `DRAGONS` in `03-data.js`: shape fields, colors, a `trait` that multiplies flight stats, a price, and optionally a `goal` that unlocks it for free. Add new ones at the end, because save codes store dragons by position.

### Add a track

Add an entry to `TRACKS` in `03-data.js`. Most tracks are a small floor plan, and the track runs around the outline of the `X` cells:

```js
T("Twin Spires", ["X..X", "X..X", "XXXX", ".XX."], 560, 114, 7)
//                 floor plan                    cell size, half width, hazards
```

A one-cell finger or notch becomes a hairpin. Keep the shape in one piece, with no closed holes and no cells touching only at a corner. The campaign assumes five tracks per world.

## Credits

Inspired by the 2010 iPod touch game *Dragon Dash*. This is an unofficial fan project and isn't connected to the original's makers.

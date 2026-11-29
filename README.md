# Letterfolk — Word Hunt

A phone-friendly Boggle-style web app. Solo play works offline; the app can be installed from a browser, and friends can join shared rooms after the free Firebase setup below. Bright animated letter tiles, music and sound effects, a pause button, free round-entry power-ups, coins, and XP progression make each round more lively.

## Run locally

The app uses JavaScript modules and a service worker, so open it through a local web server rather than directly as a file. From this folder, run:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`. For phone testing on the same Wi-Fi, use your computer's local network address in place of `localhost`.

The expanded offline dictionary is an American English list of lowercase alphabetic words of 3–17 letters. It is cached for offline use after the first successful load. Its attribution and license are in `WORDLIST-COPYRIGHT.txt`.

## Publish free with GitHub Pages

Friends do **not** need to download the project or have GitHub accounts to play. Publishing it as a website is the easiest option:

1. Create a GitHub repository and upload/push the contents of this folder to its `main` branch.
2. In the repository, open **Settings → Pages** and choose **GitHub Actions** under **Build and deployment → Source**. Do not enter it in the **Custom domain** box.
3. The included `.github/workflows/pages.yml` publishes the app automatically whenever you push to `main`.
4. After the first successful run, share the Pages URL GitHub provides.
5. To enable friend rooms, follow the Firebase steps below and add the published `username.github.io` domain under **Firebase Authentication → Settings → Authorized domains**.

Players can open the shared link in their phone browser and choose **Add to Home Screen**. They do not need to clone the repository. GitHub Pages only hosts the app; Firebase provides the real-time rooms.

## Online rooms (free Firebase setup)

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/) and add a Web app to it.
2. In **Authentication → Sign-in method**, enable **Anonymous**.
3. In **Firestore Database**, create a database in production mode.
4. Copy the web app settings into `firebase-config.js`.
5. In **Firestore → Rules**, publish the contents of `firestore.rules`.
6. Publish on GitHub Pages using the instructions above, or host this folder on another free static HTTPS host. Share the HTTPS link; friends can open it in a browser and use **Add to Home Screen** to install it.

The Firebase web config is intended to be public. Never put service-account keys or other private credentials in this app. The included room rules allow signed-in players to read room data, room members to update a game, and players to create their own found-word records. For a public competitive launch, add stricter server-side validation and rate limits.

## How to play

- Trace at least three neighboring letters in any direction; diagonals count, each next tile must touch the previous tile, and a tile can only appear once per word.
- Gold 2× and coral 3× cells multiply the word score when used; the violet star adds 3 points. If one word touches both multiplier types, only the higher multiplier applies.
- The game uses a 4 × 4 board and begins with two minutes.
- Each round costs one coin. Choose one free power-up before a round; extra power-ups cost one coin each. Finished rounds earn at least one coin and up to 15 based on score, with a 15-coin wallet cap. Returning players with a zero balance receive one starter coin, and interrupted rounds refund their entry coin.
- Earn XP based on performance; every 120 XP advances your level and gradually strengthens the solo rival.
- Music and tile/word sounds are generated in the browser and can be toggled from the top bar. Solo rounds can be paused; shared rounds keep a common timer.
- The built-in rival gets more capable as your level rises and adapts to your recent results.
- In an online room, the host chooses the free power-up for the room; each player pays their own entry coin.
- When a round ends, the app lists all words from the bundled dictionary that can be traced on the board.

## Notes

The dictionary is much broader than the original compact list, but it is still a spell-checker word list rather than a complete English dictionary. It includes some uncommon valid words. Multiplayer scores are client-submitted; a public competitive launch would need server-side validation and rate limits.

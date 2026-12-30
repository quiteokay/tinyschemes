# Getting TinySchemes into the App Store

What's in here: [your steps](#your-steps), [the listing](#the-listing), [notes for the reviewer](#notes-for-the-reviewer), [privacy and age answers](#privacy-and-age-answers), [Game Center](#game-center), [names](#names).

## Your steps

Only you can do these, they need your Apple and Cloudflare accounts.

1. **Merge the pull request, then publish the website** (`publish.sh`). Merging puts the new game server online, which the app needs for playing with friends. Publishing brings the new privacy page, and lets friends without the app join your tables from the website.
2. **Run it on your iPhone** from Xcode, see [README.md](README.md). Xcode registers `com.tinyschemes.app` with your team when you pick it.
3. **Key for "It's your turn" messages.** On developer.apple.com, under Certificates, Identifiers & Profiles > Keys, make a key with Apple Push Notifications service. You can download it only once. In Cloudflare, open the worker `hc-games` > Settings > Variables and Secrets, and add three secrets:
   - `APNS_KEY`: the whole text of the .p8 file
   - `APNS_KEY_ID`: the key's 10 characters
   - `APNS_TEAM_ID`: your team's 10 characters

   Don't put the key into the repository or into a chat. The repository is public.
4. **App Store Connect:** make a new app (iOS, name TinySchemes, English, bundle ID `com.tinyschemes.app`, any SKU). Fill in the texts below.
5. **Game Center:** add the 6 leaderboards and 6 achievements below, and tick them for the version you submit.
6. **Invite links that open the app:** put your team ID into `ios/apple-app-site-association.example.json`, and save it on the website as `.well-known/apple-app-site-association` (no file ending). The website runs on GitHub Pages, which leaves out folders that start with a dot, so it also needs a file `_config.yml` with the line `include: [".well-known"]`. Until then invites open the website, which works too.
7. **Upload:** in Xcode, Product > Archive, then Distribute App. Try it with TestFlight before you submit, and go through the list below.
8. **Submit**, and keep the game server running while they test. Nothing else has to be switched on for them.

### Try these on a real iPhone

These can't be tried on a simulated one, or need your accounts:

- [ ] Make a Harbor & Hearth table with a friend, close the app when it's their turn, and wait for "It's your turn!"
- [ ] Finish a round of Wing by Wing, and look for the score under Scores > Compare with friends
- [ ] Sound is off when the iPhone is on silent, and your music keeps playing
- [ ] Settings > Sound, table and cards > Card design > Your photo, once with the camera
- [ ] Tap an invite in Messages (after step 6)
- [ ] Report a player, and look for the email at games@tinyschemes.com

## The listing

| Field | Text |
| --- | --- |
| Name | TinySchemes |
| Subtitle | Little games to play together |
| Category | Games: Family, Card |
| Privacy policy | https://tinyschemes.com/app/privacy/ |
| Support address | https://tinyschemes.com/app/privacy/ (it has the email address) |
| Keywords | family,friends,cards,golf,crossword,board,party,puzzle,offline,multiplayer,rummy,spies,trivia |

**Description**

> Ten little games for people who'd like to be in the same room.
>
> Play a hand of Golf with your sister, sail around the islands of Harbor & Hearth with friends who live far away, or fill in a crossword together, everyone in their own color. Some games are over in a minute. Others wait for you for days, and tell you when it's your turn.
>
> Nobody around? Play against Tiny, the ant. That works without internet, too.
>
> • Golf and Shanghai: two card games you learn in two minutes
> • Harbor & Hearth: settle the islands, gather goods and trade
> • Café Spies: one-word clues lead your friends to the hidden spies
> • Crosswords, Spot the Difference, Tram Dash, Wing by Wing and more
>
> No ads, no purchases, no account. Tables are private: only people with your invite or the code can join.
>
> In English, German, Spanish, Chinese and Arabic.

**Screenshots:** App Store Connect wants 1206 × 2622 (iPhone 17 Pro) and 1320 × 2868 (iPhone 17 Pro Max). The check on GitHub makes both, you find them on the branch [ios-pictures](https://github.com/quiteokay/tinyschemes/tree/ios-pictures). Good ones to use: the start screen, Golf, Harbor & Hearth and Wing by Wing.

**Rights:** "Does your app contain third-party content?" Yes. The crosswords by Alex Boisvert are free to use with his name (CC BY 4.0), and the game shows it. The fonts Baloo 2 and Nunito have an open license, which is in the app.

## Notes for the reviewer

Paste this into App Review Information, and leave "Sign-in required" off:

> No account or sign-in is needed.
>
> TO PLAY ALONE (also works in airplane mode): type any name, tap Golf, tap "Play against Tiny", then "Tee off!". Every game except Café Spies can be played alone. Café Spies needs a second person.
>
> TO PLAY WITH SOMEBODY: tap a game, then "Play with friends". The table shows a 4-letter code. On a second iPhone tap "Join with a code", or open the invite link in a browser.
>
> ALL GAMES ARE IN THE APP. No game code is loaded from the internet. Our server only passes moves between players and sends the "It's your turn" notification. It is online during your review.
>
> SAFETY: There is no public lobby and no chat. Tables can only be joined with an invite or a code. During a game, the button with two people at the top opens Report and Hide player. Both are also in Settings > Report or hide a player, with everybody you played with. Player names and the one-word clues in Café Spies go through a word filter on our server. Contact: Settings > Write to us.
>
> DELETING DATA: Settings > Delete everything about me. This works with and without a saved account.
>
> IPHONE FEATURES: start screen, scores and settings are native. Game Center leaderboards and achievements, push notifications for turns, and solo games without internet.

## Privacy and age answers

These are my suggestions. You're the one who confirms them to Apple.

**App Privacy.** Tracking: no. Collected, linked to the player, only for "App Functionality":

| Apple's word | What it is here |
| --- | --- |
| Name | the player name they type |
| Email Address | only if they save an account |
| User ID | the random number that stands for a player |
| Device ID | the address for "It's your turn" messages, if they're on |
| Gameplay Content | open tables, wins |
| Customer Support | feedback and reports |

**Age rating.** Violence, sex, drugs, horror, medical: none. Gambling and simulated gambling: no (the card games have no bets). Contests: Game Center leaderboards let people compare scores, so say infrequent. User-generated content and messaging: there's no chat and nothing is shown to the public, but players see each other's names and one-word clues. If you'd rather be on the safe side, say yes to user-generated content: the app has the filter, Report and Hide player that go with it. Ads: no. Don't choose "Made for Kids".

**Encryption.** The app only uses the encryption that's part of iOS (https).

## Game Center

Add these under Services > Game Center. The IDs have to be exactly like this.

| Leaderboard ID | Name | Sort | Score |
| --- | --- | --- | --- |
| `golf.best` | Golf | low to high | integer |
| `shanghai.best` | Shanghai | low to high | integer |
| `flap.best` | Wing by Wing | high to low | integer |
| `stack.best` | Sachertorte Stack | high to low | integer |
| `says.best` | Ankeruhr Says | high to low | integer |
| `tram.best` | Tram Dash | high to low | integer |

All of them: classic, best score.

| Achievement ID | Name | Before | After | Points | Picture |
| --- | --- | --- | --- | --- | --- |
| `medal.first` | First win | Win any game | You won a game | 50 | `store/medals/first.png` |
| `medal.together` | Better together | Finish a game with a friend | You finished a game with a friend | 50 | `store/medals/together.png` |
| `medal.hard` | Outfoxed Schemer | Win against a hard computer | You beat a hard computer | 100 | `store/medals/hard.png` |
| `medal.under` | Below zero | Finish Golf with less than 0 points | You finished Golf with less than 0 points | 100 | `store/medals/under.png` |
| `medal.five` | Curious ant | Finish five different games | You finished five different games | 50 | `store/medals/five.png` |
| `medal.ten` | Ten wins | Win ten times | You won ten times | 100 | `store/medals/ten.png` |

None hidden, none more than once.

## Names

**Flappy Flock** is close to Flappy Bird, and Apple rejects apps that ride on another game's name. Ideas:

1. **Wing by Wing** (my pick): says what's special about it, everybody flies side by side. It's what the app uses now.
2. **Tiny Flyby:** fits the ant, and is short.
3. **Sunset Flock:** keeps "Flock", and fits the evening sky in the game.

I searched for games with the first name and found none. That's a web search and not a trademark check. The website still says Flappy Flock. To change the app's name for it, edit `tools/names.json` and `Localizable.xcstrings`, then run `tools/bundle.py`.

**Harbor & Hearth** looked like Catan: hexagons in a honeycomb, numbers on round discs, and ore. Now it's 19 round islands around a lagoon, with ferry routes, die faces instead of numbers, and copper instead of ore. The rules are as before. Tables that were already open keep the old map.

**Café Spies** has the same idea as Codenames, with its own words, look and rules for 2 and 3 people. Ideas for rules can't be protected the way names and pictures can, but it's the next one a reviewer might ask about.

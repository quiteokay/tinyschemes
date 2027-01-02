# Getting TinySchemes into the App Store

What's in here: [your steps](#your-steps), [the listing](#the-listing), [notes for the reviewer](#notes-for-the-reviewer), [privacy and age answers](#privacy-and-age-answers), [Game Center](#game-center), [names](#names).

## Your steps

Only you can do these, they need your Apple and Cloudflare accounts.

1. **Nothing to merge first.** The app works with the live game server as it is.
2. **Run it on your iPhone** from Xcode, see [README.md](README.md). Xcode registers `com.tinyschemes.app` with your team when you pick it.
3. **Key for "It's your turn" messages.** On developer.apple.com, under Certificates, Identifiers & Profiles > Keys, make a key with Apple Push Notifications service. You can download it only once. In Cloudflare, open the worker `hc-games` > Settings > Variables and Secrets, and add three secrets:
   - `APNS_KEY`: the whole text of the .p8 file
   - `APNS_KEY_ID`: the key's 10 characters
   - `APNS_TEAM_ID`: your team's 10 characters

   Do this **before** the build you submit, not after: without the key the app carries a switch nobody can see, and Apple doesn't allow hidden features (2.5.19). Then "It's your turn" also goes into the listing and the notes below.

   Don't put the key into the repository or into a chat. The repository is public.
4. **App Store Connect:** make a new app (iOS, name TinySchemes, English, bundle ID `com.tinyschemes.app`, any SKU). Fill in the texts below.
5. **Game Center:** add the 6 leaderboards and 6 achievements below, and tick them for the version you submit.
6. **Invite links that open the app:** the file for it is online, with your team ID. Try one on a real iPhone.
7. **Upload:** in Xcode, Product > Archive, then Distribute App. Try it with TestFlight before you submit, and go through the list below.
8. **EU trader question:** App Store Connect asks whether you are a "trader" (Digital Services Act). That is your own statement.
9. **Submit**, and keep the game server running while they test. Nothing else has to be switched on for them. In Teeny, every game has to be on from now until they have approved it: Apple doesn't allow games that appear later.

### Try these on a real iPhone

These can't be tried on a simulated one, or need your accounts:

- [ ] Start Picnic Heist or Lemonade Lane with a friend, close the app when it's their turn, and wait for "It's your turn" (after step 3)
- [ ] Play Hatch Night, Splash Brigade, Moth Ahoy and Cake Parade on two phones: they need two people, and fingers
- [ ] Draw something in Doodle Post
- [ ] Friends > Invite: the table opens, and then the share sheet
- [ ] Finish a round of Wing by Wing, and look for the score under Scores > Compare with friends
- [ ] Sound is off when the iPhone is on silent, and your music keeps playing
- [ ] Profile > Sound, table, and cards > Card design > Your photo: drag it, pinch it, and look at it in a round of Golf
- [ ] Tap an invite in Messages (after step 6)
- [ ] Report a player, and look for the email at games@tinyschemes.com. The link in it locks a player out

## The listing

| Field | Text |
| --- | --- |
| Name | TinySchemes |
| Subtitle | Little games to play together |
| Category | Games: Card, Puzzle. "Family" is a style of game at Apple, not the Kids Category, but Puzzle is the safer choice. Keep "for kids", "children", and "family-friendly" out of all texts and pictures (2.3.8) |
| Privacy policy | https://tinyschemes.com/app/privacy/ |
| Support address | https://tinyschemes.com/app/support/ |
| Keywords | family,friends,cards,golf,crossword,board,party,puzzle,offline,multiplayer,rummy,spies,trivia |

**Description**

> Making giant distances a little tinier.
>
> Twenty-two little games for people who'd like to be in the same room. Steer a boat through the night while your sister holds the lamp. Carry a very long cake across a picnic blanket, together. Or play a hand of Golf with friends who live far away.
>
> Some games are over in a minute. Others wait for you for days.
>
> • On the same team: Lidlocked, Hatch Night (a story for two), Splash Brigade, Moth Ahoy, Cake Parade, Crossword
> • Cards and board games: Golf, Go, Shanghai, Crawly Sixes, Nertz, Double Solitaire, Picnic Heist, Lemonade Lane
> • Party games: Crumb of Truth, Doodle Post, Café Spies, Tram Dash, Spot the Difference and more
>
> Nobody around? Play against Tiny, the ant. That works without internet, too. And Tiny teaches you eight of the games.
>
> Build your own ant to play as: pick the hat, the colors and the background, or start from a ready-made one.
>
> The people you've played with are under Friends, with the days you've spent together. Make groups, and invite everybody at once.
>
> No ads, no purchases, no account. Only people you've played with see your open tables. Everyone else needs your invite or the code.
>
> In English.

**Screenshots:** App Store Connect wants 1206 × 2622 (iPhone 17 Pro) and 1320 × 2868 (iPhone 17 Pro Max). The check on GitHub makes both, you find them on the branch [ios-pictures](https://github.com/quiteokay/tinyschemes/tree/ios-pictures). Good ones to use: Home, Play, Golf, Picnic Heist, Moth Ahoy and Friends.

**Rights:** "Does your app contain third-party content?" Yes. The crosswords by Alex Boisvert are free to use with his name (CC BY 4.0), and the game shows it. The fonts Baloo 2 and Nunito have an open license, which is in the app.

## Notes for the reviewer

Paste this into App Review Information, and leave "Sign-in required" off:

> No account or sign-in is needed.
>
> TO PLAY ALONE (also works in airplane mode): tap "Play Tiny" on the first screen: a short lesson in Golf, then three holes against the computer. For other games open the tab Play, tap a game, and tap "Play against Tiny" or "Play alone". Fifteen of the twenty-two games can be played alone. Lidlocked, Hatch Night, Splash Brigade, Moth Ahoy, Cake Parade, Doodle Post, and Café Spies need a second person. Moth Ahoy and Café Spies have a tutorial you can play alone: "Tiny teaches you in 2 minutes".
>
> TO PLAY WITH SOMEBODY: tap a game, then "Play with friends". The first time, the app asks for a nickname (any name will do). The table shows a 4-letter code. On a second iPhone tap "Join with a code" on Home, or open the invite link in a browser.
>
> ONE DEVICE ONLY? Open the invite link on a computer: the same table opens in the browser, so you can be both players.
>
> ALL GAMES ARE IN THE APP. No game code is loaded from the internet. Our server only passes moves between players and keeps their tables. It is online during your review.
>
> WHAT OUR SERVER CAN CHANGE: We can take a game off the list for a while from our server if it has a problem, show a short service message on Home, and tell people that a new version is in the App Store. All games in this build are on. Nothing is downloaded: every game is inside the app.
>
> SAFETY: There is no public lobby, no matchmaking, and no public chat. Strangers' tables are never shown, in the app or on our website. Joining takes an invite or the code; only people who have already played together see each other's open tables. Before the first table with others, players agree to our rules (Terms), which don't tolerate abusive content or players. During a game, the button with two people at the top opens Report and Hide player. Both are also under Friends (tap a person), and in Profile (your picture in the corner) > Report or hide a player. Hiding works at once and both ways. A report reaches us by email with what the player wrote and drew at that table, and we can lock the player out of all tables with one tap. Nicknames, clues in Café Spies, guesses in Doodle Post, answers in Crumb of Truth, and notes in Lidlocked go through a word filter on our server. Contact: Profile > Send feedback, or games@tinyschemes.com.
>
> DELETING DATA: Profile > Delete everything about me. This works with and without a saved account. Without the app: https://tinyschemes.com/app/delete/
>
> IPHONE FEATURES: Home, Play, Friends, scores, and settings are native. Game Center leaderboards and achievements, the share sheet for invites, a choice of app icons, a photo of your own on the back of the cards, and solo games without internet.

## Privacy and age answers

These are my suggestions. You're the one who confirms them to Apple.

**App Privacy.** Tracking: no. Collected, linked to the player, only for "App Functionality":

| Apple's word | What it is here |
| --- | --- |
| Name | the nickname they type (it doesn't have to be a real name) |
| Email Address | only if they save an account |
| User ID | the random number that stands for a player |
| Device ID | the address for "It's your turn" messages, if they're on. The switch only shows once the push key (step 3) is on the server |
| Gameplay Content | open tables, wins, whom you've played with, favorites and groups |
| Other User Content | drawings in Doodle Post, made-up answers and notes to the team, while the game goes on |
| Customer Support | feedback and reports. A report carries what the reported player wrote and drew at that table |
| Product Interaction (choose "Analytics" for this one) | which games they tried, how far they got, and their stars |

**Age rating.** Answers that fit the app:

| Question | Answer |
| --- | --- |
| Parental controls, age assurance | No |
| Unrestricted web access | No |
| User-generated content | No. Apple means content spread to many people; here it's only seen at the table |
| Social media | No |
| Messaging and chat | Yes (notes in Lidlocked, clues, answers) |
| Shared location, advertising | No |
| Profanity or crude humor | Infrequent (a few facts about pee and herring that fart) |
| Horror or fear | None |
| Alcohol, tobacco, or drugs | Infrequent ("Schnapps" is a word in Café Spies, "a tiny bottle of whisky" a made-up answer in Crumb of Truth) |
| Medical, wellness, sexuality | None |
| Cartoon or fantasy violence | Infrequent (Tram Dash, the bear in Picnic Heist) |
| Other violence, weapons | None |
| Gambling, simulated gambling, loot boxes | No |
| Contests | Infrequent (Game Center leaderboards) |

By Apple's table that gives **13+**, because of the alcohol line. Don't choose "Made for Kids".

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

**Wing by Wing** is the flying game's name since version 0.68, on the website and in the app. It was Flappy Flock first, which pointed to Flappy Bird, and then Flock Party, which is also a game for Meta Quest headsets. A web search showed nothing else called Wing by Wing (that isn't a trademark check).

**Harbor & Hearth** isn't in the app until its makeover.

**Lemonade Lane** is a new game since version 0.73: everybody runs a lemonade stand, and picks a spot and a price in secret at the same time. The first one, about shops and rent, is gone. Builds 1 and 2 of the app only know that one and can't play the new one with others, so upload build 3 or newer.

**Language:** English only for now, like the website. In App Store Connect choose English (U.S.) and add no other language. The translations wait in `ios/translations`.

**"It's your turn"** isn't in the listing or the notes for the reviewer yet, because the server can't send it before step 3. Add it to both when it works.

**Café Spies** has the same idea as Codenames, with its own words, look and rules for 2 and 3 people. Ideas for rules can't be protected the way names and pictures can, but it's the next one a reviewer might ask about.

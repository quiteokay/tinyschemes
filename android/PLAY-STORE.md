# Getting TinySchemes onto Google Play

Written for a company account, and for somebody who does this for the first time. Only you can do these steps: they need your accounts, and your key.

## 1. The account (start early, it takes the longest)

1. Register the company, and get its **D-U-N-S number** from Dun & Bradstreet. It's free, and can take up to 30 days. Google makes no company account without it.
2. Make a **payments profile** for the company at Google, with exactly the name and address that Dun & Bradstreet has.
3. At play.google.com/console choose **An organization**. You need: the D-U-N-S number, a website, a phone number, an email address, and a card for Google's fee, which you pay once.
4. Google shows the company's legal name, address, email, phone number, and D-U-N-S number in the store. Choose an address and a number that may be public.

## 2. Get the project

1. Install [Android Studio](https://developer.android.com/studio).
2. **Clone Repository**, paste `https://github.com/quiteokay/tinyschemes.git`, and pick the branch **android-next** at the bottom right or top left.
3. File > Open, and pick the folder **android** inside it. Wait until the bar at the bottom is done.
4. Plug in an Android phone (or start a simulated one under Device Manager) and press **Run**.

## 3. Your key (once)

1. Build > **Generate Signed App Bundle or APK** > **Android App Bundle** > Next.
2. **Create new**. Save the file somewhere safe, **outside the project folder**. Put both passwords into 1Password, and a copy of the file too. Alias: `upload`.
3. Never send the file or the passwords to anyone, not into a chat either. If you lose them, Google can reset this key.

## 4. Make the file

1. The same window: pick your key > Next > **release** > Create.
2. The file is `android/app/release/app-release.aab`.

## 5. Play Console

1. **Create app**: TinySchemes, English (United States), **Game**, Free.
2. **Store listing**: the icon and the wide picture are in `android/store`, the phone pictures in `android/store/phone`. Pick four to eight of them, games first.
3. Fill in everything under **Set up your app**. The answers are ready, the ones about your company and the declarations are yours to confirm.
4. Test and release > **Internal testing** > Create new release. Say yes to signing by Google Play, and upload the `.aab`.
5. Testers: make a list with your own Google address, save, and open the link on your phone. Play a few games.
6. Then **Production** > Create new release > Add from library > pick the same file, and send it to review.

## 6. Links that open the app

After the first upload: Test and release > App integrity > **App signing**. Copy the **SHA-256 certificate fingerprint** of both keys (Google's and yours). They aren't secret. They go into `assetlinks.example.json`, which then goes online as `tinyschemes.com/.well-known/assetlinks.json`. Until then an invite opens the website.

If the website moves, this one file has to stay at tinyschemes.com, and so does a page for invites.

## Every new version

Raise `versionCode` in `app/build.gradle.kts` by one, then steps 4 and 5.4 again.

## Try these on a real phone

- [ ] Hatch Night, Splash Brigade, Moth Ahoy, and Cake Parade on two phones: they need two people, and fingers
- [ ] Draw something in Doodle Post
- [ ] Friends > Invite: the table opens, and then Android's share sheet
- [ ] Sounds, and the volume buttons. They stop when you leave the app
- [ ] Profile > Sound, table, and cards > your own photo on the cards
- [ ] Tap an invite in a message (after step 6)

## Switches in Teeny

Anthony can take a game off the list for a while, show a message on Home, and say that there's a new version. **Every game has to be on while Google looks at a version**, and nothing may be switched on only after the approval. Say it under App content or in the notes for the reviewer: "We can take a game off the list for a while from our server if it has a problem, show a short service message on Home, and tell people that a new version is on Google Play. All games in this version are on. Nothing is downloaded: every game is inside the app." In Teeny, always type the newest version that is out, never the one in review.

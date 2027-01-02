# New versions for your testers, with Firebase

Once this is set up, every tested version goes to your testers by itself, and Firebase writes them an email. Only you can do these steps, because they need your Google account. It's free. Do them on your **Mac**: two of them move a file and a command's result.

Nothing of Firebase goes into the app, and Google Analytics stays off, so the answers for Google Play don't change.

## 1. The project

1. Open [console.firebase.google.com](https://console.firebase.google.com) and sign in with a normal Google account.
2. Create a new Firebase project and call it **TinySchemes**. Read and accept Firebase's terms if it asks.
3. When it comes to **Google Analytics**, turn it off. Then **Create project**.

## 2. The app

1. On the project's first page, press the **Android** icon (or **Add app**).
2. **Android package name:** `com.tinyschemes.app`, exactly like this, because it can't be changed later. Press **Register app**.
3. It now offers a file and some code. The app needs neither: press on to the end.
4. Open **App Distribution** in the menu, pick the app, and press **Get started**.
5. Open the gear > **Project settings**, and copy the **App ID** of the Android app. It looks like `1:123:android:abc`.

## 3. A key so that GitHub may send

1. Open [console.cloud.google.com/iam-admin/serviceaccounts](https://console.cloud.google.com/iam-admin/serviceaccounts) and pick the project TinySchemes.
2. **Create service account**, name it `github`, then **Create and continue**.
3. Role: **Firebase App Distribution Admin**. Then **Continue** and **Done**.
4. Click the new account's email address > **Keys** > **Add key** > **Create new key** > **JSON** > **Create**. A file is saved on your Mac.

## 4. Three secrets at GitHub

Open [github.com/quiteokay/tinyschemes/settings/secrets/actions](https://github.com/quiteokay/tinyschemes/settings/secrets/actions) and press **New repository secret** for each. Nobody can read them there afterwards, not even you. Never send them in a chat.

| Name | Secret |
| --- | --- |
| `FIREBASE_APP` | the App ID from step 2.5 |
| `FIREBASE_KEY` | everything inside the JSON file: open it with TextEdit, select all, copy. Then delete the file |
| `TEST_KEY` | run the command below in Terminal, then paste |

The command makes a key for test versions only and puts it on your clipboard. It is not the key for Google Play.

```
cd "$(mktemp -d)" && openssl req -x509 -newkey rsa:2048 -nodes -days 10000 -subj "/CN=TinySchemes test" -keyout k -out c 2>/dev/null && openssl pkcs12 -export -inkey k -in c -name androiddebugkey -passout pass:android | base64 | pbcopy; rm -f k c
```

## 5. Your testers

In Firebase: **App Distribution** > **Testers & Groups**. The group **Friends** shows up with the first version that GitHub sends. Add the email addresses there, yours too. They sign in with a Google account to accept. Firebase sends each an invitation, which is good for 30 days. A version can be installed for 150 days.

## Good to know

- The app from the first download link has another key. Take it off the phone once before you install the one from Firebase. Games saved only on the phone go with it.
- The same again when the app comes from Google Play.

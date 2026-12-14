# Android Google Sign-In setup

The website uses Firebase's browser popup. The Android APK runs in a Capacitor WebView, so it must use the native Google account chooser and then exchange the Google ID token into the Firebase JavaScript Auth session. The app code now does that.

## Firebase Console

Project: `plasma-epoch-h6t0w`

1. Open **Project settings → General → Your apps**.
2. Add an Android app if one does not already exist. The Android package name must be exactly `com.medigk.prep`.
3. Add the SHA-1 and SHA-256 fingerprints for the stable release signing key (instructions below) to that Android app.
4. Open **Authentication → Sign-in method** and make sure **Google** is enabled.
5. Download the updated `google-services.json` for the Android app after adding the fingerprints. Do not use a file downloaded before the SHA fingerprints were added.

## Create one stable Android release signing key

The previous CI workflow could generate a different temporary signing key on each run. Android Google Sign-In validates the APK certificate fingerprint, and Android also rejects an update signed with a different key. The workflow now requires one stable keystore.

On Windows PowerShell, run:

```powershell
keytool -genkeypair -v -keystore .\medigk-release.jks -storetype PKCS12 -keyalg RSA -keysize 2048 -validity 10000 -alias medigkprep
```

Choose and save a strong keystore password. Keep the `.jks` file and its password in a secure backup. Never commit the keystore to GitHub.

Print the fingerprints and copy the SHA-1 and SHA-256 values into Firebase Project Settings → Your apps → Android app:

```powershell
keytool -list -v -keystore .\medigk-release.jks -alias medigkprep
```

## Add GitHub Actions secrets

Open the repository **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 text of `medigk-release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | The keystore password |
| `ANDROID_KEY_ALIAS` | `medigkprep` |
| `ANDROID_KEY_PASSWORD` | The key password |
| `FIREBASE_GOOGLE_SERVICES_JSON_BASE64` | Base64 text of the updated `google-services.json` |

Use these PowerShell commands to copy the two Base64 values to the clipboard (run each command separately, then paste into its matching GitHub secret):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\medigk-release.jks))) | Set-Clipboard
```

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\google-services.json))) | Set-Clipboard
```

Do not add the raw keystore or `google-services.json` to the Git repository. The Android release workflow restores the JSON file from the Actions secret and uses the stable keystore for every release.

## Build and install

After all five secrets are saved, push a new commit or manually run **Actions → Build and Release Android APK → Run workflow**. The workflow will stop with a clear error if either required configuration is missing.

If the previously installed APK was signed with the old temporary CI key, Android will not allow this new stable-key APK to install as an in-place update. Uninstall the old APK first, then install the new release. Uninstalling clears app-local data, so export or sync any important progress before doing this.

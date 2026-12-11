# One-time setup: the signing key

Android only lets a new version install over an old one if both were signed with the same key. The build reads that key from two repository secrets.

1. On GitHub, open this repo, then **Settings** → **Secrets and variables** → **Actions**.
2. Tap **New repository secret** and add:
   - Name `ANDROID_KEYSTORE_PASSWORD`, with the password value.
   - Name `ANDROID_KEYSTORE_BASE64`, with the long one-line value. Copy all of it.
3. Go to **Actions** → **Build APK** → **Run workflow** (or push any change). When it shows a green check, the APK is under **Releases**.

Keep the secrets file somewhere private. GitHub never shows a secret again after you save it, so that file is your only copy of the key.

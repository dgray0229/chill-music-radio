# Murmurfield Release Checklist

## 1. Pre-flight check & EAS CLI upgrade
Run the local health check first:
```bash
npm run precheck
```

Upgrade the global EAS CLI (local version detected: `19.0.1`, latest: `28.5.0`):
```bash
npm install -g eas-cli@latest
```

## 2. Remove stale PostHog cloud env vars from EAS
The Expo EAS `"production"` cloud environment still defines four unused PostHog variables (`EXPO_PUBLIC_POSTHOG_API_KEY`, `EXPO_PUBLIC_POSTHOG_HOST`, `POSTHOG_HOST`, `POSTHOG_PROJECT_TOKEN`). Remove them before building so production builds match the zero-analytics privacy policy:
```bash
eas env:delete --environment production --name EXPO_PUBLIC_POSTHOG_API_KEY
eas env:delete --environment production --name EXPO_PUBLIC_POSTHOG_HOST
eas env:delete --environment production --name POSTHOG_HOST
eas env:delete --environment production --name POSTHOG_PROJECT_TOKEN
```
*(Or remove them in the Expo dashboard under Project → Environment Variables → `production`.)*

## 3. Deploy Web bundle (for Privacy Policy & Support URLs)
The production static web build is generated in `dist/` (via `npm run build:web`). Deploy `dist/` to Cloudflare Pages, Vercel, or Netlify to obtain live public HTTPS URLs required by App Store Connect and Google Play:
- **Privacy Policy URL:** `https://<your-domain>/privacy`
- **Support URL:** `https://<your-domain>/contact`

*(Tip: configure SPA fallback routing to `index.html` on your host so direct visits to `/privacy` and `/contact` resolve cleanly.)*

## 4. Build & Submit to App Store / Google Play
### iOS (App Store Connect `ascAppId: 6787559517`)
```bash
npm run build:ios
npm run submit:ios
eas metadata:push
```

### Android (Google Play internal track, `.aab`)
```bash
npm run build:android
npm run submit:android
```

## 5. App Store Connect Assets & Declarations
Verified RGB PNG screenshots (no alpha channel) captured from the Release iOS build:
- **iPhone 6.9"** (`1320×2868`): `store-assets/app-store/iphone-6.9/` (`01-mix.png` – `04-settings.png`)
- **iPad 13"** (`2064×2752`): `store-assets/app-store/ipad-13/` (`01-mix.png` – `04-settings.png`)

Copy & Review Notes: `store-assets/store-copy.md`  
Store Metadata Config: `store.config.json`

Required App Store Connect answers:
- **Name:** Murmurfield
- **Category:** Lifestyle
- **Age Rating:** 4+
- **App Privacy:** Data Not Collected (no tracking, no analytics, no ads, no accounts)
- **Background Modes:** Audio playback (explained in Review Notes in `store-assets/store-copy.md`)
- **Microphone Permission:** Not requested (`microphonePermission: false`)

## 6. Physical-Device TestFlight QA (Before "Submit for Review")
- [ ] Play a 2–3 layer mix past `24s` and `48s` (foreground and locked) to confirm seamless A/B crossfade looping.
- [ ] Lock the iPhone and verify Lock Screen / AirPods play/pause controls all layers together and display the active field name.
- [ ] Verify playback works with the hardware silent switch enabled.
- [ ] Enable **Mix with other audio** in Settings and test alongside Music / Podcasts / Audiobooks.
- [ ] Set a Sleep Timer, lock the screen, and confirm it fades out over 5 seconds and pauses cleanly.
- [ ] Test **Shuffle**, **Master Volume**, tap-to-swap layer picker, **Save as new**, and **Update saved**.

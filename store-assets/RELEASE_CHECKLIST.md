# Murmurfield Release Checklist

## 1. Pre-flight check
```bash
npm run precheck
npm run build:web
```

## 2. Public web pages for store URLs
App Store Connect and Google Play both need live HTTPS pages that open without a login:

- Privacy Policy URL: `https://<your-domain>/privacy/`
- Support URL: `https://<your-domain>/contact/`

Those paths are plain public pages in `public/privacy/` and `public/contact/`, so a store reviewer can open them without the app runtime. The in-app Privacy Policy and Contact screens stay available inside Murmurfield.

Also publish a support email in both store listings. The in-app Contact page points people to that listing email.

## 3. Build
```bash
npm run build:ios
npm run build:android
```

iOS uses App Store Connect app `6787559517`. Android produces an `.aab`.

## 4. Upload, without sending for review
```bash
npm run submit:ios
eas metadata:push
npm run submit:android
```

Android submit reads `./google-service-account.json` and uploads to the internal track. Promote only after the listing is complete.

## 5. Listing assets
Copy and review notes: `store-assets/store-copy.md`  
Screenshot headlines and captions: `store-assets/screenshot-copy.md`  
Apple metadata: `store.config.json`  
Play listing: `store-assets/google-play/listing.md`  
Submission packet: `store-assets/SUBMISSION.md`

Screenshots are RGB PNGs with no alpha:

- iPhone Dynamic Island medium, 1206×2622: `store-assets/app-store/iphone-6.3/`
- iPhone 6.9-inch, 1320×2868: `store-assets/app-store/iphone-6.9/`
- iPad 13-inch, 2064×2752: `store-assets/app-store/ipad-13/`
- Play phone, 1080×1920: `store-assets/google-play/phone/`
- Play 10-inch tablet, 1440×2560: `store-assets/google-play/tablet-10/`
- Play icon: `store-assets/google-play/icon-512.png`
- Play feature graphic: `store-assets/google-play/feature-graphic-1024x500.png`

Required store answers:

- Name: Murmurfield
- Category: Lifestyle
- Age rating: 4+ / Everyone
- App Privacy / Data safety: no data collected, no tracking, no ads, no accounts
- Background audio: explained in the review notes
- Microphone permission: not requested

## 6. Physical-device QA before Submit for Review
- [ ] Play a 2–3 layer mix past `24s` and `48s` (foreground and locked) to confirm seamless A/B crossfade looping.
- [ ] Lock the phone and verify Lock Screen / headset play/pause controls all layers together and display the active mix name.
- [ ] Verify playback works with the hardware silent switch enabled.
- [ ] Enable **Mix with other audio** in Settings and test alongside Music / Podcasts / Audiobooks.
- [ ] Set a Sleep Timer, lock the screen, and confirm it fades out over 5 seconds and pauses cleanly.
- [ ] Test **Shuffle**, **Master Volume**, sound preview, tap-to-swap, **Save as new**, and **Update saved**.
- [ ] Confirm a first launch stays on Mix, shows the play cue, and can start Night Window with one tap.

# Store submission packet

Murmurfield is prepared for App Store and Google Play submission. This packet does not submit the app for review.

## App Store Connect

App ID: `6787559517`  
Bundle ID: `com.dgray0229.chillradio`  
Team: `SPDQ28XUUA`

Listing copy and review notes: `store-assets/store-copy.md`  
Metadata file for `eas metadata:push`: `store.config.json`

Screenshots, RGB PNG, no alpha:

- iPhone with Dynamic Island, medium display: `store-assets/app-store/iphone-6.3/` at 1206×2622
- iPhone 6.9-inch: `store-assets/app-store/iphone-6.9/` at 1320×2868
- iPad 13-inch: `store-assets/app-store/ipad-13/` at 2064×2752

These screenshots show the current Mix, Presets, sound preview, Saved mixes, and Settings screens. They were captured from the current app UI at the required pixel sizes. Headlines, captions, and alt text are in `store-assets/screenshot-copy.md`. Upload order: Mix, Presets, sound preview, Saved mixes, Settings. A Release-device recapture is still the better upload if the native status bar and safe areas should match the installed build exactly.

App Privacy: Data Not Collected.  
Age rating: 4+.  
Background mode: audio playback, explained in the review notes.

## Google Play

Package: `com.dgray0229.chillradio`  
Listing text and graphics: `store-assets/google-play/listing.md`

Upload the production `.aab` to the internal track before promoting it.

## Still required before Submit for Review

1. A public HTTPS privacy-policy URL and support URL. After the web app is public, use `/privacy/` and `/contact/`. Those pages must be reachable without a login.
2. A support email in both store consoles. The Contact page refers to the email published on the listing.
3. Expo / EAS login, then `npm run build:ios` and `npm run build:android`.
4. App Store Connect and Google Play credentials for upload. iOS submit is already configured in `eas.json`. Android submit expects `google-service-account.json`.
5. Physical-device checks in `store-assets/RELEASE_CHECKLIST.md`.

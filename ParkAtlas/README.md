# ParkAtlas

ParkAtlas helps users track visits, hikes, camps, and road-trip stops across all 63 U.S. National Parks.

## Tech Stack

- Expo + React Native
- Expo Router
- TypeScript

## Run Locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the app:

   ```bash
   npx expo start
   ```

3. Open on iOS Simulator, Android Emulator, or Expo Go from the terminal menu.

## TestFlight builds

The `testflight` build profile uses the production build environment and store
distribution, but has its own EAS Update channel. Confirm that the `testflight`
channel maps only to a test branch so production OTA updates do not replace the
JavaScript bundled in a TestFlight build. Do not publish a production OTA just
to test a change.

Apple must process a submitted build before it appears in TestFlight; tester
access and any applicable review are managed in App Store Connect. An upload to
TestFlight does not itself release the app to the App Store.

## Project Structure

- `app/` route screens and navigation
- `components/` reusable UI components
- `hooks/` auth, activity, and visit state
- `data/` static park data
- `utils/` search, matching, and helper functions

## Notes

- Sign in is optional for browsing core park content.
- Account features are available when a user signs in.
- The marketing website in `web/` redirects iPhone visitors on the homepage to the App Store. Park guides, invites, imports, and other pages remain accessible.
- The web `/near` page offers opt-in browser location to rank the 10 closest national parks locally, without storing or sending coordinates. City browsing remains available if location is unavailable or declined.

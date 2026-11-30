# Xo Beta Mobile (Android)

Isolated Android wrapper. The production game is bundled inside the APK and served through AndroidX WebViewAssetLoader; the app no longer downloads the game shell or assets from the published website.

## Scope
- Bundles the complete Vite production output, including local models, maps, textures, audio, fonts, and scripts.
- Loads the packaged game at the HTTPS appassets origin so relative resources and fetch requests stay local.
- Retains the desktop-style startup shim, virtual pointer lock, and on-screen touch controls.
- Game startup and local single-player content can work without internet. Online multiplayer/signaling still requires internet.
- Desktop game source remains isolated from the wrapper; only the Vite build base changes for mobile packaging.

## Build
GitHub Actions installs Node.js 22, runs `XO_MOBILE_BUILD=1 npm run build`, copies `dist/` into `app/src/main/assets/game`, then builds the APK with Gradle.

## Validation
CI checks the packaged entry point and compiles the APK. Real-device testing is still required for GPU rendering, touch controls, audio, and offline gameplay.

## Security
The app uses WebViewAssetLoader instead of enabling broad file-URL access. The wrapper restricts top-level navigation to its local appassets origin. Network requests initiated by the game may still reach the game's online signaling services.

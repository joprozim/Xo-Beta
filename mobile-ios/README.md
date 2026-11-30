# Xo Beta for iPhone

Native iOS wrapper for iPhone, including iPhone 8 Plus. The app now packages the built game locally instead of loading the game website.

## Device target
- iOS deployment target: 15.0.
- Landscape full-screen layout.
- WKWebView loads `Resources/Game/index.html` from the app bundle.
- The complete Vite production output, including `public/assets`, is copied into the app during CI.
- Existing touch controls and virtual pointer-lock shim are retained.
- Game startup does not require the published website or an internet connection. Online multiplayer/signaling still requires internet.

## Build
GitHub Actions installs Node.js 22, runs the production build with a relative asset base, copies `dist/` into `Resources/Game`, generates the Xcode project, and packages an unsigned IPA artifact. An unsigned IPA is not directly installable; iOS requires signing with an Apple development/distribution certificate and provisioning profile.

## Validation notes
The workflow verifies that the bundled entry point exists and compiles the iOS target. A real iPhone test is still required to validate WebKit file loading, WebGL2 rendering, startup, touch controls, audio, and offline gameplay.

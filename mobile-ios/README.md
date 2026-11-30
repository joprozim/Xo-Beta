# Xo Beta for iPhone

Native iOS wrapper experiment for iPhone, including iPhone 8 Plus. The game source is not modified; the app loads the published HTTPS game in WKWebView.

## Device target
- iOS deployment target: 15.0 (iPhone 8 Plus supports iOS 16).
- Landscape full-screen layout.
- WKWebView document-start shim bypasses the desktop-only pointer gate, supplies virtual pointer lock, and adds touch controls for movement, jump, run, use and reload.
- Dragging the open play area forwards touch movement to the camera.

## Build
GitHub Actions builds an unsigned iOS device app and packages it as an IPA artifact. An unsigned IPA is not directly installable: iOS requires the app to be signed with an Apple development/distribution certificate and provisioning profile. No signing credentials are stored in this repository.

## Limitations
This is a first build, not a tested release. Validate startup, WebGL rendering, controls and camera on a real iPhone 8 Plus. WKWebView GPU support and renderer fallback need device testing.

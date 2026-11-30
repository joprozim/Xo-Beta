# Xo Beta for iPhone

A lightweight native iOS wrapper that opens the published Xo Beta website in Apple's WKWebView. The app does not copy the game's large asset bundle into the IPA and does not add virtual keyboard or mouse buttons.

## Device target
- iOS deployment target: 15.0 (includes iPhone 8 Plus on iOS 16.7.16).
- Landscape, full-screen WKWebView.
- Loads the published HTTPS site: https://xo-beta.pages.dev/
- Game files are downloaded by WebKit from the website; internet access is required.
- Uses a desktop Safari user-agent and a narrowly scoped `matchMedia('(pointer: fine)')` compatibility response so the site's existing desktop-only startup check can be evaluated.
- Does not fake Pointer Lock, synthesize keyboard/mouse events, or inject on-screen controls.

## Build
GitHub Actions generates the Xcode project with XcodeGen, builds the iOS app, packages an unsigned IPA, and uploads it as an artifact. An unsigned IPA is not directly installable; iOS requires signing with an Apple development/distribution certificate and provisioning profile.

## Validation
CI verifies that the iOS target compiles and that the IPA is packaged. A real iPhone test is still required to verify the published site's WebKit renderer support, startup, and input behavior. The wrapper change does not modify the website or the original game source.

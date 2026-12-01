# iOS WebView Diagnostics

Standalone diagnostic app for testing Apple's WKWebView on physical iPhones.

## What it checks
- Local HTML loading inside WKWebView.
- HTTPS navigation to example.com.
- User agent, viewport, screen scale, pointer media queries and browser-exposed device capabilities.
- WebGL 2 and WebGL 1 context availability.
- JavaScript errors, navigation failures and WebKit content-process termination.

This project is intentionally independent of the Xo Beta game. It does not spoof a desktop browser, bypass site restrictions, or include game assets.

## Build
The GitHub Actions workflow on the `ios-webview-diagnostics` branch generates the Xcode project with XcodeGen, builds the iOS app, packages an unsigned IPA, and uploads it as an artifact.

The generated IPA is unsigned. Installing it on a physical iPhone requires signing with an Apple development certificate and provisioning profile.

## Device testing
The GitHub Actions build validates compilation and packaging only. A physical iPhone test is still required to verify actual WebKit and GPU behavior.

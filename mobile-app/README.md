# Xo Beta Mobile (Android)

Isolated Android wrapper experiment. It does not modify desktop game source.

## Scope
- Android WebView loads the published Xo Beta URL.
- Desktop-style user agent and a document-start pointer-capability shim test the desktop-only startup gate.
- On-screen controls send synthetic KeyboardEvents for WASD, Space, Shift, E, and R.
- Touch drag forwards mouse-movement deltas for camera look.
- The game remains remotely hosted; this is a wrapper, not a fork.

## Build
Open this folder in Android Studio, install Android SDK 35, sync Gradle, and run the app configuration on a device. AndroidX WebKit is required for document-start script injection.

## Known limitations
Synthetic keyboard events are untrusted, but PlayerController currently reads KeyboardEvent.code and does not check isTrusted. Verify on a real device.
The game uses Pointer Lock for mouse look; the touch-drag shim is experimental and needs device validation.
The game uses Three.js WebGPURenderer. Actual WebView GPU support and fallback behavior must be tested.
No APK build or physical-device test has been performed yet.

## Security
The WebView is restricted to the configured HTTPS game host. Do not expose a JavaScript bridge to arbitrary remote content.

## Next
Build, confirm startup gate bypass, test renderer initialization, validate simultaneous WASD and camera drag, then tune controls.

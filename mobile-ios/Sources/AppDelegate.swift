import UIKit
import WebKit
import Network

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = GameViewController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }

    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
        return .landscape
    }
}

final class GameViewController: UIViewController, WKNavigationDelegate {
    private var webView: WKWebView!
    private var gameServer: LocalGameServer?

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        guard let resourceRoot = Bundle.main.resourceURL?.appendingPathComponent("Game", isDirectory: true) else {
            showStartupError("Game files are missing from this app build.")
            return
        }
        let indexURL = resourceRoot.appendingPathComponent("index.html")
        guard FileManager.default.fileExists(atPath: indexURL.path) else {
            showStartupError("The bundled game index.html was not found.")
            return
        }

        let controller = WKUserContentController()
        controller.addUserScript(WKUserScript(source: Self.mobileShim, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let config = WKWebViewConfiguration()
        config.userContentController = controller
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = .black
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)

        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        // ES modules and fetch() are unreliable from file:// in WKWebView.
        // Serve the bundled build from loopback HTTP so CSS, JS, WASM and workers
        // share one origin and load with their correct MIME types.
        let server = LocalGameServer(root: resourceRoot)
        gameServer = server
        server.start { [weak self] url in
            guard let self, let url else {
                self?.showStartupError("The local game server could not start.")
                return
            }
            self.webView.load(URLRequest(url: url))
        }
    }

    private func showStartupError(_ message: String) {
        let label = UILabel()
        label.text = message
        label.textColor = .white
        label.textAlignment = .center
        label.numberOfLines = 0
        label.font = .systemFont(ofSize: 16, weight: .semibold)
        label.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(label)
        NSLayoutConstraint.activate([
            label.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 24),
            label.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -24),
            label.centerYAnchor.constraint(equalTo: view.centerYAnchor)
        ])
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url,
              url.scheme == "http", url.host == "127.0.0.1" else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    private static let mobileShim = #"""
    (() => {
      if (window.__xoIOSWrapperInstalled) return;
      window.__xoIOSWrapperInstalled = true;
      const originalMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        if (query === '(pointer: fine)' || query === '(any-pointer: fine)') {
          const result = originalMatchMedia(query);
          return new Proxy(result, { get(target, key) {
            if (key === 'matches') return true;
            const value = Reflect.get(target, key, target);
            return typeof value === 'function' ? value.bind(target) : value;
          }});
        }
        return originalMatchMedia(query);
      };

      let virtualLockedCanvas = null;
      try {
        Object.defineProperty(document, 'pointerLockElement', { configurable:true, get:() => virtualLockedCanvas });
        HTMLCanvasElement.prototype.requestPointerLock = function() {
          virtualLockedCanvas = this;
          document.dispatchEvent(new Event('pointerlockchange'));
          return Promise.resolve();
        };
        document.exitPointerLock = function() {
          virtualLockedCanvas = null;
          document.dispatchEvent(new Event('pointerlockchange'));
        };
      } catch (error) { console.warn('Xo Beta iOS pointer shim unavailable', error); }

      const held = new Set();
      const keys = {w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',jump:'Space',run:'ShiftLeft',use:'KeyE',reload:'KeyR'};
      const press = code => {
        if (held.has(code)) return;
        held.add(code);
        window.dispatchEvent(new KeyboardEvent('keydown',{code,key:code==='Space'?' ':code.replace(/^Key/,'').toLowerCase(),bubbles:true,cancelable:true}));
      };
      const release = code => {
        if (!held.has(code)) return;
        held.delete(code);
        window.dispatchEvent(new KeyboardEvent('keyup',{code,key:code==='Space'?' ':code.replace(/^Key/,'').toLowerCase(),bubbles:true,cancelable:true}));
      };

      function mountControls() {
        if (!document.body || document.getElementById('xo-ios-controls')) return;
        const style = document.createElement('style');
        style.textContent = '#xo-ios-controls{position:fixed;inset:0;z-index:2147483647;pointer-events:none;color:#fff;font:800 12px -apple-system,BlinkMacSystemFont,sans-serif;touch-action:none}#xo-ios-controls .pad{position:absolute;bottom:max(12px,env(safe-area-inset-bottom));display:grid;gap:6px;pointer-events:auto}#xo-ios-controls .move{left:max(12px,env(safe-area-inset-left));grid-template:repeat(2,48px)/repeat(3,48px)}#xo-ios-controls .actions{right:max(12px,env(safe-area-inset-right));grid-template-columns:repeat(2,minmax(54px,68px))}#xo-ios-controls button{min-width:0;min-height:44px;padding:4px;border:1px solid #ffffff99;border-radius:12px;background:#101e30cc;color:white;font-weight:900;font-size:12px;white-space:nowrap;touch-action:none;user-select:none;-webkit-user-select:none}#xo-ios-controls button:active{background:#2475cddd}#xo-ios-controls .up{grid-column:2}#xo-ios-controls .left{grid-column:1;grid-row:2}#xo-ios-controls .down{grid-column:2;grid-row:2}#xo-ios-controls .right{grid-column:3;grid-row:2}#xo-ios-controls{display:none}';
        document.head.appendChild(style);
        const layer=document.createElement('div'); layer.id='xo-ios-controls';
        const move=document.createElement('div'); move.className='pad move';
        const actions=document.createElement('div'); actions.className='pad actions';
        const add=(parent,label,code,cls)=>{
          const button=document.createElement('button'); button.textContent=label; if(cls)button.className=cls;
          button.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();press(code)},{passive:false});
          const up=e=>{e.preventDefault();e.stopPropagation();release(code)};
          button.addEventListener('touchend',up,{passive:false}); button.addEventListener('touchcancel',up,{passive:false});
          button.addEventListener('contextmenu',e=>e.preventDefault()); parent.appendChild(button);
        };
        add(move,'W',keys.w,'up'); add(move,'A',keys.a,'left'); add(move,'S',keys.s,'down'); add(move,'D',keys.d,'right');
        add(actions,'PULAR',keys.jump,''); add(actions,'CORRER',keys.run,''); add(actions,'USAR',keys.use,''); add(actions,'RECARREGAR',keys.reload,'');
        layer.append(move,actions); document.body.appendChild(layer);

        const updateVisibility = () => {
          const menuOpen = !!document.querySelector('.screen:not(.hidden)');
          layer.style.display = menuOpen ? 'none' : 'block';
        };
        new MutationObserver(updateVisibility).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
        updateVisibility();
      }
      new MutationObserver(mountControls).observe(document.documentElement,{childList:true,subtree:true});
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountControls,{once:true});else mountControls();

      let last=null;
      document.addEventListener('touchstart',e=>{if(e.target.closest&&e.target.closest('#xo-ios-controls'))return;if(e.touches.length===1)last={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
      document.addEventListener('touchmove',e=>{
        if(!last||e.touches.length!==1)return;
        const t=e.touches[0],dx=t.clientX-last.x,dy=t.clientY-last.y; last={x:t.clientX,y:t.clientY};
        const event=new MouseEvent('mousemove',{bubbles:true,clientX:t.clientX,clientY:t.clientY});
        Object.defineProperties(event,{movementX:{value:dx},movementY:{value:dy}});
        window.dispatchEvent(event);
      },{passive:true});
      document.addEventListener('touchend',()=>{last=null},{passive:true});
      document.addEventListener('touchcancel',()=>{last=null},{passive:true});
    })();
    """#
}

private final class LocalGameServer {
    private let root: URL
    private let queue = DispatchQueue(label: "com.joprozim.xobeta.local-http")
    private var listener: NWListener?

    init(root: URL) { self.root = root }

    func start(completion: @escaping (URL?) -> Void) {
        do {
            let server = try NWListener(using: .tcp, on: .any)
            listener = server
            server.newConnectionHandler = { [weak self] connection in
                self?.serve(connection)
            }
            server.stateUpdateHandler = { state in
                switch state {
                case .ready:
                    guard let port = server.port?.rawValue,
                          let url = URL(string: "http://127.0.0.1:\(port)/index.html") else {
                        DispatchQueue.main.async { completion(nil) }
                        return
                    }
                    DispatchQueue.main.async { completion(url) }
                case .failed:
                    DispatchQueue.main.async { completion(nil) }
                    server.cancel()
                default: break
                }
            }
            server.start(queue: queue)
        } catch {
            completion(nil)
        }
    }

    private func serve(_ connection: NWConnection) {
        connection.start(queue: queue)
        connection.receive(minimumIncompleteLength: 1, maximumLength: 16_384) { [weak self] data, _, _, error in
            guard let self, let data, error == nil,
                  let request = String(data: data, encoding: .utf8),
                  let firstLine = request.components(separatedBy: "\r\n").first else {
                connection.cancel()
                return
            }
            let parts = firstLine.split(separator: " ")
            guard parts.count >= 2, parts[0] == "GET" || parts[0] == "HEAD" else {
                self.respond(connection, status: "405 Method Not Allowed", mime: "text/plain", body: Data("Method not allowed".utf8), headOnly: true)
                return
            }
            let rawPath = String(parts[1]).components(separatedBy: "?").first ?? "/"
            let decodedPath = rawPath.removingPercentEncoding ?? rawPath
            let relative = decodedPath == "/" ? "index.html" : String(decodedPath.drop(while: { $0 == "/" }))
            let fileURL = self.root.appendingPathComponent(relative).standardizedFileURL
            guard fileURL.path.hasPrefix(self.root.standardizedFileURL.path + "/"),
                  let body = try? Data(contentsOf: fileURL) else {
                self.respond(connection, status: "404 Not Found", mime: "text/plain", body: Data("Not found".utf8), headOnly: parts[0] == "HEAD")
                return
            }
            self.respond(connection, status: "200 OK", mime: Self.mimeType(for: fileURL.pathExtension), body: body, headOnly: parts[0] == "HEAD")
        }
    }

    private func respond(_ connection: NWConnection, status: String, mime: String, body: Data, headOnly: Bool) {
        let header = "HTTP/1.1 \(status)\r\nContent-Type: \(mime)\r\nContent-Length: \(body.count)\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n"
        var response = Data(header.utf8)
        if !headOnly { response.append(body) }
        connection.send(content: response, completion: .contentProcessed { _ in connection.cancel() })
    }

    private static func mimeType(for ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json"
        case "wasm": return "application/wasm"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "avif": return "image/avif"
        case "woff": return "font/woff"
        case "woff2": return "font/woff2"
        case "ttf": return "font/ttf"
        case "otf": return "font/otf"
        case "glb": return "model/gltf-binary"
        case "gltf": return "model/gltf+json"
        case "hdr": return "application/octet-stream"
        case "mp3": return "audio/mpeg"
        case "ogg": return "audio/ogg"
        case "wav": return "audio/wav"
        case "mp4": return "video/mp4"
        case "webm": return "video/webm"
        case "txt", "md": return "text/plain; charset=utf-8"
        default: return "application/octet-stream"
        }
    }
}

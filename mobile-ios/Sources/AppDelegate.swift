import UIKit
import WebKit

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
    private var gameRoot: URL?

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
        gameRoot = resourceRoot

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

        webView.loadFileURL(indexURL, allowingReadAccessTo: resourceRoot)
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
        guard let url = navigationAction.request.url, url.isFileURL,
              let root = gameRoot?.standardizedFileURL,
              url.standardizedFileURL.path.hasPrefix(root.path + "/") else {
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
        style.textContent = '#xo-ios-controls{position:fixed;inset:0;z-index:2147483647;pointer-events:none;color:#fff;font:800 13px -apple-system,BlinkMacSystemFont,sans-serif;touch-action:none}#xo-ios-controls .pad{position:absolute;bottom:14px;display:grid;gap:7px;pointer-events:auto}#xo-ios-controls .move{left:14px;grid-template:repeat(2,54px)/repeat(3,54px)}#xo-ios-controls .actions{right:14px;grid-template-columns:repeat(2,62px)}#xo-ios-controls button{border:1px solid #ffffff99;border-radius:14px;background:#101e30cc;color:white;font-weight:900;font-size:14px;touch-action:none;user-select:none;-webkit-user-select:none}#xo-ios-controls button:active{background:#2475cddd}#xo-ios-controls .up{grid-column:2}#xo-ios-controls .left{grid-column:1;grid-row:2}#xo-ios-controls .down{grid-column:2;grid-row:2}#xo-ios-controls .right{grid-column:3;grid-row:2}';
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

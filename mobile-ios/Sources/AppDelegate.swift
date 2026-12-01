import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = DiagnosticsViewController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}

private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: DiagnosticsViewController?
    init(target: DiagnosticsViewController) { self.target = target }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.receive(message)
    }
}

final class DiagnosticsViewController: UIViewController, WKNavigationDelegate {
    private let statusLabel: UILabel = {
        let label = UILabel()
        label.text = "Preparando diagnóstico…"
        label.textColor = .white
        label.backgroundColor = UIColor.black.withAlphaComponent(0.82)
        label.font = .systemFont(ofSize: 12, weight: .medium)
        label.numberOfLines = 2
        label.textAlignment = .center
        label.layer.cornerRadius = 9
        label.layer.masksToBounds = true
        label.translatesAutoresizingMaskIntoConstraints = false
        return label
    }()
    private var webView: WKWebView!
    private var localPageURL: URL!

    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        guard let page = Bundle.main.url(forResource: "diagnostics", withExtension: "html") else {
            showStatus("ERRO: diagnostics.html não foi incluído no aplicativo.")
            return
        }
        localPageURL = page

        let contentController = WKUserContentController()
        contentController.add(WeakScriptMessageHandler(target: self), name: "diagnostics")
        let configuration = WKWebViewConfiguration()
        configuration.userContentController = contentController
        configuration.allowsInlineMediaPlayback = true
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true

        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.035, green: 0.045, blue: 0.07, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.translatesAutoresizingMaskIntoConstraints = false

        view.addSubview(webView)
        view.addSubview(statusLabel)
        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            statusLabel.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 12),
            statusLabel.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -12),
            statusLabel.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -8),
            statusLabel.heightAnchor.constraint(greaterThanOrEqualToConstant: 30)
        ])
        loadDiagnosticsPage()
    }

    func receive(_ message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let action = body["action"] as? String else { return }
        switch action {
        case "log":
            let text = body["message"] as? String ?? "Evento JavaScript"
            print("[WebView Diagnostics] \(text)")
            showStatus(text)
        case "openExternal":
            loadExternalTestPage()
        case "openDiagnostics":
            loadDiagnosticsPage()
        default:
            print("[WebView Diagnostics] Mensagem ignorada: \(action)")
        }
    }

    private func loadDiagnosticsPage() {
        guard let localPageURL else { return }
        showStatus("Abrindo página local de diagnóstico…")
        webView.loadFileURL(localPageURL, allowingReadAccessTo: localPageURL.deletingLastPathComponent())
    }

    private func loadExternalTestPage() {
        guard let url = URL(string: "https://example.com/") else { return }
        showStatus("Testando navegação HTTPS externa…")
        webView.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20))
    }

    private func showStatus(_ message: String) {
        DispatchQueue.main.async {
            self.statusLabel.text = "  " + message + "  "
            self.statusLabel.isHidden = false
        }
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        showStatus("Navegação iniciada…")
    }
    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        showStatus("Conteúdo recebido; aguardando renderização…")
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        showStatus("Página carregada.")
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { self.statusLabel.isHidden = true }
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        showStatus("Falha ao iniciar: \(error.localizedDescription)")
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        showStatus("Falha durante a navegação: \(error.localizedDescription)")
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        showStatus("O processo de conteúdo do WebKit foi encerrado. Reabra os testes para continuar.")
        print("[WebView Diagnostics] Web content process terminated")
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        decisionHandler(url.isFileURL || url.scheme == "https" || url.scheme == "http" ? .allow : .cancel)
    }
}

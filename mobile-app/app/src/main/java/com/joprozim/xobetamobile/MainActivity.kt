package com.joprozim.xobetamobile

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader
import android.widget.FrameLayout
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private val gameUrl = "https://appassets.androidplatform.net/assets/game/index.html"
    private val gameOrigin = "https://appassets.androidplatform.net"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        )

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        webView = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.userAgentString = settings.userAgentString
                .replace("; wv", "")
                .replace(Regex(" Chrome/[0-9.]+"), " Chrome/120.0.0.0")
                .replace(Regex(" Mobile Safari"), " Safari")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): android.webkit.WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    return request.url.scheme != "https" || request.url.host != "appassets.androidplatform.net"
                }
            }
        }
        root.addView(webView, FrameLayout.LayoutParams(-1, -1))
        setContentView(root)
        installDocumentStartShim()
        webView.loadUrl(gameUrl)
    }

    private fun installDocumentStartShim() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
        WebViewCompat.addDocumentStartJavaScript(webView, MOBILE_SHIM, setOf(gameOrigin))
    }

    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.loadUrl("about:blank")
            webView.destroy()
        }
        super.onDestroy()
    }

    companion object {
        private val MOBILE_SHIM = """
          (() => {
            if (window.__xoMobileWrapperInstalled) return;
            window.__xoMobileWrapperInstalled = true;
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

            // Provide a virtual Pointer Lock contract so PlayerController accepts
            // touch-drag mousemove deltas as desktop camera input.
            let virtualLockedCanvas = null;
            try {
              Object.defineProperty(document, 'pointerLockElement', {
                configurable: true, get: () => virtualLockedCanvas
              });
              HTMLCanvasElement.prototype.requestPointerLock = function() {
                virtualLockedCanvas = this;
                document.dispatchEvent(new Event('pointerlockchange'));
                return Promise.resolve();
              };
              document.exitPointerLock = function() {
                virtualLockedCanvas = null;
                document.dispatchEvent(new Event('pointerlockchange'));
              };
            } catch (error) {
              console.warn('Xo Beta virtual pointer lock unavailable', error);
            }

            const held = new Set();
            const codes = {w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',jump:'Space',run:'ShiftLeft',use:'KeyE',reload:'KeyR'};
            const press = code => {
              if (held.has(code)) return;
              held.add(code);
              window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true,key:code==='Space'?' ':code.replace(/^Key/,'').toLowerCase()}));
            };
            const release = code => {
              if (!held.has(code)) return;
              held.delete(code);
              window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true,cancelable:true,key:code==='Space'?' ':code.replace(/^Key/,'').toLowerCase()}));
            };
            function mount() {
              if (!document.body || document.getElementById('xo-mobile-controls')) return;
              const css = document.createElement('style');
              css.textContent = '#xo-mobile-controls{position:fixed;inset:0;z-index:2147483647;pointer-events:none;color:white;font:700 15px system-ui;touch-action:none}#xo-mobile-controls .pad{position:absolute;bottom:20px;display:grid;gap:8px;pointer-events:auto}#xo-mobile-controls .move{left:16px;grid-template:repeat(2,58px)/repeat(3,58px)}#xo-mobile-controls .actions{right:16px;grid-template-columns:repeat(2,64px)}#xo-mobile-controls button{border:1px solid #ffffff88;border-radius:15px;background:#182536bb;color:white;font-weight:800;font-size:16px;touch-action:none;user-select:none}#xo-mobile-controls button:active{background:#2878cbbb}.up{grid-column:2}.left{grid-column:1;grid-row:2}.down{grid-column:2;grid-row:2}.right{grid-column:3;grid-row:2}';
              document.head.appendChild(css);
              const layer=document.createElement('div');layer.id='xo-mobile-controls';
              const move=document.createElement('div');move.className='pad move';
              const actions=document.createElement('div');actions.className='pad actions';
              const add=(parent,label,code,cls)=>{const b=document.createElement('button');b.textContent=label;if(cls)b.className=cls;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);press(code)});const up=e=>{e.preventDefault();e.stopPropagation();release(code)};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',()=>release(code));parent.appendChild(b)};
              add(move,'W',codes.w,'up');add(move,'A',codes.a,'left');add(move,'S',codes.s,'down');add(move,'D',codes.d,'right');
              add(actions,'PULAR',codes.jump,'');add(actions,'CORRER',codes.run,'');add(actions,'USAR',codes.use,'');add(actions,'RECARREGAR',codes.reload,'');
              layer.append(move,actions);document.body.appendChild(layer);
            }
            new MutationObserver(mount).observe(document.documentElement,{childList:true,subtree:true});
            if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();

            let last=null;
            document.addEventListener('touchstart',e=>{if(e.target.closest&&e.target.closest('#xo-mobile-controls'))return;if(e.touches.length===1)last={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
            document.addEventListener('touchmove',e=>{if(!last||e.touches.length!==1)return;const t=e.touches[0],dx=t.clientX-last.x,dy=t.clientY-last.y;last={x:t.clientX,y:t.clientY};window.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:t.clientX,clientY:t.clientY,movementX:dx,movementY:dy}))},{passive:true});
            document.addEventListener('touchend',()=>{last=null},{passive:true});
          })();
        """.trimIndent()
    }
}

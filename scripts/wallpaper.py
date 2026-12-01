# This will open localhost:5173 on GtkLayerShell.Layer.BACKGROUND

import ctypes
import os
import signal
import sys

os.environ.setdefault("WEBKIT_DISABLE_DMABUF_RENDERER", "1")

ctypes.CDLL("libgtk-layer-shell.so")

import gi

gi.require_version("Gdk", "3.0")
gi.require_version("Gtk", "3.0")
gi.require_version("GtkLayerShell", "0.1")
gi.require_version("WebKit2", "4.1")

from gi.repository import Gdk, Gtk, GtkLayerShell, WebKit2

def main() -> None:
    signal.signal(signal.SIGINT, signal.SIG_DFL)

    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173" # E

    window = Gtk.Window()
    window.set_title("Bloom")

    GtkLayerShell.init_for_window(window)
    GtkLayerShell.set_layer(window, GtkLayerShell.Layer.BOTTOM)
    GtkLayerShell.set_namespace(window, "bloom-wallpaper")
    GtkLayerShell.set_exclusive_zone(window, -1)
    GtkLayerShell.set_keyboard_mode(window, GtkLayerShell.KeyboardMode.ON_DEMAND)

    for edge in (
        GtkLayerShell.Edge.TOP,
        GtkLayerShell.Edge.BOTTOM,
        GtkLayerShell.Edge.LEFT,
        GtkLayerShell.Edge.RIGHT,
    ):
        GtkLayerShell.set_anchor(window, edge, True)

    webview = WebKit2.WebView()
    settings = webview.get_settings()
    settings.set_enable_webgl(True)

    rgba = Gdk.RGBA() # stop white flash, change when colour varies
    rgba.parse("#0f111a")
    webview.set_background_color(rgba)

    webview.load_uri(url)

    window.add(webview)
    window.connect("destroy", Gtk.main_quit)
    window.show_all()

    Gtk.main()

if __name__ == "__main__":
    main()
"""Abre el hub en esta computadora junto a las apps, como si estuvieran publicadas en la misma dirección.

    python tools/servir.py        y abre http://127.0.0.1:8150/hub/

Los datos de aquí son aparte: el navegador guarda los de cada dirección por separado, así que empieza vacío.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

HUB = Path(__file__).resolve().parent.parent
DOCUMENTOS = HUB.parent
SITIOS = {"hub": HUB, "daily-tracker": DOCUMENTOS / "Tareas" / "Daily tracking", "FindU": DOCUMENTOS / "Universidades"}


class Sitio(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}

    def translate_path(self, path: str) -> str:
        nombre, _, resto = unquote(urlsplit(path).path).lstrip("/").partition("/")
        raiz = SITIOS.get(nombre)
        destino = (raiz / resto).resolve() if raiz else HUB / "no-existe"
        bien = raiz and destino.is_relative_to(raiz.resolve()) and not any(p.startswith(".") for p in destino.relative_to(raiz.resolve()).parts)
        return str(destino if bien else HUB / "no-existe") + ("/" if path.endswith("/") and bien else "")

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *_: object) -> None:
        pass


if __name__ == "__main__":
    print("http://127.0.0.1:8150/hub/", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8150), Sitio).serve_forever()

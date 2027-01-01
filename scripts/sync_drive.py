#!/usr/bin/env python3
"""
Sincroniza las maquetas de la carpeta publica de Google Drive con propuestas/<slug>/index.html.

- Lista los archivos text/html de la carpeta (Drive API v3, solo lectura, clave de API publica).
- Cada archivo se llama maqueta-<slug>.html  ->  propuestas/<slug>/index.html
- Solo descarga las maquetas nuevas o cambiadas: el md5 de Drive de cada una ya publicada se
  guarda en scripts/sync_state.json.
- Si una descarga falla, reintenta, anota el motivo que da Google y sigue con las demas. Lo que
  se haya descargado se publica igual, y la ejecucion queda en rojo si falta alguna.
- Nunca borra nada. Nunca toca la raiz del repo.
"""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

FOLDER_ID = os.environ["DRIVE_FOLDER_ID"]
API_KEY   = os.environ["DRIVE_API_KEY"]
BASE      = "https://www.googleapis.com/drive/v3/files"
SLUG_RE   = re.compile(r"^maqueta-([a-z0-9]+(?:-[a-z0-9]+)*)\.html$")

STATE     = os.path.join("scripts", "sync_state.json")
# Ultima pasada completa con el script antiguo (416 maquetas, todas iguales que en Drive):
# lo que no haya cambiado desde entonces se da por publicado sin volver a descargarlo.
LAST_FULL_SYNC = "2026-12-27T22:44:00"
WAITS     = (5, 20)   # segundos de espera antes de cada reintento
MAX_FAILS = 3         # fallos seguidos tras los que se deja de insistir hasta la proxima pasada

def reason(e):
    """Motivo legible de un error de red, sin la clave."""
    text = str(e)
    if isinstance(e, urllib.error.HTTPError):
        body = e.read(4000).decode("utf-8", "replace")
        body = re.sub(r"(?is)<(style|script).*?</\1>|<[^>]+>", " ", body)
        text += " | " + " ".join(body.split())[:500]
    return text.replace(API_KEY, "***")

def get(url):
    for wait in (*WAITS, None):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except OSError as e:   # incluye HTTPError, URLError y los tiempos de espera
            why = reason(e)
        if wait is None:
            raise RuntimeError(why)
        time.sleep(wait)

def list_folder():
    files, token = [], None
    q = f"'{FOLDER_ID}' in parents and trashed = false and mimeType = 'text/html'"
    while True:
        params = {"q": q, "fields": "nextPageToken,files(id,name,modifiedTime,md5Checksum)",
                  "pageSize": 200, "key": API_KEY}
        if token:
            params["pageToken"] = token
        data = json.loads(get(BASE + "?" + urllib.parse.urlencode(params)))
        files += data.get("files", [])
        token = data.get("nextPageToken")
        if not token:
            return files

# Marca única de cara al cliente: moderniza (decisión de Ángel, 7 dic 2026).
# Las maquetas antiguas de Drive dicen FFFFFFstudio: se cambian al publicarlas.
MODERNIZA = "https://aro42-ua.github.io/moderniza-web/"

def rebrand(body):
    body = body.replace(b"FFFFFFstudio", b"moderniza")
    body = body.replace(b'href="https://aro42-ua.github.io/fffffstudio-web/"',
                        b'href="' + MODERNIZA.encode() + b'"')
    return body

def main():
    files = list_folder()
    print(f"{len(files)} archivo(s) HTML en la carpeta de Drive")
    state = {}
    if os.path.exists(STATE):
        with open(STATE) as fh:
            state = json.load(fh)
    before = dict(state)
    written, skipped, ignored, failed, streak = [], [], [], [], 0

    latest = {}   # si hay dos archivos con el mismo nombre, vale el mas reciente
    for f in files:
        m = SLUG_RE.match(f["name"])
        if not m:
            ignored.append(f["name"]); continue
        slug = m.group(1)
        if slug not in latest or f["modifiedTime"] > latest[slug]["modifiedTime"]:
            latest[slug] = f

    for slug, f in sorted(latest.items(), key=lambda x: x[1]["modifiedTime"]):
        dest_dir = os.path.join("propuestas", slug)
        dest = os.path.join(dest_dir, "index.html")
        md5 = f["md5Checksum"]
        if os.path.exists(dest):
            if slug not in state and f["modifiedTime"] < LAST_FULL_SYNC:
                state[slug] = md5
            if state.get(slug) == md5:
                skipped.append(slug); continue
        if streak >= MAX_FAILS:
            failed.append(slug); continue
        try:
            body = get(f"{BASE}/{f['id']}?alt=media&key={API_KEY}")
        except RuntimeError as e:
            print(f"::warning::No se pudo descargar {slug}: {e}")
            failed.append(slug); streak += 1; continue
        streak = 0
        if len(body) < 500 or b"<html" not in body[:2000].lower():
            ignored.append(f"{f['name']} (no parece HTML completo)"); continue
        body = rebrand(body)
        state[slug] = md5
        if os.path.exists(dest) and open(dest, "rb").read() == body:
            skipped.append(slug); continue
        os.makedirs(dest_dir, exist_ok=True)
        with open(dest, "wb") as out:
            out.write(body)
        written.append(slug)

    if state != before:
        with open(STATE, "w") as fh:
            json.dump(state, fh, indent=0, sort_keys=True)
            fh.write("\n")
    print("Nuevas/actualizadas:", written or "ninguna")
    print("Sin cambios:", len(skipped))
    if ignored:
        print("Ignoradas:", ignored)
    # Para el paso siguiente del workflow
    with open(os.environ.get("GITHUB_OUTPUT", "/dev/null"), "a") as go:
        go.write(f"changed={'true' if state != before or written else 'false'}\n")
        go.write(f"slugs={' '.join(written) or 'estado de la sincronizacion'}\n")
    if failed:
        sys.exit(f"Faltan {len(failed)} maqueta(s) por descargar: {' '.join(failed)}")

if __name__ == "__main__":
    main()

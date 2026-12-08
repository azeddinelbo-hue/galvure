#!/usr/bin/env python3
"""Attach the suite UI to the existing generated Lab bundle, without reassembling engines."""
from pathlib import Path

def attach_suite(path):
    path = Path(path)
    html = path.read_text(encoding="utf-8")
    host_tag = '<script id="galvure-3d-host" src="src/studio3d-host.js"></script>\n'
    if 'id="galvure-suite-script"' in html:
        # Older generated files: add the 3D Studio host once, after the suite script.
        if 'id="galvure-3d-host"' not in html:
            html = html.replace('<script id="galvure-suite-script" src="src/suite.js"></script>\n', '<script id="galvure-suite-script" src="src/suite.js"></script>\n' + host_tag, 1)
            path.write_text(html, encoding="utf-8")
        return
    # The startup event is emitted after the original async init, so saved sessions
    # cannot race the engine's initialization or its initial history snapshot.
    marker = "requestAnimationFrame(frame)})();"
    if html.count(marker) != 1:
        raise RuntimeError("Unexpected shell startup; review the suite integration.")
    html = html.replace(marker, "requestAnimationFrame(frame);window.dispatchEvent(new Event('galvure-suite-ready'))})();", 1)
    html = html.replace("</head>", '<link rel="stylesheet" href="src/suite.css">\n</head>', 1)
    html = html.replace("</body>", '<script id="galvure-suite-script" src="src/suite.js"></script>\n<script id="galvure-3d-host" src="src/studio3d-host.js"></script>\n</body>', 1)
    path.write_text(html, encoding="utf-8")

if __name__ == "__main__":
    attach_suite(Path(__file__).with_name("galvure-lab-app.html"))

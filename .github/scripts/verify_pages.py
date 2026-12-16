"""Check the deployed artifact, WebGL animation and the static alternative."""

import os
import sys
from io import BytesIO
from pathlib import Path, PurePosixPath
from urllib.parse import urljoin, urlsplit

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright


def frame(canvas):
    return Image.open(BytesIO(canvas.screenshot())).convert("RGB")


def frame_difference(before, after):
    return max(ImageStat.Stat(ImageChops.difference(before, after)).mean)


def verify(url, screenshot=None):
    base = urlsplit(url)
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        page = chromium.new_page(viewport={"width": 1440, "height": 900})
        page_errors = []
        responses = {}
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on("console", lambda message: page_errors.append(message.text)
                if message.type == "error" else None)
        page.on("requestfailed", lambda request: page_errors.append(f"{request.url}: {request.failure}"))
        page.on("response", lambda response: responses.update({response.url: response.status}))

        document = page.goto(url, wait_until="networkidle")
        assert document and document.ok, f"La portada no responde correctamente en {url}"
        for entry in page.locator('script[type="module"][src]').evaluate_all(
            "(scripts) => scripts.map(script => script.src)"
        ):
            assert urlsplit(entry).path.startswith(base.path + "assets/"), (
                f"El HTML público contiene una entrada sin compilar: {entry}. "
                f"Errores del navegador: {page_errors}"
            )
        page.get_by_role("heading", name="IMAGINATION TASTES DIFFERENT.").wait_for()
        page.locator('.hero-scene[data-ready="true"]').wait_for(timeout=45_000)
        page.locator(".hero__opening").wait_for(state="hidden")
        page.evaluate("document.fonts.ready")

        canvas = page.locator(".hero-scene canvas")
        assert canvas.evaluate("canvas => canvas.width > 0 && Boolean(canvas.getContext('webgl2'))")
        initial = frame(canvas)
        for _ in range(4):
            if frame_difference(initial, frame(canvas)) > 0.08:
                break
        else:
            raise AssertionError("El lienzo WebGL permanece estático durante la animación")
        if screenshot:
            screenshot.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=screenshot)

        page.get_by_role("button", name="Pause motion").click()
        stage = page.locator(".hero-scene__viewport")
        stage.focus()
        paused = frame(canvas)
        page.keyboard.press("ArrowRight")
        assert frame_difference(paused, frame(canvas)) > 0.3, "El pastel no se puede orbitar"
        page.get_by_role("link", name="Explore our world").click()
        assert page.evaluate("location.hash") == "#our-process"

        for selector, attribute in [("link[rel=icon]", "href"), (".hero-scene__fallback img", "src")]:
            resource = page.locator(selector).get_attribute(attribute)
            assert resource and page.request.get(urljoin(url, resource)).ok, resource

        assets = {PurePosixPath(urlsplit(resource).path).name for resource, status in responses.items()
                  if 200 <= status < 400}
        for prefix in ("CakeCanvas-", "sponge-albedo-", "sponge-normal-", "sponge-surface-",
                       "lab-atmosphere-", "cake-study-", "bodoni-moda-", "dm-sans-"):
            assert any(asset.startswith(prefix) for asset in assets), f"Recurso sin cargar: {prefix}"
        assert any(asset.endswith(".css") for asset in assets)
        assert not page_errors, page_errors
        for resource, status in responses.items():
            parsed = urlsplit(resource)
            assert parsed.netloc == base.netloc and parsed.path.startswith(base.path), resource
            assert 200 <= status < 400, (resource, status)
        chromium.close()

        fallback_browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_EXECUTABLE"), args=["--disable-webgl"]
        )
        fallback = fallback_browser.new_page(**playwright.devices["Pixel 7"], reduced_motion="reduce")
        requests = []
        fallback.on("request", lambda request: requests.append(request.url))
        document = fallback.goto(url, wait_until="networkidle")
        assert document and document.ok
        poster = fallback.get_by_role("img", name="Chocolate and strawberry cake with suspended layers")
        assert poster.evaluate("img => img.complete && img.naturalWidth > 0")
        assert fallback.locator("canvas").count() == 0
        assert not any("CakeCanvas-" in request for request in requests)
        fallback_browser.close()
    print(f"Verificados la escena, los recursos, las animaciones y la alternativa visual en {url}")


if __name__ == "__main__":
    verify(sys.argv[1].rstrip("/") + "/", Path(sys.argv[2]) if len(sys.argv) > 2 else None)

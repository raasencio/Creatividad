"""Check the deployed artifact, WebGL animation and the static alternative."""

import os
import sys
from io import BytesIO
from pathlib import Path, PurePosixPath
from urllib.parse import urljoin, urlsplit

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright


CHAPTERS = ("home", "surface", "anatomy", "reconstruction", "finale")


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
        # Software-rendered CI can legitimately select the stills during continuous motion.
        # Reduced motion keeps the WebGL camera, poses and manual interaction testable on demand.
        page = chromium.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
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
        original_canvas = canvas.element_handle()
        progress = page.get_by_role("navigation", name="Cinematic chapters")
        initial = frame(canvas)
        if screenshot:
            screenshot.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=screenshot)

        stage = page.locator(".hero-scene__viewport")
        stage.focus()
        page.keyboard.press("ArrowRight")
        assert frame_difference(initial, frame(canvas)) > 0.3, "El pastel no se puede orbitar"
        page.get_by_role("link", name="Explore our world").click()
        assert page.evaluate("location.hash") == "#surface"
        page.locator('.film__stage[data-scene="surface"]').wait_for()
        separated = frame(canvas)
        assert frame_difference(initial, separated) > 3, "La escena no aplica la pose de deconstrucción"

        progress.get_by_role("link", name="The Anatomy of Flavor").click()
        page.locator('.film__stage[data-scene="anatomy"]').wait_for()
        anatomy = frame(canvas)
        strawberry = page.get_by_role("button", name="Strawberry", exact=True)
        strawberry.focus()
        page.keyboard.press("Enter")
        assert strawberry.get_attribute("aria-pressed") == "true"
        assert page.locator("#ingredient-detail h3").text_content() == "Strawberry"
        assert frame_difference(anatomy, frame(canvas)) > 0.3, "La inspección no cambia la cámara"
        page.keyboard.press("Escape")
        assert strawberry.get_attribute("aria-pressed") == "false"

        progress.get_by_role("link", name="From Imagination to Art").click()
        page.locator('.film__stage[data-scene="reconstruction"]').wait_for()
        rebuilt = frame(canvas)
        assert frame_difference(separated, rebuilt) > 3, "La escena no aplica la reconstrucción"
        page.locator("#finale").evaluate("element => element.scrollIntoView()")
        page.locator('.film__stage[data-scene="finale"]').wait_for()
        assert page.get_by_role("button", name="Start Creating").is_disabled()
        assert frame_difference(rebuilt, frame(canvas)) > 0.3, "Falta el encuadre final"
        assert canvas.evaluate("(current, original) => current === original", original_canvas)

        progress.get_by_role("link", name="The Masterpiece").click()
        page.locator('.film__stage[data-scene="home"]').wait_for()
        assert frame_difference(initial, frame(canvas)) < 0.5, "El recorrido no recupera la pose inicial"

        # Leave reduced motion, pause the ambient loop and test the continuous scroll timeline.
        page.emulate_media(reduced_motion="no-preference")
        page.get_by_role("button", name="Pause motion").evaluate("button => button.click()")
        assert page.get_by_role("button", name="Resume motion").is_visible()
        progress.get_by_role("link", name="Beyond the Surface").click()
        page.locator('.film__stage[data-scene="surface"]').wait_for()
        opening_layers = frame(canvas)
        page.locator("#surface").evaluate("element => window.scrollBy(0, element.offsetHeight * 0.74)")
        assert frame_difference(opening_layers, frame(canvas)) > 1, "El desplazamiento no interpola las capas"

        for selector, attribute in [("link[rel=icon]", "href"), (".hero-scene__fallback img", "src")]:
            resource = page.locator(selector).get_attribute(attribute)
            assert resource and page.request.get(urljoin(url, resource)).ok, resource

        assets = {PurePosixPath(urlsplit(resource).path).name for resource, status in responses.items()
                  if 200 <= status < 400}
        for prefix in ("CakeCanvas-", "sponge-albedo-", "sponge-normal-", "sponge-surface-",
                       "lab-atmosphere-", "film-home-", "bodoni-moda-", "dm-sans-"):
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
        fallback_errors = []
        fallback.on("request", lambda request: requests.append(request.url))
        fallback.on("pageerror", lambda error: fallback_errors.append(str(error)))
        fallback.on("requestfailed", lambda request: fallback_errors.append(request.url))
        document = fallback.goto(url, wait_until="networkidle")
        assert document and document.ok
        poster = fallback.get_by_role("img", name="Assembled chocolate and strawberry cake suspended above its copper pedestal")
        assert poster.evaluate("img => img.complete && img.naturalWidth > 0")
        for chapter in CHAPTERS:
            fallback.locator(f"#{chapter}").evaluate("element => element.scrollIntoView()")
            fallback.locator(f'.film__stage[data-scene="{chapter}"]').wait_for()
            fallback.wait_for_function(
                """chapter => {
                    const poster = document.querySelector(".hero-scene__fallback img");
                    return poster.complete && poster.naturalWidth > 0
                      && new URL(poster.currentSrc).pathname.includes("/film-" + chapter + "-");
                }""",
                arg=chapter,
            )
        assert fallback.locator("canvas").count() == 0
        assert not any("CakeCanvas-" in request for request in requests)
        assert not fallback_errors, fallback_errors
        fallback_browser.close()
    print(f"Verificados la escena, los recursos, las animaciones y la alternativa visual en {url}")


if __name__ == "__main__":
    verify(sys.argv[1].rstrip("/") + "/", Path(sys.argv[2]) if len(sys.argv) > 2 else None)

"""Serve the static site only on loopback and exercise its real calculator."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / "site/catalog.json").read_text(encoding="utf-8"))


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, origin, width, height):
    errors = []
    mobile = width < 600
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=mobile, has_touch=mobile)
    page.set_default_timeout(5000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(str(r.status) + " " + r.url)
            if r.status >= 400 and r.request.resource_type in ("script", "document", "stylesheet") else None)
    page.route("**/*", lambda route: route.continue_()
               if route.request.url.startswith(origin + "/") else route.abort())
    for method in ("jacobi", "gauss"):
        item = next(row for row in catalog["catalog"] if row[0] == method)
        path = "/" + item[1] + "/"
        page.goto(origin + path)
        default = item[3][0] + " " + catalog["labels"]["titleSuffix"][0] + " | CMVI"
        expect(page).to_have_title(catalog.get("pageTitles", {}).get("en", {}).get(method, default))
        expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", catalog["origin"] + path)
        expect(page.locator("h1")).to_have_count(1)
        if method == "jacobi":
            page.get_by_role("link", name="See a step-by-step example").click()
            expect(page).to_have_url(origin + path + "step-by-step/")
            expect(page.locator('link[rel="canonical"]')).to_have_attribute(
                "href", catalog["origin"] + path + "step-by-step/")
            expect(page.locator("tbody tr")).to_have_count(4)
            page.get_by_text("Check your third round", exact=True).click()
            expect(page.locator("details[open] .math")).to_contain_text("19/9")
            page.locator("#theme-toggle").click()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "guide overflow"
            page.locator(".run").click()
            expect(page).to_have_url(origin + path + "#form")
            expect(page.locator("#example-select")).to_have_value("basic")
            print(width, "Guide and calculator round trip OK", flush=True)
        button = page.locator('#form button[type="submit"]')
        button.tap() if mobile else button.click()
        expect(page.locator("#export")).to_be_enabled()
        expect(page.locator("#output")).not_to_be_empty()
        expect(page.locator("#report")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), path
        assert not errors, errors
        print(width, path, page.title(), "Solve OK", flush=True)
    page.close()


handler = partial(QuietHandler, directory=str(root / "web"))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
        print("Browser", browser.version)
        for size in [(390, 844), (1440, 900)]:
            check(browser, "http://127.0.0.1:" + str(server.server_port), *size)
        browser.close()
    finally:
        server.shutdown()

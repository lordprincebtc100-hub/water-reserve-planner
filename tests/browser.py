"""Run from repository root with Python Playwright and CHROME_BIN."""
import os
import json
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, directory):
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(directory)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    for width in (320, 1280):
        page = browser.new_page(viewport={"width": width, "height": 800})
        page.set_default_timeout(9000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.wait_for_selector("#boot", state="detached")
        if (directory / "worker.js").exists():
            page.fill("textarea", "{")
            page.click("button:first-of-type")
            page.get_by_text("Invalid JSON", exact=False).wait_for()
            page.fill("textarea", page.get_attribute("textarea", "placeholder"))
            page.click("button:first-of-type")
            with page.expect_download() as dl:
                page.click("a[download]")
            report = json.loads(dl.value.path().read_text())
            assert len(report) == page.locator("dd").count()
        else:
            page.click(".primary")
            assert page.inner_text("[role=alert]")
            page.click("#sample")
            page.wait_for_selector("#scenario")
            with page.expect_download() as saved:
                page.click("#save")
            page.once("dialog", lambda dialog: dialog.accept())
            page.click("#clear")
            page.set_input_files("#file", saved.value.path())
            page.wait_for_selector("#scenario")
            page.click("#pin")
            original = page.inner_text("#snapshot strong")
            page.locator("#entries input").first.fill("A" * 45)
            assert not page.is_visible("#print")
            page.click(".primary")
            assert page.inner_text("#result strong") == original
            assert page.pdf().startswith(b"%PDF")
            page.click("#unpin")
            if directory.resolve().parent.name == "water-reserve-planner":
                page.fill("#protectedAmount", "20")
                page.fill("#extraDelay", "1")
                page.click("#calculateReserve")
                report = page.locator("#reserveReport")
                assert "65.00 L planned shortfall" in report.inner_text()
                assert "20.00 L" in report.inner_text()
                assert "first day not fully covered: day 4" in report.inner_text().lower()
                page.click("#pin")
                assert "65.00 L planned shortfall" in page.locator("#snapshot").inner_text()
                page.fill("#protectedAmount", "121")
                assert page.locator("#reserveReport").count() == 0
                page.click("#calculateReserve")
                assert "cannot exceed" in page.inner_text("#reserveMessage")
            page.click("#add")
            page.locator("fieldset button").last.click()
        assert not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (directory, width)
        if width == 320 and os.getenv("AXE_JS"):
            page.evaluate(Path(os.environ["AXE_JS"]).read_text())
            print(page.evaluate("""async () => (await axe.run(document, {
                runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
            })).violations.map(v=>[v.id,v.nodes[0].target])"""),flush=True)
        page.close()
    server.shutdown()
    server.server_close()
    print(directory.resolve().parent.name, "passed",flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN", "/usr/bin/chromium"))
        check(browser, Path("site") if Path("site").exists() else Path("dist"))
        browser.close()

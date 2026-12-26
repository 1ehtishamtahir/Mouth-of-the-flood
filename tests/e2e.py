import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
HTML_PATH = ROOT / "dist" / "Mouth-of-the-Flood.html"
SCREENSHOT_PATH = Path(tempfile.gettempdir()) / "mouth-of-the-flood-smoke.png"


def main() -> None:
    if not HTML_PATH.exists():
        raise FileNotFoundError(f"Build missing: {HTML_PATH}. Run 'python scripts/build-offline.py' first.")

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            args=["--no-sandbox"],
        )
        page = browser.new_page(viewport={"width": 1300, "height": 820})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HTML_PATH.resolve().as_uri())

        def click(selector: str) -> None:
            page.locator(selector).first.click(timeout=2000)

        click(".routes button")
        click(".go")
        click(".routes button:nth-child(2)")
        page.screenshot(path=str(SCREENSHOT_PATH))
        click(".go")
        assert "followed" in page.inner_text("h2")
        click("#undo")
        click("#reset")

        for idx, path in enumerate(["01!012011", "12211!210", "0202!0210"]):
            page.select_option("select", index=idx)
            while path:
                click(".routes button:nth-child(" + str(int(path[0]) + 1) + ")")
                path = path[1:]
                if path.startswith("!"):
                    click('button:text("Jam + send")')
                    path = path[1:]
                else:
                    click(".go")
            assert "Both boats" in page.inner_text("h2")
            click('button:text("New adaptive chart")')
            assert "Expert" in page.inner_text("select")

        page.set_viewport_size({"width": 360, "height": 800})
        click("#reset")
        click('button:text("Hint")')
        help_text = page.inner_text("#help")
        scroll_width = page.evaluate("document.body.scrollWidth")
        print(help_text, scroll_width, errors)
        assert scroll_width <= 360, f"Horizontal overflow: {scroll_width}px"
        assert not errors, f"Page errors: {errors}"
        browser.close()


if __name__ == "__main__":
    main()

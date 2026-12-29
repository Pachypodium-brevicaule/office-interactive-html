"""Optional Playwright check. Run python tools/test_pages.py http://localhost:8000/"""
import argparse
import sys
from time import monotonic
from urllib.parse import urljoin


def drag(page, canvas, mobile):
    canvas.scroll_into_view_if_needed()
    box = canvas.bounding_box()
    points = [(box["x"] + box["width"] * (.5 + i * .035),
               box["y"] + box["height"] * (.5 - i * .025)) for i in range(6)]
    if mobile:
        # Playwright's Touchscreen only exposes taps. Use Chromium touch input for a swipe.
        session = page.context.new_cdp_session(page)
        for i, (x, y) in enumerate(points):
            session.send("Input.dispatchTouchEvent", {
                "type": "touchMove" if i else "touchStart", "touchPoints": [{"x": x, "y": y}]
            })
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        session.detach()
        # Chromium can suppress the next tap's click immediately after a fast swipe.
        page.wait_for_timeout(550)
    else:
        page.mouse.move(*points[0])
        page.mouse.down()
        for point in points[1:]:
            page.mouse.move(*point)
        page.mouse.up()
        page.mouse.move(0, 0)


def expect_change(canvas, before, action):
    deadline = monotonic() + 5
    while monotonic() < deadline:
        if before != canvas.screenshot():
            return
    raise AssertionError(f"{action} did not change the image")


def check(page, root, mobile):
    from playwright.sync_api import expect

    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    response = page.goto(root, wait_until="domcontentloaded")
    assert response.ok, (response.status, response.url)
    for lang, other in (("en", "ko"), ("ko", "en")):
        assert page.locator("html").get_attribute("lang").split("-")[0] == lang
        race = page.frame_locator("#race-frame")
        expect(race.locator("#game")).to_have_attribute("data-state", "title", timeout=45000)
        assert page.locator("#race .primary").get_attribute("href").endswith(f"/Racer-{lang}.pptx")
        # A click may focus the frame but must not start or steer the game.
        race.locator("#track").click()
        expect(race.locator("#game")).to_have_attribute("data-state", "title")
        page.keyboard.press("Enter")
        expect(race.locator("#game")).to_have_attribute("data-state", "racing")
        page.keyboard.down("w")
        expect(race.locator("#up")).to_have_class("active")
        page.keyboard.down("ArrowRight")
        expect(race.locator("#right")).to_have_class("active")
        page.keyboard.up("ArrowRight")
        expect(race.locator("#right")).not_to_have_class("active")
        page.keyboard.up("w")
        page.keyboard.press("Space")
        expect(race.locator("#boost")).to_have_class("active")
        page.keyboard.press("p")
        expect(race.locator("#game")).to_have_attribute("data-state", "paused")
        # Check the actual recording behind the mobile-friendly watch link.
        clip = page.locator("#race-video")
        expect(clip).to_be_hidden()
        assert clip.get_attribute("src") is None
        watch = page.locator("#watch")
        watch.tap() if mobile else watch.click()
        expect(clip).to_be_visible()
        expect(page.locator("#race-frame")).to_be_hidden()
        page.wait_for_function("document.querySelector('#race-video').currentTime > 0", timeout=20000)
        assert clip.evaluate("v => v.videoWidth > 0 && !v.error")
        back = page.locator("#return-game")
        back.tap() if mobile else back.click()
        expect(clip).to_be_hidden()
        assert clip.evaluate("v => v.paused")
        expect(race.locator("#game")).to_have_attribute("data-state", "paused")
        page.keyboard.press("p")
        expect(race.locator("#game")).to_have_attribute("data-state", "racing")
        page.keyboard.press("p")
        pptx = page.locator('#demo a[href$=".pptx"]').first.get_attribute("href")
        assert pptx.endswith(f"/Galaxy-{lang}.pptx"), pptx
        canvas = page.locator("#galaxy")
        canvas.scroll_into_view_if_needed()
        expect(canvas).to_have_attribute("data-ready", "true", timeout=60000)
        expect(canvas).to_be_visible()
        zoom = page.locator("#zoom")
        expect(zoom).to_have_text("100%")
        before = canvas.screenshot()
        drag(page, canvas, mobile)
        expect_change(canvas, before, f"{lang} drag")

        def press(selector):
            button = page.locator(selector)
            if mobile:
                button.tap()
            else:
                button.click()

        press("#zoom-in")
        expect(zoom).not_to_have_text("100%")
        press("#zoom-out")
        expect(zoom).to_have_text("100%")
        before = canvas.screenshot()
        press("#tilt")
        expect_change(canvas, before, f"{lang} tilt")
        press("#zoom-in")
        expect(zoom).not_to_have_text("100%")
        press("#reset")
        expect(zoom).to_have_text("100%")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "overflow"
        switch = page.locator(f'a[hreflang="{other}"]').first
        target = urljoin(root, "ko/") if other == "ko" else root
        assert switch.evaluate("el => el.href").split("#")[0] == target
        assert not errors, errors
        print("PASS", lang, page.viewport_size, page.url, flush=True)
        if lang == "en":
            switch.click()
            page.wait_for_url(target + "*", wait_until="domcontentloaded")


def main():
    from playwright.sync_api import sync_playwright

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", help="Base URL including the project path")
    parser.add_argument("--channel", default="msedge" if sys.platform == "win32" else "chromium")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        for mobile, width, height in [(False, 1440, 900), (True, 390, 844)]:
            page = browser.new_page(viewport={"width": width, "height": height},
                                    is_mobile=mobile, has_touch=mobile, reduced_motion="reduce")
            check(page, args.root.rstrip("/") + "/", mobile)
            page.close()
        browser.close()


if __name__ == "__main__":
    main()

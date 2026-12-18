"""Real camera path: a fake camera shows a GS1 DataMatrix or a QR label, and the app reads it."""
import os
import re
import subprocess
import sys
import tempfile

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, "tests/e2e")
import admin  # noqa: E402
import donate  # noqa: E402

BASE = donate.BASE
TMP = tempfile.mkdtemp(prefix="erx-cam-")


def feed(*args):
    return subprocess.run(["node", "tests/e2e/feeds.mjs", *args], check=True, capture_output=True, text=True).stdout.strip()


def camera_browser(p, video):
    return p.chromium.launch(args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", f"--use-file-for-fake-video-capture={video}"])


def register_medicine(page):
    """Scan first, then finish the medicine and submit it. Returns the reference."""
    page.goto(f"{BASE}/donate")
    page.get_by_role("button", name="Add a medicine").click()
    page.get_by_role("button", name="Scan pack code").click()
    expect(page.get_by_role("dialog")).to_be_hidden(timeout=20000)
    expect(page.get_by_text("Filled from the pack code: expiry date, batch number")).to_be_visible()
    return page


def run():
    pack = feed("pack", os.path.join(TMP, "pack.y4m"))
    with sync_playwright() as p:
        b = camera_browser(p, pack)
        # first donor scans an unknown pack: expiry and batch fill in, the name is chosen by hand
        one = b.new_context(permissions=["camera"]).new_page()
        donate.signup(one, "Camera One")
        register_medicine(one)
        box = one.get_by_role("combobox", name="Medicine name")
        box.fill("paracet")
        one.get_by_role("option", name=re.compile("^Paracetamol")).first.click()
        expect(one.get_by_label("Expiry date", exact=True)).to_have_value("2028-05-31")
        expect(one.get_by_label("Batch number (if available)")).to_have_value("AB12C")
        one.get_by_label("Dosage form").select_option("tablet")
        one.get_by_role("radio", name="Original packaging intact").click()
        one.get_by_role("radiogroup", name=re.compile("controlled room temperature")).get_by_role("radio", name="Yes", exact=True).click()
        one.get_by_role("radiogroup", name="Does it need refrigeration?").get_by_role("radio", name="No", exact=True).click()
        one.get_by_role("radiogroup", name="Is it a controlled medicine?").get_by_role("radio", name="No", exact=True).click()
        one.get_by_role("button", name="Save item").click()
        one.get_by_role("button", name="Continue to review").click()
        one.get_by_label(re.compile("I have read the Important Notice")).check()
        one.get_by_role("button", name="Submit 1 item(s)").click()
        ref = one.locator("a[href^='/items/ERX-']:not([href$='/label'])").first.inner_text()

        # a second donor scanning the same pack gets the name filled in as well
        two = b.new_context(permissions=["camera"]).new_page()
        donate.signup(two, "Camera Two")
        register_medicine(two)
        expect(two.get_by_text(re.compile("registered before as Paracetamol"))).to_be_visible()
        expect(two.get_by_role("combobox", name="Medicine name")).to_have_value("Paracetamol")
        b.close()

        # the printed label, scanned by the admin, opens the item in the review dashboard
        label = feed("label", f"{BASE}/r/{ref}", os.path.join(TMP, "label.y4m"))
        b = camera_browser(p, label)
        adm = b.new_context(permissions=["camera"]).new_page()
        admin.enter(adm, "e2e-admin@example.com", "Ava Admin")
        adm.goto(f"{BASE}/admin")
        adm.get_by_role("button", name="Scan a label").click()
        expect(adm).to_have_url(re.compile(re.escape(f"item={ref}")), timeout=20000)
        expect(adm.get_by_role("dialog").get_by_text(ref)).to_be_visible()
        # someone unrelated who opens the label link with a phone camera learns nothing about the item
        other = b.new_context().new_page()
        donate.signup(other, "Camera Other")
        other.goto(f"{BASE}/r/{ref}")
        expect(other.get_by_role("heading", name="This is an EcoRx item label")).to_be_visible()
        assert "Paracetamol" not in other.content()
        b.close()
        print("camera e2e: OK", ref)


if __name__ == "__main__":
    run()

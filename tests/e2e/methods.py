"""Environmental methodologies: admin adds and approves one; the public dashboard uses it; retired afterwards."""
import re
import uuid
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, "tests/e2e")
import admin  # noqa: E402
import donate  # noqa: E402

BASE = donate.BASE
NAME = f"E2E packaging test method {uuid.uuid4().hex[:6]}"


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        pub = b.new_page()
        pub.goto(f"{BASE}/impact")
        card = pub.locator("li").filter(has_text="Packaging waste avoided or recovered")
        expect(card.get_by_text("Not yet verified")).to_be_visible()
        # the demonstration method is shown only with demonstration data, and labelled
        pub.get_by_label("Include demonstration data").check()
        expect(pub.get_by_text("Demonstration method, not validated")).to_be_visible()

        adm = b.new_context().new_page()
        admin.enter(adm, "e2e-admin@example.com", "Ava Admin")
        # partners and donors cannot reach the methods API
        donor = b.new_context().new_page()
        donate.signup(donor, "Mona Donor")
        assert donor.request.get(f"{BASE}/api/admin/methods").status == 403

        adm.goto(f"{BASE}/admin")
        adm.get_by_role("tab", name="Methods").click()
        adm.get_by_role("button", name="Add a methodology").click()
        form = adm.locator("form").filter(has_text="Save draft")
        form.get_by_label("Indicator").select_option(label="Packaging waste avoided or recovered")
        form.get_by_label("Name").fill(NAME)
        form.get_by_label("Per box or pack").fill("0.02")
        form.get_by_label("Source", exact=True).fill("short")
        expect(form.get_by_role("button", name="Save draft")).to_be_disabled()
        form.get_by_label("Source", exact=True).fill("End-to-end test source, not for publication, table 1")
        form.get_by_label("Link to the source (optional)").fill("javascript:alert(1)")
        form.get_by_role("button", name="Save draft").click()
        expect(form.get_by_text("Check the fields")).to_be_visible()
        form.get_by_label("Link to the source (optional)").fill("")
        form.get_by_role("button", name="Save draft").click()

        item = adm.locator("li").filter(has_text=NAME)
        expect(item.get_by_text("Draft")).to_be_visible()
        pub.goto(f"{BASE}/impact")
        expect(pub.locator("li").filter(has_text="Packaging waste avoided or recovered").get_by_text("Not yet verified")).to_be_visible()

        item.get_by_role("button", name="Approve").click()
        expect(item.get_by_text("Approved", exact=True).first).to_be_visible()
        pub.goto(f"{BASE}/impact")
        card = pub.locator("li").filter(has_text="Packaging waste avoided or recovered")
        expect(card.get_by_text(re.compile(r"^Calculated from \d+ of \d+ items"))).to_be_visible()
        expect(card.get_by_text(NAME)).to_be_visible()

        # retire it so it never stays on the shared dashboard
        item.get_by_role("button", name="Retire").click()
        expect(item.get_by_text("Retired")).to_be_visible()
        pub.goto(f"{BASE}/impact")
        expect(pub.locator("li").filter(has_text="Packaging waste avoided or recovered").get_by_text("Not yet verified")).to_be_visible()
        b.close()
        subprocess.run(["node", "tests/e2e/reset-rate.mjs"], check=True, capture_output=True)
        print("methods e2e: OK")


if __name__ == "__main__":
    run()

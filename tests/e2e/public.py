"""Public pages: notice, Majra, tracking. Usage: python3 tests/e2e/public.py [base_url] [legacy_ref] [owned_ref]"""
import sys

from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3100"
LEGACY = sys.argv[2] if len(sys.argv) > 2 else None
OWNED = sys.argv[3] if len(sys.argv) > 3 else None

NOTICE_EN = [
    "EcoRx is an early-stage, non-profit initiative developing a digital platform to coordinate information and referrals related to potential medicine and medical consumable donations, subject to applicable laws, regulatory approvals and the participation of authorized entities.",
    "EcoRx does not currently operate as a licensed medicine collection, storage, transportation, dispensing or redistribution service. Submitting an item through the platform does not constitute acceptance of a donation or confirmation that an item is eligible for reuse.",
    "All eligibility assessments, acceptance decisions, collection, handling, storage, transportation and any permitted redistribution must be undertaken by appropriately authorized entities in accordance with applicable UAE regulations and relevant health-authority requirements.",
    "EcoRx does not independently verify the quality, safety, authenticity or storage history of items submitted by users. Users must provide accurate information. Any referral or coordination with a third-party organization is subject to that organization's authorization and responsibilities.",
]


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        page = b.new_page()
        page.goto(f"{BASE}/notice")
        main = page.locator("main")
        for para in NOTICE_EN:
            expect(main.get_by_text(para, exact=True)).to_be_visible()
        # footer carries the notice on every page
        page.goto(f"{BASE}/")
        expect(page.locator("footer").get_by_text(NOTICE_EN[1], exact=True)).to_be_visible()
        expect(page.get_by_role("heading", name="Selected by Majra – UAE National CSR Fund")).to_be_visible()
        # tracking
        page.goto(f"{BASE}/track")
        page.get_by_label("Reference number").fill("hello")
        page.get_by_role("button", name="Find").click()
        expect(page.get_by_text("References look like ERX-AUH-7K2M9Q.")).to_be_visible()
        if LEGACY:
            page.goto(f"{BASE}/track/{LEGACY}")
            expect(page.get_by_text("This record was made before accounts existed")).to_be_visible()
            assert page.locator("main img").count() == 0
        if OWNED:
            page.goto(f"{BASE}/track/{OWNED}")
            expect(page.get_by_text("Items registered with an account are visible only to their owner")).to_be_visible()
            page.goto(f"{BASE}/items/{OWNED}")
            assert "/signin" in page.url
        page.goto(f"{BASE}/track/ERX-AUH-ZZZZZZ")
        expect(page.get_by_text("Items registered with an account are visible only to their owner")).to_be_visible()
        # community dashboards: one public page per emirate, totals only
        page.goto(f"{BASE}/impact")
        page.get_by_role("navigation", name="Community dashboards").get_by_role("link", name="Dubai").click()
        expect(page.get_by_role("heading", name="Impact in Dubai")).to_be_visible()
        expect(page.get_by_text("Accepted by authorized partners")).to_be_visible()
        assert page.goto(f"{BASE}/impact/mars").status == 404
        r = page.request.get(f"{BASE}/api/impact?emirate=dubai&demo=1").json()
        assert "accepted" in r["funnel"], r["funnel"]
        assert "@" not in str(r)
        b.close()
        print("public e2e: OK")


if __name__ == "__main__":
    run()

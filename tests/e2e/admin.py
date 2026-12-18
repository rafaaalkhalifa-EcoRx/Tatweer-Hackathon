"""End-to-end checks for the review workflow. Usage: python3 tests/e2e/admin.py [base_url]
Needs ADMIN_EMAILS=e2e-admin@example.com and DEMO_REVIEWER_EMAIL=e2e-reviewer@example.com on the server."""
import re
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, "tests/e2e")
import donate  # noqa: E402

BASE = donate.BASE
PW = donate.PW


def enter(page, email, name):
    page.goto(f"{BASE}/signin")
    page.get_by_label("Email address").fill(email)
    page.get_by_label("Password").fill(PW)
    page.get_by_role("button", name="Sign in").click()
    try:
        expect(page.get_by_role("heading", name=re.compile("^Hello")).first).to_be_visible(timeout=8000)
    except AssertionError:
        page.goto(f"{BASE}/signup")
        page.get_by_label("Full name").fill(name)
        page.get_by_label("Email address").fill(email)
        page.get_by_label("Mobile number").fill("+971 50 111 2222")
        page.get_by_label("Password", exact=True).fill(PW)
        page.get_by_label("Confirm password").fill(PW)
        page.get_by_role("button", name="Create account").click()
        expect(page.get_by_role("heading", name=re.compile("^Hello"))).to_be_visible()
        # Roles apply only to verified addresses; no email is sent locally, so verify directly.
        subprocess.run(["node", "tests/e2e/reset-rate.mjs"], check=True, capture_output=True)
        page.reload()


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        # donor registers one consumable
        donor = b.new_page()
        donate.signup(donor, "Hana Donor")
        donor.goto(f"{BASE}/donate")
        donor.get_by_role("button", name="Add a medical consumable").click()
        donor.get_by_role("radio", name=re.compile("^Diabetes care")).click()
        donor.get_by_label("Product name or type").fill("Glucose test strips")
        donor.get_by_label("Quantity").fill("4")
        donor.get_by_label("Expiry date", exact=True).fill("2028-03-31")
        donor.get_by_role("radio", name="Sealed", exact=True).click()
        donor.get_by_role("button", name="Save item").click()
        donor.get_by_role("button", name="Continue to review").click()
        donor.get_by_label(re.compile("I have read the Important Notice")).check()
        donor.get_by_role("button", name="Submit 1 item(s)").click()
        ref = donor.locator("a[href^='/items/ERX-']:not([href$='/label'])").first.inner_text()

        # a normal user cannot reach the admin API or page
        r = donor.request.get(f"{BASE}/api/admin/items")
        assert r.status == 403, r.status
        donor.goto(f"{BASE}/admin")
        expect(donor.get_by_role("heading", name="Reviewers only")).to_be_visible()

        # the demo reviewer sees masked donor data and cannot change real items
        rev = b.new_context().new_page()
        enter(rev, "e2e-reviewer@example.com", "Demo Reviewer")
        data = rev.request.get(f"{BASE}/api/admin/items/{ref}").json()
        assert data["owner"]["email"] == "hidden@demo", data["owner"]
        r = rev.request.patch(f"{BASE}/api/admin/items/{ref}", headers={"origin": BASE}, data={"action": "status", "to": "under_assessment", "reason": ""})
        assert r.status == 403, r.status
        csv = rev.request.get(f"{BASE}/api/admin/export").text()
        assert csv.startswith("month,kind,category,emirate,status,data,items,quantity"), csv[:80]
        assert "@" not in csv and "Hana" not in csv and "ERX-" not in csv

        # admin moves the item through the workflow from the drawer
        adm = b.new_context().new_page()
        enter(adm, "e2e-admin@example.com", "Ava Admin")
        adm.goto(f"{BASE}/admin?item={ref}")
        drawer = adm.get_by_role("dialog")
        expect(drawer.get_by_text("Hana Donor")).to_be_visible()
        drawer.get_by_label("Move to").select_option("under_assessment")
        drawer.get_by_role("button", name="Save decision").click()
        expect(drawer.get_by_text("Saved.")).to_be_visible()
        drawer.get_by_label("Move to").select_option("info_required")
        save = drawer.get_by_role("button", name="Save decision")
        expect(save).to_be_disabled()
        drawer.get_by_label("Reason (shared with the donor)").fill("Please add a photo of the lot number")
        save.click()
        expect(drawer.get_by_text("More information requested")).to_be_visible()

        # donor sees the notification and replies
        donor.goto(f"{BASE}/items/{ref}")
        expect(donor.get_by_role("heading", name="The reviewer needs more information")).to_be_visible()
        donor.get_by_label("Your reply").fill("The lot number is GS-4412")
        donor.get_by_role("button", name="Send reply").click()
        expect(donor.get_by_text("Thank you. Your reply was sent")).to_be_visible()
        expect(donor.get_by_role("button", name=re.compile("^Notifications, \\d+ unread"))).to_be_visible()

        # admin approves, refers and records outcomes
        adm.goto(f"{BASE}/admin?item={ref}")
        drawer = adm.get_by_role("dialog")
        drawer.get_by_label("Move to").select_option("eligible_referral")
        drawer.get_by_label("Reason (shared with the donor)").fill("Sealed, in date, clear photos")
        drawer.get_by_role("button", name="Save decision").click()
        expect(drawer.get_by_text("Saved.")).to_be_visible()
        # a charity applies in the partner portal and the admin approves it
        org = f"Al Noor Charity {ref[-4:]}"
        ptn = b.new_context().new_page()
        donate.signup(ptn, "Noor Partner")
        ptn.goto(f"{BASE}/partner")
        ptn.get_by_label("Organisation name").fill(org)
        ptn.get_by_label("Licence number").fill("MOHAP-55120")
        ptn.get_by_label("Licensing authority").select_option("mohap")
        for e in ["Abu Dhabi", "Dubai", "Sharjah"]:
            ptn.get_by_role("checkbox", name=e, exact=True).check()
        ptn.get_by_role("button", name="Send application").click()
        expect(ptn.get_by_text("Your application is being reviewed.")).to_be_visible()

        adm.goto(f"{BASE}/admin")
        adm.get_by_role("tab", name="Partners").click()
        card = adm.locator("li").filter(has_text=org)
        card.get_by_role("button", name="Approve").click()
        card.get_by_label("Reason for this decision").fill("Licence checked with MOHAP")
        card.get_by_role("button", name="Approve").last.click()
        expect(card.get_by_text("Approved", exact=True)).to_be_visible()

        # the admin refers the item to that partner
        adm.goto(f"{BASE}/admin?item={ref}")
        drawer = adm.get_by_role("dialog")
        drawer.get_by_label("Move to").select_option("referred")
        drawer.get_by_label("Authorised partner").select_option(label=org)
        drawer.get_by_label("Reason (shared with the donor)").fill("Matched with partner")
        drawer.get_by_role("button", name="Save decision").click()
        expect(drawer.get_by_text("Awaiting your answer")).to_be_visible()

        # the partner accepts, confirms receipt and records safe disposal; donor details stay hidden
        ptn.goto(f"{BASE}/partner")
        expect(ptn.get_by_role("heading", name=org)).to_be_visible()
        ptn.get_by_role("link", name=re.compile("Glucose test strips")).click()
        expect(ptn.get_by_text("Donor details are not shared with partners")).to_be_visible()
        assert "Hana" not in ptn.content()
        ptn.get_by_role("button", name="Accept for assessment").click()
        expect(ptn.get_by_text("Saved.")).to_be_visible()
        ptn.get_by_role("button", name="Confirm item received").click()
        expect(ptn.get_by_role("heading", name="Record the outcome")).to_be_visible()
        ptn.get_by_label(re.compile("^What was done, and your internal reference")).fill("Sent to licensed medical waste contractor, ref W-88")
        ptn.get_by_role("button", name="Safely disposed").click()
        expect(ptn.get_by_text("This referral is finished.")).to_be_visible()
        ptn.goto(f"{BASE}/partner")
        expect(ptn.get_by_role("heading", name="Your referrals at a glance")).to_be_visible()
        expect(ptn.get_by_text("Accepted of those answered")).to_be_visible()

        b.close()
        print("admin e2e: OK", ref)


if __name__ == "__main__":
    run()

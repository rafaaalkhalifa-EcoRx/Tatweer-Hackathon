"""Partner portal: access control, declining, withdrawal and suspension."""
import re
import sys
import uuid

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, "tests/e2e")
import admin  # noqa: E402
import donate  # noqa: E402

BASE = donate.BASE
H = {"origin": BASE}


def apply(page, org):
    r = page.request.post(f"{BASE}/api/partner", headers=H, data={"organisation": org, "licenceNo": "DHA-7731", "authority": "dha", "emirates": ["abu_dhabi", "dubai"], "accepts": "both", "note": ""})
    assert r.status == 201, (r.status, r.text())
    return r.json()["partner"]["id"]


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        donor = b.new_context().new_page()
        donor_email = donate.signup(donor, "Rana Donor")
        r = donor.request.post(
            f"{BASE}/api/submissions",
            headers=H,
            data={
                "items": [{"kind": "consumable", "category": "wound_care", "name": "Sterile gauze pads", "quantity": 3, "unit": "pack", "expiry": "2029-05-01", "packaging": "sealed", "storageNotes": ""}],
                "photos": [[]],
                "idempotencyKey": str(uuid.uuid4()),
                "declarationVersion": "2026-12",
                "accepted": True,
                "emirate": "abu_dhabi",
                "area": "other",
            },
        )
        assert r.status in (200, 201), (r.status, r.text())
        ref = r.json()["itemIds"][0]

        adm = b.new_context().new_page()
        admin.enter(adm, "e2e-admin@example.com", "Ava Admin")
        for to, reason in [("under_assessment", ""), ("eligible_referral", "Sealed and in date")]:
            r = adm.request.patch(f"{BASE}/api/admin/items/{ref}", headers=H, data={"action": "status", "to": to, "reason": reason})
            assert r.ok, r.text()

        pa = b.new_context().new_page()
        donate.signup(pa, "Partner One")
        pb = b.new_context().new_page()
        donate.signup(pb, "Partner Two")
        tag = ref[-4:]
        ida, idb = apply(pa, f"Pharmacy A {tag}"), apply(pb, f"Pharmacy B {tag}")
        # not yet approved: no access to referrals, and the admin API stays closed to partners
        assert pa.request.get(f"{BASE}/api/admin/items").status == 403
        for pid in (ida, idb):
            r = adm.request.patch(f"{BASE}/api/admin/partners/{pid}", headers=H, data={"to": "approved", "reason": "Licence checked"})
            assert r.ok, r.text()
        # a partner cannot approve itself or anyone else
        assert pa.request.patch(f"{BASE}/api/admin/partners/{idb}", headers=H, data={"to": "suspended", "reason": "trying it"}).status == 403

        r = adm.request.patch(f"{BASE}/api/admin/items/{ref}", headers=H, data={"action": "status", "to": "referred", "reason": "Matched", "partnerId": ida})
        assert r.ok, r.text()

        # only partner A sees it, and never the donor's identity
        assert pb.request.get(f"{BASE}/api/partner/referrals/{ref}").status == 404
        assert donor.request.get(f"{BASE}/api/partner/referrals/{ref}").status == 404
        assert pb.request.patch(f"{BASE}/api/partner/referrals/{ref}", headers=H, data={"to": "accepted"}).status == 404
        body = pa.request.get(f"{BASE}/api/partner/referrals/{ref}").text()
        assert donor_email not in body and "Rana" not in body and "+971" not in body, body[:300]
        assert "userId" not in body and "decisionReason" not in body

        # partner A declines from the portal
        pa.goto(f"{BASE}/partner/{ref}")
        pa.get_by_role("button", name="Decline").click()
        pa.get_by_label("Why can you not take it?").fill("No storage capacity this month")
        pa.get_by_role("button", name="Decline").click()
        expect(pa.get_by_text("This referral is finished.")).to_be_visible()
        pa.goto(f"{BASE}/partner")
        pa.get_by_role("tab", name=re.compile("^Completed")).click()
        expect(pa.get_by_text("Declined").first).to_be_visible()

        # the donor sees the item back as eligible, without the partner's reason
        donor.goto(f"{BASE}/items/{ref}")
        expect(donor.get_by_text("The partner could not take this item")).to_be_visible()
        assert "No storage capacity" not in donor.content()

        # admin refers to partner B, then withdraws from the drawer
        r = adm.request.patch(f"{BASE}/api/admin/items/{ref}", headers=H, data={"action": "status", "to": "referred", "reason": "Second partner", "partnerId": idb})
        assert r.ok, r.text()
        adm.goto(f"{BASE}/admin?item={ref}")
        drawer = adm.get_by_role("dialog")
        drawer.get_by_label("Reason for withdrawing").fill("Donor no longer has the item")
        drawer.get_by_role("button", name="Withdraw referral").click()
        expect(drawer.get_by_text("Withdrawn by EcoRx")).to_be_visible()
        pb.goto(f"{BASE}/partner/{ref}")
        expect(pb.get_by_text("Withdrawn by EcoRx").first).to_be_visible()

        # suspension removes the partner's portal actions at once
        r = adm.request.patch(f"{BASE}/api/admin/partners/{idb}", headers=H, data={"to": "suspended", "reason": "Licence under review"})
        assert r.ok, r.text()
        pb.goto(f"{BASE}/partner")
        expect(pb.get_by_text("Your partner access is paused.")).to_be_visible()
        expect(pb.get_by_text("Licence under review")).to_be_visible()

        # Arabic, small screen: the portal stays usable
        m = b.new_context(viewport={"width": 360, "height": 780}).new_page()
        m.goto(BASE)
        m.evaluate("localStorage.setItem('erx-lang','ar')")
        m.context.add_cookies(pa.context.cookies())
        m.goto(f"{BASE}/partner")
        expect(m.get_by_role("tab", name=re.compile("^مكتملة"))).to_be_visible()
        assert not m.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        b.close()
        print("partners e2e: OK", ref)


if __name__ == "__main__":
    run()

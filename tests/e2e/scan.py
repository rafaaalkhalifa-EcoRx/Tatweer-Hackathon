"""Pack-code scanning, item labels and label scanning in the partner portal."""
import re
import sys
import uuid

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, "tests/e2e")
import admin  # noqa: E402
import donate  # noqa: E402

BASE = donate.BASE
H = {"origin": BASE}


def run():
    with sync_playwright() as p:
        # a fake camera, so the camera path runs in headless Chrome
        b = p.chromium.launch(args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
        ctx = b.new_context(permissions=["camera"])
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        donate.signup(page, "Sami Donor")
        page.goto(f"{BASE}/donate")
        page.get_by_role("button", name="Add a medicine").click()
        box = page.get_by_role("combobox", name="Medicine name")
        box.fill("parac")
        page.get_by_role("option", name=re.compile("^Paracetamol")).first.click()

        page.get_by_role("button", name="Scan pack code").click()
        dialog = page.get_by_role("dialog", name="Scan the pack code")
        expect(dialog.get_by_text("Looking for a code…")).to_be_visible(timeout=15000)
        field = dialog.get_by_label("Or type the text printed under the code")
        field.fill("hello")
        dialog.get_by_role("button", name="Use this code").click()
        expect(dialog.get_by_text("This does not look like a medicine pack code")).to_be_visible()
        field.fill("(01)06291100145010(17)280500(10)AB12C")
        dialog.get_by_role("button", name="Use this code").click()
        expect(dialog).to_be_hidden()
        expect(page.get_by_text("Filled from the pack code: expiry date, batch number")).to_be_visible()
        expect(page.get_by_label("Expiry date", exact=True)).to_have_value("2028-05-31")
        expect(page.get_by_label("Batch number")).to_have_value("AB12C")
        assert not errors, errors

        # without a camera the typed fallback is offered
        nocam = b.new_context().new_page()
        nocam.add_init_script("Object.defineProperty(navigator, 'mediaDevices', { value: undefined })")
        nocam.context.add_cookies(ctx.cookies())
        nocam.goto(f"{BASE}/donate")
        nocam.get_by_role("button", name="Add a medicine").click()
        nocam.get_by_role("combobox", name="Medicine name").fill("amox")
        nocam.get_by_role("option", name=re.compile("^Amoxicillin")).first.click()
        nocam.get_by_role("button", name="Scan pack code").click()
        expect(nocam.get_by_text("The camera is not available")).to_be_visible()
        nocam.keyboard.press("Escape")
        expect(nocam.get_by_role("dialog")).to_be_hidden()

        # the item label carries the reference and product only
        r = page.request.post(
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
        ref = r.json()["itemIds"][0]
        page.goto(f"{BASE}/items/{ref}")
        page.get_by_role("link", name="Print a label for this item").click()
        label = page.get_by_role("article", name="Item label")
        expect(label.get_by_text(ref)).to_be_visible()
        expect(label.locator(f'[role=img][aria-label$="/r/{ref}"]')).to_be_visible()
        assert "Sami" not in label.inner_text()
        # someone else cannot open the label
        other = b.new_context().new_page()
        donate.signup(other, "Omar Other")
        assert other.goto(f"{BASE}/items/{ref}/label").status == 404

        # an approved partner scans (types) a label and lands on the referral page
        adm = b.new_context().new_page()
        admin.enter(adm, "e2e-admin@example.com", "Ava Admin")
        rr = other.request.post(f"{BASE}/api/partner", headers=H, data={"organisation": f"Scan Pharmacy {ref[-4:]}", "licenceNo": "DHA-1", "authority": "dha", "emirates": ["abu_dhabi"], "accepts": "both", "note": ""})
        pid = rr.json()["partner"]["id"]
        assert adm.request.patch(f"{BASE}/api/admin/partners/{pid}", headers=H, data={"to": "approved", "reason": "Licence checked"}).ok
        for to, reason in [("under_assessment", ""), ("eligible_referral", "Sealed and in date")]:
            assert adm.request.patch(f"{BASE}/api/admin/items/{ref}", headers=H, data={"action": "status", "to": to, "reason": reason}).ok
        assert adm.request.patch(f"{BASE}/api/admin/items/{ref}", headers=H, data={"action": "status", "to": "referred", "reason": "Matched", "partnerId": pid}).ok
        other.goto(f"{BASE}/partner")
        other.get_by_role("button", name="Scan a label").click()
        d = other.get_by_role("dialog")
        d.get_by_label("Or type the reference").fill(f"{BASE}/partner/{ref.lower()}")
        d.get_by_role("button", name="Use this code").click()
        expect(other).to_have_url(re.compile(f"/partner/{ref}$"))
        expect(other.get_by_role("heading", name="Sterile gauze pads")).to_be_visible()
        b.close()
        print("scan e2e: OK", ref)


if __name__ == "__main__":
    run()

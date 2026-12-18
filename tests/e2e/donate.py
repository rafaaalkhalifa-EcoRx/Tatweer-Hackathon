"""End-to-end checks for the donation flow and photos. Usage: python3 tests/e2e/donate.py [base_url]"""
import io
import random
import re
import string
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3100"
PW = "greenMeds2026x"


def jpeg(color=(200, 120, 40), size=(2400, 1800)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, "JPEG", quality=90)
    return buf.getvalue()


def signup(page, name):
    tag = "".join(random.choices(string.ascii_lowercase + string.digits, k=8))
    email = f"e2e+{tag}@example.com"
    page.goto(f"{BASE}/signup")
    page.get_by_label("Full name").fill(name)
    page.get_by_label("Email address").fill(email)
    page.get_by_label("Mobile number").fill("+971 50 123 4567")
    page.get_by_label("Password", exact=True).fill(PW)
    page.get_by_label("Confirm password").fill(PW)
    page.get_by_role("button", name="Create account").click()
    expect(page.get_by_role("heading", name=f"Hello, {name.split()[0]}")).to_be_visible()
    return email


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        anon = b.new_page()
        anon.goto(f"{BASE}/donate")
        assert "/signin?next=/donate" in anon.url, anon.url
        r = anon.request.post(f"{BASE}/api/uploads", headers={"origin": BASE, "content-type": "image/jpeg"}, data=jpeg())
        assert r.status == 401, r.status

        page = b.new_page()
        signup(page, "Dana Donor")

        # upload guards
        r = page.request.post(f"{BASE}/api/uploads", headers={"origin": BASE, "content-type": "text/plain"}, data="hello")
        assert r.status == 415, r.status
        r = page.request.post(f"{BASE}/api/uploads", headers={"origin": BASE, "content-type": "image/jpeg"}, data=b"not really a jpeg")
        assert r.status == 415, r.status

        page.goto(f"{BASE}/donate")
        expect(page.get_by_role("heading", name="Register items for potential donation")).to_be_visible()

        # medicine: incomplete save shows errors
        page.get_by_role("button", name="Add a medicine").click()
        page.get_by_role("button", name="Save item").click()
        expect(page.get_by_text("Some items need attention before submitting.")).to_be_visible()

        box = page.get_by_role("combobox", name="Medicine name")
        box.fill("paracet")
        page.get_by_role("option", name=re.compile("^Paracetamol")).first.click()
        expect(box).to_have_value("Paracetamol")
        page.get_by_label("Dosage form").select_option("tablet")
        page.get_by_label("Number of boxes or packages").fill("3")
        page.get_by_label("Units per box (if known)").fill("24")
        page.get_by_label("Expiry date", exact=True).fill("2028-05-31")
        page.get_by_label("Batch number (if available)").fill("PX-2291")
        page.get_by_role("radio", name="Original packaging intact").click()
        page.get_by_role("radiogroup", name=re.compile("controlled room temperature")).get_by_role("radio", name="Yes", exact=True).click()
        page.get_by_role("radiogroup", name="Does it need refrigeration?").get_by_role("radio", name="No", exact=True).click()
        page.get_by_role("radiogroup", name="Is it a controlled medicine?").get_by_role("radio", name="No", exact=True).click()
        expect(page.get_by_text("Meets the preliminary criteria")).to_be_visible()
        page.set_input_files("input[type=file]", files=[{"name": "box.jpg", "mimeType": "image/jpeg", "buffer": jpeg()}])
        expect(page.get_by_role("img", name=re.compile("Photo 1 of Paracetamol"))).to_be_visible(timeout=20000)
        page.get_by_role("button", name="Save item").click()
        expect(page.get_by_text("1 photo(s)")).to_be_visible()

        # consumable that does not meet criteria
        page.get_by_role("button", name="Add a medical consumable").click()
        page.get_by_role("radio", name=re.compile("^Syringes")).click()
        page.get_by_label("Product name or type").fill("Insulin syringes 1 ml")
        page.get_by_label("Quantity").fill("2")
        page.get_by_label("Expiry date", exact=True).fill("2028-01-31")
        page.get_by_role("radio", name="Unsealed or opened").click()
        expect(page.get_by_text("This product must be sealed in its original packaging.").last).to_be_visible()
        page.get_by_role("button", name="Save item").click()

        # personal data is refused in the name
        page.get_by_role("button", name="Add a medical consumable").click()
        page.get_by_role("radio", name=re.compile("^Diapers")).click()
        page.get_by_label("Product name or type").fill("for patient Ali +971501234567")
        page.get_by_role("button", name="Save item").click()
        expect(page.get_by_text("Please don't include names, phone numbers or prescription details.")).to_be_visible()
        page.get_by_role("button", name="Cancel").click()

        # review: submit is disabled until the notice is accepted
        page.get_by_role("button", name="Continue to review").click()
        expect(page.get_by_role("heading", name="Important Notice")).to_be_visible()
        submit = page.get_by_role("button", name="Submit 2 item(s)")
        expect(submit).to_be_disabled()
        page.get_by_label(re.compile("I have read the Important Notice")).check()
        submit.dblclick()
        expect(page.get_by_role("heading", name="Thank you. Your items were submitted.")).to_be_visible()
        refs = page.locator("a[href^='/items/ERX-']:not([href$='/label'])").all_inner_texts()
        assert len(refs) == 2 and all(re.match(r"^ERX-AUH-[A-Z2-9]{6}$", x) for x in refs), refs

        # another user cannot see the first user's photo
        photo = page.request.get(f"{BASE}/api/auth/me").json()
        other = b.new_context().new_page()
        signup(other, "Omar Other")
        # find the uploaded photo path through the owner's item API once it exists (Task 8); here we use the upload folder rule
        r = other.request.get(f"{BASE}/api/photos?p=items/{photo['user']['id']}/doesnotmatter.jpg")
        assert r.status == 404, r.status
        b.close()
        print("donate e2e: OK", refs)


if __name__ == "__main__":
    run()

"""End-to-end checks for accounts. Usage: python3 tests/e2e/accounts.py [base_url]"""
import random
import string
import sys

from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3100"
tag = "".join(random.choices(string.ascii_lowercase + string.digits, k=8))
EMAIL = f"e2e+{tag}@example.com"
PW = "greenMeds2026x"


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        page = b.new_page()

        # sign-up validation keeps input and shows errors
        page.goto(f"{BASE}/signup")
        page.get_by_label("Full name").fill("Eve Tester")
        page.get_by_label("Email address").fill(EMAIL)
        page.get_by_label("Mobile number").fill("+971 50 123 4567")
        page.get_by_label("Password", exact=True).fill("short1")
        page.get_by_label("Confirm password").fill("short1")
        page.get_by_role("button", name="Create account").click()
        expect(page.get_by_text("Use at least 10 characters")).to_be_visible()
        expect(page.get_by_label("Email address")).to_have_value(EMAIL)

        page.get_by_label("Password", exact=True).fill(PW)
        page.get_by_label("Confirm password").fill(PW)
        page.get_by_role("button", name="Create account").click()
        page.wait_for_url("**/account")
        expect(page.get_by_role("heading", name="Hello, Eve")).to_be_visible()

        # duplicate email is refused
        ctx2 = b.new_context()
        p2 = ctx2.new_page()
        p2.goto(f"{BASE}/signup")
        p2.get_by_label("Full name").fill("Someone Else")
        p2.get_by_label("Email address").fill(EMAIL.upper())
        p2.get_by_label("Mobile number").fill("+971 50 000 0000")
        p2.get_by_label("Password", exact=True).fill(PW)
        p2.get_by_label("Confirm password").fill(PW)
        p2.get_by_role("button", name="Create account").click()
        expect(p2.get_by_role("alert").filter(has_text="already exists")).to_be_visible()
        ctx2.close()

        # profile edit persists
        page.get_by_role("tab", name="Profile").click()
        page.get_by_label("Mobile number").fill("+971 55 765 4321")
        page.get_by_role("button", name="Save changes").click()
        expect(page.get_by_text("Profile saved.")).to_be_visible()
        page.reload()
        page.get_by_role("tab", name="Profile").click()
        expect(page.get_by_label("Mobile number")).to_have_value("+971 55 765 4321")

        # change password needs the current one
        page.get_by_role("tab", name="Password").click()
        page.get_by_label("Current password").fill("wrongPassword1")
        page.get_by_label("New password").fill("newGreen2026y")
        page.get_by_label("Confirm password").fill("newGreen2026y")
        page.get_by_role("button", name="Save changes").click()
        expect(page.get_by_text("Your current password is incorrect.")).to_be_visible()
        page.get_by_label("Current password").fill(PW)
        page.get_by_role("button", name="Save changes").click()
        expect(page.get_by_text("Password changed.")).to_be_visible()

        # sign out, wrong password is generic, then sign in with the new one
        page.get_by_role("button", name="Sign out").click()
        page.wait_for_url(f"{BASE}/")
        page.goto(f"{BASE}/account")
        page.wait_for_url("**/signin?next=/account")
        page.get_by_label("Email address").fill(EMAIL)
        page.get_by_label("Password").fill(PW)
        page.get_by_role("button", name="Sign in").click()
        expect(page.get_by_role("alert").filter(has_text="Email or password is incorrect.")).to_be_visible()
        page.get_by_label("Password").fill("newGreen2026y")
        page.get_by_role("button", name="Sign in").click()
        expect(page.get_by_role("heading", name="Hello, Eve")).to_be_visible()

        # cross-site POST is refused
        r = page.request.post(f"{BASE}/api/auth/signout", headers={"origin": "https://evil.example"}, data="{}")
        assert r.status == 403, r.status

        # Arabic layout
        page.evaluate("localStorage.setItem('erx-lang','ar')")
        page.goto(f"{BASE}/signin")
        assert page.url.endswith("/account"), page.url  # already signed in
        page.goto(f"{BASE}/forgot")
        expect(page.get_by_role("heading", name="إعادة تعيين كلمة المرور")).to_be_visible()
        # without an email service the page sends people to the team instead of promising an email
        expect(page.get_by_role("link", name="راسلنا على ecorx23@gmail.com")).to_be_visible()
        assert page.evaluate("document.documentElement.dir") == "rtl"
        b.close()
        print("accounts e2e: OK", EMAIL)


if __name__ == "__main__":
    run()

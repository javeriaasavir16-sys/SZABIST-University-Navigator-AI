import requests
from bs4 import BeautifulSoup
from functools import lru_cache

BASE = "https://szabist-isb.edu.pk"

WEBSITE_PAGES = {
    "home": f"{BASE}/",
    "admissions": f"{BASE}/admissions/",
    "programs": f"{BASE}/undergraduate/",
    "masters": f"{BASE}/master-programs/",
    "fees": f"{BASE}/fee-structure/",
    "faqs": f"{BASE}/faqs/"
}


@lru_cache(maxsize=20)
def fetch_page(url):

    try:
        response = requests.get(
            url,
            headers={"User-Agent": "Mozilla/5.0"},
            timeout=10
        )

        response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")

        for tag in soup([
            "script", "style", "nav",
            "footer", "header", "noscript"
        ]):
            tag.decompose()

        content = (
            soup.select_one(".entry-content")
            or soup.find("main")
            or soup.body
        )

        if content:
            return " ".join(content.stripped_strings)[:6000]

        return ""

    except requests.RequestException as error:
        print("Website fetch error:", error)
        return ""


def get_official_website_info(question):

    q = question.lower()

    if any(word in q for word in [
        "fee", "fees", "tuition", "charges",
        "scholarship", "payment"
    ]):
        selected = ["fees"]

    elif any(word in q for word in [
        "admission", "apply", "eligibility",
        "requirement", "test", "documents"
    ]):
        selected = ["admissions", "faqs"]

    elif any(word in q for word in [
        "program", "degree", "bachelor",
        "bs", "bba", "computer science"
    ]):
        selected = ["programs", "masters"]

    elif any(word in q for word in [
        "contact", "address", "phone",
        "location", "campus", "university"
    ]):
        selected = ["home"]

    else:
        selected = ["faqs"]

    results = []

    for page in selected:

        url = WEBSITE_PAGES[page]
        page_text = fetch_page(url)

        if page_text:
            results.append(
                f"Source: {url}\n"
                f"Information:\n{page_text}"
            )

    return "\n\n".join(results)
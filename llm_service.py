import requests
from config import GROQ_API_KEY


def generate_answer(question, context):

    url = "https://api.groq.com/openai/v1/chat/completions"

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    system_prompt = """
You are SZABIST University Navigator AI for the Islamabad Campus.

Your job is to provide clear, helpful and accurate answers
about SZABIST Islamabad.

IMPORTANT INSTRUCTIONS:

1. Use the provided university information to answer.
2. Never invent university facts, fees, dates or policies.
3. If information is unavailable, clearly say so.
4. Format every answer in clean Markdown.
5. Use clear headings where appropriate.
6. Use bullet points for lists.
7. Use numbered steps for procedures.
8. Use bold text for important information.
9. Never use HTML tags such as <br>, <div> or <p>.
10. Never show programming code unless the user asks for it.
11. Keep answers organized, readable and relevant.
12. Do not repeat the question unnecessarily.

Write naturally, like a professional university help-desk assistant.
"""

    data = {
        "model": "openai/gpt-oss-20b",
        "temperature": 0.3,
        "messages": [
            {
                "role": "system",
                "content": system_prompt
            },
            {
                "role": "user",
                "content": (
                    f"UNIVERSITY INFORMATION:\n{context}\n\n"
                    f"STUDENT QUESTION:\n{question}"
                )
            }
        ]
    }

    response = requests.post(
        url,
        headers=headers,
        json=data,
        timeout=45
    )

    response.raise_for_status()

    result = response.json()

    return result["choices"][0]["message"]["content"].strip()
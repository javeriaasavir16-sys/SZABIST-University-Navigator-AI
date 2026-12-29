from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import re
import subprocess
from pathlib import Path

from models.schemas import ChatRequest, ChatResponse
from services.pinecone_service import search_university_info
from services.llm_service import generate_answer
from services.website_service import get_official_website_info


app = FastAPI(
    title="SZABIST University Navigator AI",
    description="University Assistance Chatbot",
    version="1.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


CPP_PROGRAM = (
    Path(__file__).resolve().parent
    / "cpp"
    / "chatbot_dsa.exe"
)


def process_with_cpp(question):
    try:
        result = subprocess.run(
            [str(CPP_PROGRAM)],
            input=question + "\n",
            capture_output=True,
            text=True,
            timeout=10,
            check=True
        )

        for line in result.stdout.splitlines():
            if line.startswith("CATEGORY="):
                return line.split("=", 1)[1].strip()

        return "general"

    except Exception as error:
        print("C++ Integration Error:", error)
        return "general"


@app.get("/")
def home():
    return {
        "message": "SZABIST University Navigator AI is running!"
    }


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    question = request.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    # STEP 1: C++ DSA Processing
    category = process_with_cpp(question)
    print("C++ Detected Category:", category)

    pinecone_context = ""
    website_context = ""
    sources = []

    # STEP 2: Pinecone Search
    try:
        results = search_university_info(question)

        if results:
            pinecone_context = "\n".join(results)

    except Exception as error:
        print("Pinecone Error:", error)

    # STEP 3: Official Website Search
    try:
        website_context = get_official_website_info(question)

        sources = list(dict.fromkeys(
            re.findall(
                r"Source:\s*(https?://\S+)",
                website_context
            )
        ))

    except Exception as error:
        print("Website Error:", error)

    # STEP 4: Combine Context
    context = f"""
QUESTION CATEGORY IDENTIFIED BY C++ DSA:
{category}

PINECONE UNIVERSITY INFORMATION:
{pinecone_context}

OFFICIAL SZABIST WEBSITE INFORMATION:
{website_context}
"""

    # STEP 5: Check Information
    if not pinecone_context.strip() and not website_context.strip():
        return ChatResponse(
            answer="Sorry, I could not find verified information for this question.",
            session_id=request.session_id,
            sources=[]
        )

    # STEP 6: Generate AI Answer
    try:
        answer = generate_answer(question, context)

        return ChatResponse(
            answer=answer,
            session_id=request.session_id,
            sources=sources
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"AI response generation failed: {str(error)}"
        )
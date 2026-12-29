import os
from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")

INDEX_NAME = "szabistuniversity"
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
from pinecone import Pinecone, EmbedQuery
from config import PINECONE_API_KEY, INDEX_NAME

pc = Pinecone(api_key=PINECONE_API_KEY)
index = pc.index(INDEX_NAME)


def search_university_info(question):
    try:
        results = index.documents.search(
            namespace="",
            top_k=3,
            score_by=[
                EmbedQuery(
                    field="chunk_text",
                    query=question
                )
            ],
            include_fields=["chunk_text", "title"]
        )

        return [
            match.get("chunk_text", "")
            for match in results.matches
        ]

    except Exception as error:
        print("Pinecone Search Error:", error)
        return []
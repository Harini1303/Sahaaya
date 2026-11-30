from openai import OpenAI

from app.core.config import settings

with OpenAI(
    api_key=settings.GROQ_API_KEY.get_secret_value(),
    base_url=settings.GROQ_BASE_URL,
    timeout=settings.GROQ_TIMEOUT,
    max_retries=0,
) as client:

    response = client.chat.completions.create(

        model=settings.GROQ_MODEL,

        messages=[
            {
                "role": "user",
                "content": (
                    "Reply with exactly: "
                    "Sahaaya Groq integration is working!"
                ),
            },
        ],

        max_completion_tokens=512,
    )

    print(
        response.choices[0].message.content
    )
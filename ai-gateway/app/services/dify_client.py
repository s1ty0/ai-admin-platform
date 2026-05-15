import httpx
from app.config import settings


async def dify_chat_stream(messages: list, user_id: str, session_id: str | None = None):
    api_key = settings.dify_chat_app_key or settings.dify_api_key
    url = f"{settings.dify_api_url}/chat-messages"

    query = messages[-1]["content"] if messages else ""
    payload = {
        "inputs": {},
        "query": query,
        "response_mode": "streaming",
        "user": f"user-{user_id}",
    }
    if session_id:
        payload["conversation_id"] = session_id

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        async with client.stream("POST", url, json=payload, headers=headers) as response:
            if response.status_code != 200:
                error_body = await response.aread()
                raise Exception(f"Dify API error: {response.status_code} - {error_body.decode()}")

            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    data_str = line[6:]
                    if data_str.strip() == "[DONE]":
                        break
                    yield data_str


async def dify_workflow_run(inputs: dict, user_id: str):
    api_key = settings.dify_workflow_app_key or settings.dify_api_key
    url = f"{settings.dify_api_url}/workflows/run"

    payload = {
        "inputs": inputs,
        "response_mode": "blocking",
        "user": f"user-{user_id}",
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(url, json=payload, headers=headers)
        if response.status_code != 200:
            error_body = response.text
            raise Exception(f"Dify Workflow error: {response.status_code} - {error_body}")
        return response.json()


async def dify_rag_query(query: str, user_id: str):
    api_key = settings.dify_rag_app_key or settings.dify_api_key
    url = f"{settings.dify_api_url}/chat-messages"

    payload = {
        "inputs": {},
        "query": query,
        "response_mode": "blocking",
        "user": f"user-{user_id}",
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(url, json=payload, headers=headers)
        if response.status_code != 200:
            error_body = response.text
            raise Exception(f"Dify RAG error: {response.status_code} - {error_body}")
        return response.json()


async def zhipu_chat_stream(messages: list):
    url = "https://open.bigmodel.cn/api/paas/v4/chat/completions"
    api_key = settings.zhipu_api_key

    if not api_key:
        async for chunk in mock_stream(messages):
            yield chunk
        return

    payload = {
        "model": "glm-4-flash",
        "messages": messages,
        "stream": True,
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        async with client.stream("POST", url, json=payload, headers=headers) as response:
            if response.status_code != 200:
                error_body = await response.aread()
                print(f"[Zhipu API] Error {response.status_code}: {error_body.decode()}")
                async for chunk in mock_stream(messages):
                    yield chunk
                return

            async for line in response.aiter_lines():
                if line.startswith("data:"):
                    data_str = line[5:].strip()
                    if data_str == "[DONE]":
                        break
                    yield data_str


async def mock_stream(messages: list):
    last_msg = messages[-1]["content"] if messages else ""
    mock_response = f'这是一个Mock回复。你说的是："{last_msg}"。如果你配置了Dify或智谱API Key，我会给你更智能的回答！'

    import json

    chunk_size = 2
    for i in range(0, len(mock_response), chunk_size):
        content = mock_response[i : i + chunk_size]
        yield json.dumps({"choices": [{"delta": {"content": content}}]})

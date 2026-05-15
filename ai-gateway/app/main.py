from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, Field
from typing import Optional, Any
import json

from app.config import settings
from app.services.dify_client import dify_chat_stream, zhipu_chat_stream, dify_rag_query
from app.services.text_to_sql import text_to_sql, generate_sql_optimization
from app.services.analysis import generate_analysis_report

app = FastAPI(
    title="AI Gateway",
    description="智能运营管理平台 - AI网关服务",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    body = await request.body()
    try:
        body_str = body.decode("utf-8")
    except Exception:
        body_str = "<decode failed>"
    print(f"[422 Validation Error] Path: {request.url.path}")
    print(f"[422 Validation Error] Body: {body_str}")
    print(f"[422 Validation Error] Errors: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors(), "body": body_str},
    )


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    user_id: str | int = "anonymous"
    session_id: Optional[str] = None

    model_config = {"coerce_numbers_to_str": True}


class TextToSqlRequest(BaseModel):
    query: str
    user_id: str | int = "anonymous"

    model_config = {"coerce_numbers_to_str": True}


class AnalysisRequest(BaseModel):
    type: str = "operations"
    params: Optional[dict] = Field(default_factory=dict)
    user_id: str | int = "anonymous"

    model_config = {"coerce_numbers_to_str": True}


class RagQueryRequest(BaseModel):
    query: str
    user_id: str | int = "anonymous"

    model_config = {"coerce_numbers_to_str": True}


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-gateway"}


@app.post("/api/ai/chat")
async def chat(req: ChatRequest):
    use_dify = bool(settings.dify_chat_app_key or settings.dify_api_key)

    messages_raw = [{"role": m.role, "content": m.content} for m in req.messages]

    async def stream_generator():
        try:
            if use_dify:
                async for chunk in dify_chat_stream(messages_raw, str(req.user_id), req.session_id):
                    yield f"data: {chunk}\n\n"
            else:
                async for chunk in zhipu_chat_stream(messages_raw):
                    yield f"data: {chunk}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            error_data = json.dumps({"error": str(e)})
            yield f"data: {error_data}\n\n"

    return StreamingResponse(
        stream_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/ai/text-to-sql")
async def text_to_sql_endpoint(req: TextToSqlRequest):
    result = await text_to_sql(req.query, str(req.user_id))
    return result


@app.post("/api/ai/sql-optimize")
async def sql_optimize_endpoint(req: TextToSqlRequest):
    result = await generate_sql_optimization(req.query, str(req.user_id))
    return result


@app.post("/api/ai/analysis")
async def analysis_endpoint(req: AnalysisRequest):
    params = req.params or {}
    result = await generate_analysis_report(req.type, params, str(req.user_id))
    return result


@app.post("/api/ai/rag-query")
async def rag_query_endpoint(req: RagQueryRequest):
    use_dify = bool(settings.dify_rag_app_key or settings.dify_api_key)

    try:
        if use_dify:
            result = await dify_rag_query(req.query, str(req.user_id))
            answer = result.get("answer", "")
            return {"success": True, "answer": answer, "source": "dify_rag"}
        else:
            messages = [
                {"role": "system", "content": "你是一个企业文档检索助手。请根据用户的问题，提供准确的回答。如果信息不足，请如实说明。"},
                {"role": "user", "content": req.query},
            ]
            answer = ""
            async for chunk in zhipu_chat_stream(messages):
                try:
                    data = json.loads(chunk)
                    content = data.get("choices", [{}])[0].get("delta", {}).get("content", "")
                    answer += content
                except (json.JSONDecodeError, IndexError, KeyError):
                    continue
            return {"success": True, "answer": answer, "source": "ai_direct"}
    except Exception as e:
        return {"success": False, "error": str(e)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload=True)

"""
AI Provider Chain — 多模型降级策略

设计模式：责任链 (Chain of Responsibility)
降级顺序：Dify → 智谱 → Mock

每个 provider 失败后自动尝试下一个，并记录降级日志。
"""

import json
import time
from typing import AsyncGenerator
from app.config import settings
from app.services.dify_client import dify_chat_stream, zhipu_chat_stream, mock_stream


class ProviderResult:
    def __init__(self, provider: str, success: bool, error: str | None = None):
        self.provider = provider
        self.success = success
        self.error = error
        self.start_time = time.time()
        self.token_count = 0


async def chat_with_fallback(
    messages: list,
    user_id: str,
    session_id: str | None = None,
) -> AsyncGenerator[str, None]:
    """
    带降级的流式对话。
    尝试顺序：Dify → 智谱 → Mock
    """
    providers = _get_provider_chain()
    last_error = None

    for provider_name, provider_fn in providers:
        try:
            print(f"[AI Chain] Trying provider: {provider_name}")
            async for chunk in provider_fn(messages, user_id, session_id):
                yield chunk
            # 成功，记录使用的 provider
            yield json.dumps({"_meta": {"provider": provider_name}})
            return
        except Exception as e:
            last_error = e
            print(f"[AI Chain] Provider {provider_name} failed: {e}, trying next...")
            continue

    # 所有 provider 都失败
    error_msg = f"All AI providers failed. Last error: {last_error}"
    print(f"[AI Chain] {error_msg}")
    yield json.dumps({"error": error_msg})


def _get_provider_chain() -> list[tuple[str, object]]:
    """根据配置动态构建 provider 链"""
    chain = []

    # Dify (如果配置了 key)
    if settings.dify_chat_app_key or settings.dify_api_key:
        chain.append(("dify", _dify_provider))

    # 智谱 (如果配置了 key)
    if settings.zhipu_api_key:
        chain.append(("zhipu", _zhipu_provider))

    # Mock 兜底（始终可用）
    chain.append(("mock", _mock_provider))

    return chain


async def _dify_provider(messages: list, user_id: str, session_id: str | None):
    async for chunk in dify_chat_stream(messages, user_id, session_id):
        yield chunk


async def _zhipu_provider(messages: list, user_id: str, _session_id: str | None):
    async for chunk in zhipu_chat_stream(messages):
        yield chunk


async def _mock_provider(messages: list, _user_id: str, _session_id: str | None):
    async for chunk in mock_stream(messages):
        yield chunk


# Token 计量（简单估算）
def estimate_tokens(text: str) -> int:
    """粗略估算 token 数（中文约 1.5 字/token，英文约 4 字符/token）"""
    chinese_chars = sum(1 for c in text if '\u4e00' <= c <= '\u9fff')
    other_chars = len(text) - chinese_chars
    return int(chinese_chars * 1.5 + other_chars / 4)

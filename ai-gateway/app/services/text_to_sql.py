import json
import sqlite3
from app.config import settings


DB_SCHEMA = """
Tables in the database:
1. users (id, username, email, role, status, created_at, updated_at)
2. orders (id, user_id, product_name, amount, status, created_at)
3. analytics (id, date, page_views, unique_visitors, bounce_rate, avg_duration, source, created_at)
4. chat_logs (id, user_id, session_id, role, content, tokens_used, created_at)
5. documents (id, title, content, category, file_path, created_at, updated_at)
"""


def get_db():
    conn = sqlite3.connect(settings.sqlite_db_path)
    conn.row_factory = sqlite3.Row
    return conn


async def text_to_sql(query: str, user_id: str) -> dict:
    from app.services.dify_client import dify_workflow_run, zhipu_chat_stream

    prompt = f"""你是一个SQL专家。根据用户的自然语言问题，生成对应的SQLite SQL查询语句。

{DB_SCHEMA}

规则：
1. 只返回纯SQL语句，不要包含任何解释
2. 使用SQLite语法
3. 如果无法理解问题，返回 "INVALID_QUERY"
4. 注意SQL注入防护，不要生成危险操作（DROP, DELETE无WHERE等）

用户问题：{query}

SQL语句："""

    messages = [{"role": "user", "content": prompt}]

    sql_result = ""
    try:
        if settings.dify_workflow_app_key:
            result = await dify_workflow_run(
                {"query": query, "schema": DB_SCHEMA}, user_id
            )
            sql_result = result.get("data", {}).get("outputs", {}).get("sql", "")
        else:
            async for chunk in zhipu_chat_stream(messages):
                try:
                    data = json.loads(chunk)
                    content = data.get("choices", [{}])[0].get("delta", {}).get("content", "")
                    sql_result += content
                except (json.JSONDecodeError, IndexError, KeyError):
                    continue
    except Exception as e:
        return {"success": False, "error": f"AI生成SQL失败: {str(e)}"}

    sql_result = sql_result.strip()
    if sql_result.startswith("```sql"):
        sql_result = sql_result[6:]
    if sql_result.startswith("```"):
        sql_result = sql_result[3:]
    if sql_result.endswith("```"):
        sql_result = sql_result[:-3]
    sql_result = sql_result.strip()

    if sql_result == "INVALID_QUERY" or not sql_result:
        return {"success": False, "error": "无法理解您的问题，请换一种方式描述"}

    try:
        conn = get_db()
        cursor = conn.execute(sql_result)
        columns = [desc[0] for desc in cursor.description] if cursor.description else []
        rows = [dict(zip(columns, row)) for row in cursor.fetchall()]
        conn.close()

        return {
            "success": True,
            "sql": sql_result,
            "columns": columns,
            "data": rows,
            "total": len(rows),
        }
    except Exception as e:
        return {
            "success": False,
            "sql": sql_result,
            "error": f"SQL执行失败: {str(e)}",
        }


async def generate_sql_optimization(sql: str, user_id: str) -> dict:
    from app.services.dify_client import zhipu_chat_stream

    prompt = f"""你是一个数据库优化专家。请分析以下SQL语句，给出优化建议：

SQL: {sql}

请从以下方面分析：
1. 索引建议
2. 查询优化
3. 潜在问题

以简洁的中文回答。"""

    messages = [{"role": "user", "content": prompt}]
    result = ""

    async for chunk in zhipu_chat_stream(messages):
        try:
            data = json.loads(chunk)
            content = data.get("choices", [{}])[0].get("delta", {}).get("content", "")
            result += content
        except (json.JSONDecodeError, IndexError, KeyError):
            continue

    return {"optimization": result}

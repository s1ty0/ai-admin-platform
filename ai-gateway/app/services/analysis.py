import json
from app.services.dify_client import dify_workflow_run, zhipu_chat_stream


async def generate_analysis_report(analysis_type: str, params: dict, user_id: str) -> dict:
    if analysis_type == "operations":
        return await _operations_analysis(params, user_id)
    elif analysis_type == "user_behavior":
        return await _user_behavior_analysis(params, user_id)
    elif analysis_type == "revenue":
        return await _revenue_analysis(params, user_id)
    else:
        return await _general_analysis(params, user_id)


async def _operations_analysis(params: dict, user_id: str) -> dict:
    if params.get("use_dify_workflow"):
        try:
            result = await dify_workflow_run(
                {
                    "analysis_type": "operations",
                    "time_range": params.get("time_range", "30d"),
                    "metrics": json.dumps(params.get("metrics", [])),
                },
                user_id,
            )
            return {
                "success": True,
                "report": result.get("data", {}).get("outputs", {}).get("report", ""),
                "source": "dify_workflow",
            }
        except Exception:
            pass

    prompt = f"""你是一个资深运营分析师。基于以下数据，生成一份运营洞察报告：

时间范围：{params.get('time_range', '近30天')}
关键指标：{json.dumps(params.get('metrics', {}), ensure_ascii=False)}

请包含以下内容：
1. 核心指标概览
2. 趋势分析
3. 问题识别
4. 优化建议
5. 下一步行动建议

用中文回答，格式清晰。"""

    messages = [{"role": "user", "content": prompt}]
    report = ""

    async for chunk in zhipu_chat_stream(messages):
        try:
            data = json.loads(chunk)
            content = data.get("choices", [{}])[0].get("delta", {}).get("content", "")
            report += content
        except (json.JSONDecodeError, IndexError, KeyError):
            continue

    return {"success": True, "report": report, "source": "ai_direct"}


async def _user_behavior_analysis(params: dict, user_id: str) -> dict:
    prompt = f"""分析用户行为数据，提供洞察：

数据概要：{json.dumps(params.get('data_summary', {}), ensure_ascii=False)}
时间范围：{params.get('time_range', '近7天')}

请分析：
1. 用户活跃度趋势
2. 用户留存情况
3. 关键行为路径
4. 改进建议"""

    messages = [{"role": "user", "content": prompt}]
    report = ""

    async for chunk in zhipu_chat_stream(messages):
        try:
            data = json.loads(chunk)
            content = data.get("choices", [{}])[0].get("delta", {}).get("content", "")
            report += content
        except (json.JSONDecodeError, IndexError, KeyError):
            continue

    return {"success": True, "report": report, "source": "ai_direct"}


async def _revenue_analysis(params: dict, user_id: str) -> dict:
    prompt = f"""分析营收数据，提供洞察：

营收概要：{json.dumps(params.get('revenue_data', {}), ensure_ascii=False)}
时间范围：{params.get('time_range', '近30天')}

请分析：
1. 营收趋势
2. 收入构成
3. 增长驱动因素
4. 风险预警
5. 增长建议"""

    messages = [{"role": "user", "content": prompt}]
    report = ""

    async for chunk in zhipu_chat_stream(messages):
        try:
            data = json.loads(chunk)
            content = data.get("choices", [{}])[0].get("delta", {}).get("content", "")
            report += content
        except (json.JSONDecodeError, IndexError, KeyError):
            continue

    return {"success": True, "report": report, "source": "ai_direct"}


async def _general_analysis(params: dict, user_id: str) -> dict:
    prompt = f"""请对以下数据进行综合分析：

数据：{json.dumps(params, ensure_ascii=False)}

请提供：
1. 数据概览
2. 关键发现
3. 建议措施"""

    messages = [{"role": "user", "content": prompt}]
    report = ""

    async for chunk in zhipu_chat_stream(messages):
        try:
            data = json.loads(chunk)
            content = data.get("choices", [{}])[0].get("delta", {}).get("content", "")
            report += content
        except (json.JSONDecodeError, IndexError, KeyError):
            continue

    return {"success": True, "report": report, "source": "ai_direct"}

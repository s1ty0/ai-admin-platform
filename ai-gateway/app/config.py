from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    dify_api_url: str = "https://api.dify.ai/v1"
    dify_api_key: str = ""
    dify_chat_app_key: str = ""
    dify_workflow_app_key: str = ""
    dify_rag_app_key: str = ""
    zhipu_api_key: str = ""
    sqlite_db_path: str = "../server/data/database.sqlite"
    host: str = "0.0.0.0"
    port: int = 8000

    class Config:
        env_file = ".env"


settings = Settings()

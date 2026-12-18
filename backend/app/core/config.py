from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    netra_env: str = "development"
    netra_org_name: str = "Institutional Security Operations"
    netra_lab_name: str = "Central Computer Laboratory"

    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    log_level: str = "INFO"

    database_url: str = "sqlite:///./netra_dev.db"

    jwt_secret_key: str = "dev-only-override-via-env"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60
    enable_demo_auth: bool = True

    wazuh_enabled: bool = False
    wazuh_api_url: str = "https://wazuh-manager.internal:55000"
    wazuh_api_user: str = ""
    wazuh_api_password: str = ""
    wazuh_verify_ssl: bool = True

    suricata_enabled: bool = False
    suricata_eve_log_path: str = "/var/log/suricata/eve.json"

    nmap_enabled: bool = False
    nmap_authorized_cidr: str = "10.24.10.0/24"

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

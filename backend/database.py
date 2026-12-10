import os
import atexit

from pathlib import Path
from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

load_dotenv(Path(__file__).resolve().parent / ".env")

# PostgreSQL connection pool
pool = ConnectionPool(
    conninfo=os.environ["DATABASE_URL"],
    min_size=0,
    max_size=5,
    max_idle=60,
    max_lifetime=1800,
    timeout=15,
    close_returns=True,
    check=ConnectionPool.check_connection,
    kwargs={
        "row_factory": dict_row,
        "connect_timeout": 10,
        "autocommit": False
    },
    open=True
)

def get_db_connection():
    return pool.getconn()

# Release resources when the application shuts down
atexit.register(pool.close)
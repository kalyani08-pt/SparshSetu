import os
import pymysql
from database import get_db_connection

def setup_cloud_db():
    print("Connecting to local MySQL...")
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # 1. Users Table
        print("Creating users table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                clerk_id VARCHAR(255) PRIMARY KEY,
                full_name VARCHAR(100) NOT NULL,
                email VARCHAR(255) NOT NULL,
                profile_image_url TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)

        # 2. Posts Table
        print("Creating posts table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS posts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                title VARCHAR(255) NOT NULL,
                category VARCHAR(50) NOT NULL,
                description TEXT NOT NULL,
                target_amount DECIMAL(10, 2) DEFAULT 0.00,
                raised_amount DECIMAL(10, 2) DEFAULT 0.00,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(clerk_id) ON DELETE CASCADE
            );
        """)

        # 3. Comments Table
        print("Creating comments table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS comments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                post_id INT NOT NULL,
                user_id VARCHAR(255) NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(clerk_id) ON DELETE CASCADE
            );
        """)

        conn.commit()
        cursor.close()
        conn.close()

        print("\n=========================================================")
        print("✅ ALL TABLES CREATED SUCCESSFULLY IN 'sparshsetu_db'!")
        print("=========================================================\n")

    except Exception as err:
        print(f"\n❌ MySQL Connection Error: {err}\n")

if __name__ == "__main__":
    setup_cloud_db()
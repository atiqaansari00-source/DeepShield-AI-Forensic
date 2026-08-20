import mysql.connector

DB_NAME = "deepshield_db"

# 🔹 COMMON CONNECTION FUNCTION
def get_connection(db=None):
    return mysql.connector.connect(
        host='localhost',
        user='root',
        password='',
        database=db
    )

# 🔹 CREATE DATABASE
def create_database():
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {DB_NAME}")
        conn.commit()

        print(f"✅ Database '{DB_NAME}' created successfully")

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


# 🔹 CREATE TABLES
def create_tables():
    conn = None
    cursor = None
    try:
        conn = get_connection(DB_NAME)
        cursor = conn.cursor()

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INT PRIMARY KEY AUTO_INCREMENT,
            username VARCHAR(255) UNIQUE,
            password VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB;
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS scans (
            id INT PRIMARY KEY AUTO_INCREMENT,
            case_id VARCHAR(255) UNIQUE,
            file_name VARCHAR(255),
            file_type VARCHAR(255),
            verdict VARCHAR(255),
            confidence FLOAT,
            hash VARCHAR(255),
            processing_time VARCHAR(255),
            date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            user_id INT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB;
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT,
            sound TINYINT(1),
            theme VARCHAR(255),
            ai_enabled TINYINT(1),
            auto_chat TINYINT(1),
            history_limit INT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB;
        """)

        conn.commit()
        print(f"✅ Tables created successfully")

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


# 🔹 INSERT DEFAULT USER
def insert_default_user():
    conn = None
    cursor = None
    try:
        conn = get_connection(DB_NAME)
        cursor = conn.cursor()

        cursor.execute(
            "INSERT INTO users (username, password) VALUES (%s, %s)",
            ("admin", "deepshield@123")
        )
        conn.commit()

        print("✅ Default user inserted successfully")

    except mysql.connector.IntegrityError:
        print("⚠ Default user already exists")

    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


# 🔹 RUN ALL
if __name__ == "__main__":
    create_database()
    create_tables()
    insert_default_user()
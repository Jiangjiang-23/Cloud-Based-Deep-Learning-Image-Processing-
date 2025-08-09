-- -- Initial database setup
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -- Example tables (replace with your actual schema)
-- CREATE TABLE IF NOT EXISTS users (
--     id SERIAL PRIMARY KEY,
--     username VARCHAR(80) UNIQUE NOT NULL,
--     email VARCHAR(120) UNIQUE NOT NULL,
--     password_hash VARCHAR(255) NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-- );

-- -- Add indexes
-- CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
-- CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
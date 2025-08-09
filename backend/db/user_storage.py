import json
import os

DATA_FILE = os.path.join("data", "users.json")

def load_users():
    if not os.path.exists(DATA_FILE):
        return []
    with open(DATA_FILE, 'r', encoding='utf-8') as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []

def save_users(users):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(users, f, indent=4)

def add_user(user_dict):
    users = load_users()
    users.append(user_dict)
    save_users(users)

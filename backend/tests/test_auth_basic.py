import json
from flask_jwt_extended import create_access_token

def test_register_login_profile_flow(client, app, patch_mongo):
    r = client.post("/api/register", json={
        "username": "bob",
        "email": "bob@test.com",
        "password": "secret1",
        "password_confirm": "secret1"
    })
    assert r.status_code == 201
    token = r.get_json()["token"]

    r = client.post("/api/login", json={"email":"bob@test.com","password":"secret1"})
    assert r.status_code == 200
    data = r.get_json()
    assert "token" in data and data["user"]["email"] == "bob@test.com"

def test_login_wrong_password(client, patch_mongo, app):
    auth = __import__("app.routes.auth", fromlist=["*"])
    auth.mongo.db.users.insert_one({
        "_id":"uX","username":"x","email":"x@test.com",
        "password": auth.hash_password("goodpass"), "is_active":True
    })
    r = client.post("/api/login", json={"email":"x@test.com","password":"bad"})
    assert r.status_code == 401

def test_profile_get_put(client, token):
    # GET
    r = client.get("/api/profile", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    # PUT
    r = client.put("/api/profile",
                   headers={"Authorization": f"Bearer {token}"},
                   json={"organization":"OrgA"})
    assert r.status_code == 200
    assert r.get_json()["user"]["organization"] == "OrgA"

def test_logout(client, token):
    r = client.post("/api/logout", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200

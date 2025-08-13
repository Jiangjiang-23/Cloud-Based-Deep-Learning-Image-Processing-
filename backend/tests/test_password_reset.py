def test_send_and_verify_reset_code(client, patch_mongo):
    client.post("/api/register", json={
        "username":"tom","email":"tom@test.com","password":"p123456","password_confirm":"p123456"
    })

    r = client.post("/api/send-reset-code", json={"email":"tom@test.com"})
    assert r.status_code == 200

    auth = __import__("app.routes.auth", fromlist=["*"])
    u = auth.mongo.db.users.find_one({"email":"tom@test.com"})
    code = u.get("reset_code")
    assert code

    r = client.post("/api/verify-reset-code", json={
        "email":"tom@test.com","code":code,"new_password":"newpass","confirm_password":"newpass"
    })
    assert r.status_code == 200

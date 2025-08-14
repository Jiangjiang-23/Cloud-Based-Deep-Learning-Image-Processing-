# tests/test_preprocess.py
import os

def test_run_preprocess_and_history(client, token, tmp_path, app, test_username):
    h = {"Authorization": f"Bearer {token}"}

    r = client.post("/api/new-history", headers=h)
    assert r.status_code in (200, 201)
    hid = r.get_json()["history_id"]

    user = test_username
    root = app.config["UPLOAD_ROOT"]
    base = os.path.join(root, user, hid)

    for d in ("lr", "hr"):
        os.makedirs(os.path.join(base, d), exist_ok=True)
        with open(os.path.join(base, d, "a.tif"), "wb") as f:
            f.write(b"1")
        with open(os.path.join(base, d, "scan_settings.txt"), "w") as f:
            f.write("ok")

    r = client.post("/api/run_preprocess", headers=h, json={"history_id": hid})
    assert r.status_code in (200,202)

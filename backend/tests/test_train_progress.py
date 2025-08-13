def test_train_stage_and_progress(client, token, monkeypatch):
    h = {"Authorization": f"Bearer {token}"}
    r = client.post("/api/new-history", headers=h)
    hid = r.get_json()["history_id"]

    r = client.post("/api/train-stage", headers=h, json={"stage":"stage1","history_id":hid, "n_epochs":5})
    assert r.status_code == 200

    r = client.get("/api/train-progress", headers=h, query_string={"history_id":hid, "stage":"stage1"})
    assert r.status_code == 200
    data = r.get_json()
    assert data["total_epoch"] in (0,5)

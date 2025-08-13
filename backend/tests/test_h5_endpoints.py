import os

def test_h5_meta_and_slice(client, token, tiny_h5):
    h = {"Authorization": f"Bearer {token}"}
    # meta
    r = client.get("/api/h5-meta", headers=h, query_string={"h5_path": tiny_h5, "history_id":"history_001"})
    assert r.status_code == 200
    assert r.get_json()["shape"] == [3,4,5]

    # slice z=0
    r = client.get("/api/h5-slice", headers=h, query_string={
        "h5_path": tiny_h5, "history_id":"history_001", "axis":"z", "index":"0"
    })
    assert r.status_code == 200
    assert r.mimetype == "image/png"

# tests/test_upload_merge.py
import io
import hashlib

def test_upload_merge_flow(client, token, tmp_path, app):
    h = {"Authorization": f"Bearer {token}"}

    r = client.post("/api/new-history", headers=h)
    assert r.status_code in (200, 201)
    hid = r.get_json()["history_id"]

    lr_content = b"hello-world-this-is-a-large-file"
    lr_md5 = hashlib.md5(lr_content).hexdigest()

    r = client.post("/api/upload-chunk", headers=h, data={
        "historyId": hid, "fileId":"file1","fileName":"a.tif","folderType":"lr",
        "chunkIndex":"0","md5":"", "chunk": (io.BytesIO(lr_content[:10]), "p0.part")
    })
    assert r.status_code == 200

    r = client.post("/api/upload-chunk", headers=h, data={
        "historyId": hid, "fileId":"file1","fileName":"a.tif","folderType":"lr",
        "chunkIndex":"1","md5": lr_md5, "chunk": (io.BytesIO(lr_content[10:]), "p1.part")
    })
    assert r.status_code == 200

    r = client.post("/api/merge-chunks", headers=h, json={
        "historyId": hid, "fileId":"file1", "fileName":"a.tif",
        "folderType":"lr", "md5": lr_md5
    })
    assert r.status_code == 200

    hr_content = b"1"
    hr_md5 = hashlib.md5(hr_content).hexdigest()

    r = client.post("/api/upload-chunk", headers=h, data={
        "historyId": hid, "fileId":"fileX","fileName":"x.tif","folderType":"hr",
        "chunkIndex":"0","md5": hr_md5, "chunk": (io.BytesIO(hr_content), "hx.part")
    })
    assert r.status_code == 200

    r = client.post("/api/merge-chunks", headers=h, json={
        "historyId": hid, "fileId":"fileX", "fileName":"x.tif",
        "folderType":"hr", "md5": hr_md5
    })
    assert r.status_code == 200

    r = client.get("/api/upload-preview", headers=h, query_string={"history_id": hid})
    assert r.status_code == 200
    data = r.get_json()
    assert any(p.endswith(".tif") for p in data["lr_images"])

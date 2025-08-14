# tests/conftest.py
# -*- coding: utf-8 -*-

import os
import sys
import types
import importlib
import pytest
import h5py
import numpy as np

if "certifi" not in sys.modules:
    certifi_stub = types.ModuleType("certifi")
    certifi_stub.where = lambda: ""
    sys.modules["certifi"] = certifi_stub


BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

auth_module = importlib.import_module("app.routes.auth")

from flask import Flask
from flask_jwt_extended import JWTManager, create_access_token
from bson import ObjectId


class _InsertOneRes:
    def __init__(self, _id): self.inserted_id = _id


class FakeCollection:
    def __init__(self):
        self._docs = {}

    def _match(self, doc, q):
        for k, v in q.items():
            if isinstance(v, dict) and "$ne" in v:
                if doc.get(k) == v["$ne"]:
                    return False
            else:
                if doc.get(k) != v:
                    return False
        return True

    def find_one(self, q):
        for d in self._docs.values():
            if self._match(d, q):
                return d
        return None

    def insert_one(self, doc):
        _id = doc.get("_id")
        if _id is None:
            _id = ObjectId() 
        doc["_id"] = _id
        self._docs[str(_id)] = dict(doc)
        return _InsertOneRes(_id)

    def update_one(self, q, upd):
        d = self.find_one(q)
        if not d:
            return
        if "$set" in upd:
            for k, v in upd["$set"].items():
                d[k] = v
        if "$unset" in upd:
            for k in list(upd["$unset"].keys()):
                d.pop(k, None)


class FakeDB:
    def __init__(self):
        self.users = FakeCollection()


class FakeMongo:
    def __init__(self):
        self.db = FakeDB()


@pytest.fixture(autouse=True)
def patch_mongo(monkeypatch):
    fake = FakeMongo()
    monkeypatch.setattr(auth_module, "mongo", fake, raising=True)
    return fake


@pytest.fixture
def app(tmp_path, monkeypatch):
    app = Flask(__name__)
    app.config["TESTING"] = True
    app.config["JWT_SECRET_KEY"] = "test-secret"
    app.config["UPLOAD_ROOT"] = str(tmp_path / "uploads")
    os.makedirs(app.config["UPLOAD_ROOT"], exist_ok=True)

    JWTManager(app)
    app.register_blueprint(auth_module.auth_bp, url_prefix="/api")

    yield app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture(autouse=True)
def patch_side_effects(monkeypatch):

    monkeypatch.setattr(auth_module, "send_email", lambda *a, **k: None, raising=True)

    monkeypatch.setattr(auth_module, "run_registration",
                        lambda **kw: "ok (stubbed)", raising=True)

    monkeypatch.setattr(auth_module, "train_stage1_func",
                        lambda opt, dirs: None, raising=True)
    monkeypatch.setattr(auth_module, "train_stage2_func",
                        lambda opt, dirs: None, raising=True)

    class DummyProc:
        def __init__(self, target, args=(), kwargs=None):
            self._target = target
            self._args = args or ()
            self._alive = False
        def start(self):
            self._alive = True
            self._target(*self._args)
            self._alive = False
        def is_alive(self): return self._alive
        @property
        def pid(self): return 12345
        def join(self, timeout=None): pass
        def terminate(self): self._alive = False

    monkeypatch.setattr(auth_module, "Process", DummyProc, raising=True)

@pytest.fixture
def token_and_user(app):
    uid = ObjectId()
    user_doc = {
        "_id": uid,
        "username": "alice",
        "email": "alice@test.com",
        "password": auth_module.hash_password("pass123"),
        "is_active": True,
        "is_admin": False,
    }
    auth_module.mongo.db.users.insert_one(user_doc)
    with app.app_context():
        tok = create_access_token(identity=str(uid))
    return tok, user_doc

@pytest.fixture
def token(token_and_user):
    return token_and_user[0]


@pytest.fixture
def test_username(token_and_user):
    return token_and_user[1]["username"]


@pytest.fixture
def tiny_h5(tmp_path):
    """创建一个 3x4x5 的小体积 h5 数据集，供 /h5-meta /h5-slice 使用。"""
    p = tmp_path / "vol.h5"
    with h5py.File(p, "w") as f:
        f.create_dataset("data", data=np.arange(3 * 4 * 5).reshape(3, 4, 5))
    return str(p)

import multiprocessing as mp
mp.set_start_method("spawn", force=True)
from flask import Blueprint, request, send_file, jsonify, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from marshmallow import Schema, fields, ValidationError
from registration_stub import run_registration
from werkzeug.utils import secure_filename
from datetime import datetime, timedelta
from email.mime.text import MIMEText
from bson.objectid import ObjectId
from dotenv import load_dotenv 
from app import mongo
import bcrypt
import os
import re
import smtplib
import random
import glob
import json
import numpy as np
import h5py
import io
from bson import ObjectId
from urllib.parse import unquote
from PIL import Image
import shutil     
import hashlib
import torch
from app.Stage_train.Stage1_SuperResolution_SingleDim_1 import train as train_stage1_func
from app.Stage_train.Stage2_Correction_TwoDim_v2_1 import train as train_stage2_func
from multiprocessing import Process
import signal
import builtins
import base64
import traceback
import json, time
from flask import Response, stream_with_context
from multiprocessing import Queue as MPQueue



auth_bp = Blueprint('auth', __name__)


# === Schemas ===
class UserRegistrationSchema(Schema):
    username = fields.Str(required=True, validate=lambda x: len(x) >= 3)
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=lambda x: len(x) >= 6)
    confirm_password = fields.Str(required=True,data_key='password_confirm')
    organization = fields.Str(required=False, allow_none=True, load_default="")

class UserLoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)

# === Helpers ===

def serialize_user(user):
    return {
        "id": str(user["_id"]),
        "username": user["username"],
        "email": user["email"],
        "is_active": user.get("is_active", True),
        # 管理员封号 is_active才是false；普通登出不修改is_active
        "organization": user.get("organization", ""),
        "avatarUrl": user.get("avatarUrl", ""),
        "is_admin": user.get("is_admin", False)
    }

def hash_password(password):
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def check_password(password, hashed):
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))



@auth_bp.route('/register', methods=['POST'])
def register():
    print("Request JSON:", request.json)

    schema = UserRegistrationSchema()
    try:
        data = schema.load(request.json)
    except ValidationError as err:
        print("Validation Error:", err.messages)
        return jsonify({'errors': err.messages}), 400

    if not data['username'].strip():
        return jsonify({'error': 'Username cannot be blank'}), 400
    if not data['email'].strip():
        return jsonify({'error': 'Email cannot be blank'}), 400
    if not data['password'].strip():
        return jsonify({'error': 'Password cannot be blank'}), 400
    if '@' not in data['email'] or not data['email'].endswith('.com'):
        return jsonify({'error': 'Email must be in the format name@domain.com'}), 400

    if mongo.db.users.find_one({'email': data['email']}):
        return jsonify({'error': 'Email already registered'}), 409
    if mongo.db.users.find_one({'username': data['username']}):
        return jsonify({'error': 'Username already taken'}), 409

    user = {
        "username": data["username"],
        "email": data["email"],
        "password": hash_password(data["password"]),
        "is_active": True,
        "organization": data.get("organization", ""),
        "is_admin": False
    }

    result = mongo.db.users.insert_one(user)
    user["_id"] = result.inserted_id

    access_token = create_access_token(identity=str(user["_id"]))
    return jsonify({
        'message': 'User registered successfully',
        'token': access_token,
        'user': serialize_user(user)
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    schema = UserLoginSchema()
    try:
        data = schema.load(request.json)
    except ValidationError as err:
        return jsonify({'errors': err.messages}), 400

    email = data["email"].strip()
    password = data["password"].strip()

    if not email or not password:
        return jsonify({'error': 'Email and password cannot be blank'}), 400
    if '@' not in email or not email.endswith('.com'):
        return jsonify({'error': 'Invalid email format'}), 400

    user = mongo.db.users.find_one({'email': email})
    if not user or not check_password(password, user["password"]):
        return jsonify({'error': 'Invalid email or password'}), 401
    if not user.get("is_active", True):
        return jsonify({'error': 'Account is deactivated'}), 403

    access_token = create_access_token(identity=str(user["_id"]))
    mongo.db.users.update_one({'_id': user['_id']}, {'$set': {'is_active': True}})

    return jsonify({
        'message': 'Login successful',
        'token': access_token,
        'user': serialize_user(user),
        'redirect_url': '/admin' if user.get("is_admin", False) else '/dashboard'
    }), 200

load_dotenv()  
def generate_code():
    return str(random.randint(100000, 999999))

def send_email(to_email, code):
    sender_email = os.getenv("EMAIL_USER")
    sender_pass = os.getenv("EMAIL_PASS")

    msg = MIMEText(f"Your password reset code is: {code}")
    msg["Subject"] = "Password Reset Code"
    msg["From"] = sender_email
    msg["To"] = to_email

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(sender_email, sender_pass)
            server.send_message(msg)
        print(f" Email sent to {to_email}")
    except Exception as e:
        print(f" Failed to send email: {e}")

@auth_bp.route('/send-reset-code', methods=['POST'])
def send_reset_code():
    data = request.json
    email = data.get("email", "").strip()

    if not email or '@' not in email or not email.endswith('.com'):
        return jsonify({'error': 'Invalid email'}), 400

    user = mongo.db.users.find_one({'email': email})
    if not user:
        return jsonify({'error': 'Email not registered'}), 404

    code = generate_code()
    expiry = datetime.utcnow() + timedelta(minutes=10)

    mongo.db.users.update_one({'_id': user['_id']}, {
        '$set': {
            'reset_code': code,
            'reset_code_expiry': expiry
        }
    })

    send_email(email, code)
    return jsonify({'message': 'Reset code sent to email'}), 200

@auth_bp.route('/verify-reset-code', methods=['POST'])
def verify_reset_code():
    data = request.json
    email = data.get("email", "").strip()
    code = data.get("code", "").strip()
    new_password = data.get("new_password", "").strip()
    confirm_password = data.get("confirm_password", "").strip()

    if not all([email, code, new_password, confirm_password]):
        return jsonify({'error': 'All fields are required'}), 400
    if new_password != confirm_password:
        return jsonify({'error': 'Passwords do not match'}), 400
    if len(new_password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    user = mongo.db.users.find_one({'email': email})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if user.get("reset_code") != code:
        return jsonify({'error': 'Invalid reset code'}), 400

    expiry = user.get("reset_code_expiry")
    if not expiry or datetime.utcnow() > expiry:
        return jsonify({'error': 'Reset code expired'}), 400

    hashed_pw = hash_password(new_password)
    mongo.db.users.update_one({'_id': user['_id']}, {
        '$set': {'password': hashed_pw},
        '$unset': {'reset_code': "", 'reset_code_expiry': ""}
    })

    return jsonify({'message': 'Password reset successfully'}), 200


@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    user_id = get_jwt_identity()
    mongo.db.users.update_one({'_id': ObjectId(user_id)}, {'$set': {'is_active': True}}) #debug: False
    return jsonify({'message': 'Logout successful'}), 200


@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify(serialize_user(user)), 200

@auth_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.json
    update_fields = {}
    # /****** debug *** Aug 13 **/ if user changed user
    old_username = user['username']
    new_username = None

    if 'username' in data and data['username'].strip():
        new_username = data['username'].strip()
        # check if new username already exist
        existing = mongo.db.users.find_one({'username': new_username, '_id': {'$ne': ObjectId(user_id)}})
        if existing:
            return jsonify({'error': 'Username already in use'}), 409
        update_fields['username'] = new_username

    # if 'username' in data and data['username'].strip():
    #     update_fields['username'] = data['username'].strip()

    # /****** debug *** Aug 13 ***/

    if 'email' in data and data['email'].strip():
        new_email = data['email'].strip()
        if '@' not in new_email or not new_email.endswith('.com'):
            return jsonify({'error': 'Invalid email format'}), 400
        existing = mongo.db.users.find_one({'email': new_email, '_id': {'$ne': ObjectId(user_id)}})
        if existing:
            return jsonify({'error': 'Email already in use'}), 409
        update_fields['email'] = new_email
        
    if 'organization' in data:
        update_fields['organization'] = data['organization'].strip() if data['organization'] else ""

    if 'avatarUrl' in data:
        update_fields['avatarUrl'] = data['avatarUrl'].strip() if data['avatarUrl'] else ""

    if 'password' in data:
        new_password = data['password'].strip()

        if new_password:
            if len(new_password) < 6:
                return jsonify({'error': 'Password must be at least 6 characters'}), 400
            update_fields['password'] = hash_password(new_password)

    # /****** debug *** Aug 13 ***/
    # Handle folder renaming if username is changing
    """
    shutil.move() behavior:
    - Same filesystem: Atomic rename (original folder is renamed)
    - Cross-filesystem: Copy-then-delete operation
    """
    if new_username and new_username != old_username:
        try:
            import shutil
            UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
            old_user_dir = os.path.join(UPLOAD_ROOT, old_username)
            new_user_dir = os.path.join(UPLOAD_ROOT, new_username)
            
            # Check if old directory exists
            if os.path.exists(old_user_dir):
                # Check if new directory already exists (shouldn't happen due to username uniqueness check)
                if os.path.exists(new_user_dir):
                    return jsonify({'error': 'Username directory already exists'}), 409
                
                # Rename the directory
                shutil.move(old_user_dir, new_user_dir)
                print(f"Renamed user directory from {old_user_dir} to {new_user_dir}")
            else:
                # Create new directory if old one doesn't exist
                os.makedirs(new_user_dir, exist_ok=True)
                print(f"Created new user directory: {new_user_dir}")
                
        except Exception as e:
            print(f"Error renaming user directory: {str(e)}")
            return jsonify({'error': 'Failed to update user directory'}), 500

    # /****** debug *** Aug 13 ***/
            
    if update_fields:
        mongo.db.users.update_one({'_id': ObjectId(user_id)}, {'$set': update_fields})

    updated_user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    return jsonify({'message': 'Profile updated', 'user': serialize_user(updated_user)}), 200


@auth_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify(serialize_user(user)), 200

# reset password
@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.json
    email = data.get("email", "").strip()
    new_password = data.get("new_password", "").strip()
    confirm_password = data.get("confirm_password", "").strip()

    if not email or not new_password or not confirm_password:
        return jsonify({'error': 'All fields are required'}), 400

    if '@' not in email or not email.endswith('.com'):
        return jsonify({'error': 'Invalid email format'}), 400

    user = mongo.db.users.find_one({'email': email})
    if not user:
        return jsonify({'error': 'Email not registered'}), 404

    if len(new_password) < 6:
        return jsonify({'error': 'New password must be at least 6 characters'}), 400

    if new_password != confirm_password:
        return jsonify({'error': 'Passwords do not match'}), 400

   
    hashed = hash_password(new_password)
    mongo.db.users.update_one({'_id': user['_id']}, {'$set': {'password': hashed}})

    return jsonify({'message': 'Password reset successfully'}), 200



# ================== upoad  ==================
def _ensure(p): os.makedirs(p, exist_ok=True)
def _has_tiff(f): return any(x.lower().endswith(('.tif','.tiff')) for x in os.listdir(f))

# ================== 1. new-history ==================
@auth_bp.route('/new-history', methods=['POST'])
@jwt_required()
def new_history():
    uid  = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(uid)})
    if not user:
        return jsonify({'error':'user not found'}), 404

    base = os.path.join(current_app.config['UPLOAD_ROOT'], user['username'])
    _ensure(base)
    nums = [int(d.split('_')[1]) for d in os.listdir(base)
            if d.startswith('history_') and d.split('_')[1].isdigit()]
    hid  = f'history_{max(nums,default=0)+1:03d}'
    for sub in ('tmp_lr','tmp_hr','lr','hr'):
        _ensure(os.path.join(base, hid, sub))
    return jsonify({'history_id': hid}), 201

# ================== 2. upload-chunk ==================
@auth_bp.route('/upload-chunk', methods=['POST'])
@jwt_required()
def upload_chunk():
    history_id = request.form.get('historyId')
    file_id    = request.form.get('fileId')
    file_name  = request.form.get('fileName')
    folder_tp  = request.form.get('folderType')          # 'lr' | 'hr'
    try:
        idx = int(request.form.get('chunkIndex', -1))
    except (TypeError, ValueError):
        idx = -1
    chunk   = request.files.get('chunk')
    md5_end = request.form.get('md5')                    

    # ---------- check ----------
    print("DEBUG upload_chunk:",
          history_id, file_id, file_name, folder_tp,
          "chunk?", chunk is not None,
          "idx=", request.form.get('chunkIndex'))

    if not all([history_id, file_id, file_name, folder_tp, chunk]) or idx < 0:
        return jsonify({'error': 'missing params'}), 400

    uid   = get_jwt_identity()
    uname = mongo.db.users.find_one({'_id': ObjectId(uid)})['username']
    base  = os.path.join(current_app.config['UPLOAD_ROOT'], uname)
    tmp_dir = os.path.join(base, history_id, f'tmp_{folder_tp}', file_id)
    _ensure(tmp_dir)

    chunk.save(os.path.join(tmp_dir, f'{idx:05d}.part'))

    if md5_end:
        with open(os.path.join(tmp_dir, '_md5.txt'), 'w') as f:
            f.write(md5_end)

    with open(os.path.join(tmp_dir, '_history.txt'), 'w') as f:
        f.write(history_id)

    return jsonify({'message': f'chunk {idx} ok'}), 200


# ================== 3. merge-chunks ==================
@auth_bp.route('/merge-chunks', methods=['POST'])
@jwt_required()
def merge_chunks():
    data = request.get_json(force=True) or {}
    history_id = data.get('historyId')
    file_id    = data.get('fileId')
    file_name  = data.get('fileName')
    folder_tp  = data.get('folderType')
    md5_front  = data.get('md5')
    if not all([history_id,file_id,file_name,folder_tp,md5_front]):
        return jsonify({'error':'missing params'}), 400

    uid  = get_jwt_identity()
    base_user = mongo.db.users.find_one({'_id':ObjectId(uid)})['username']
    base = os.path.join(current_app.config['UPLOAD_ROOT'], base_user)
    tmp_dir = os.path.join(base, history_id, f'tmp_{folder_tp}', file_id)
    if not os.path.isdir(tmp_dir):
        return jsonify({'error':'tmp dir not found'}), 400
    with open(os.path.join(tmp_dir,'_md5.txt')) as f: md5_saved = f.read().strip()

    dest_dir = os.path.join(base, history_id, folder_tp)
    _ensure(dest_dir)
    dest_path = os.path.join(dest_dir, file_name)
    with open(dest_path,'wb') as out_f:
        for p in sorted(glob.glob(os.path.join(tmp_dir,'*.part'))):
            with open(p,'rb') as in_f: shutil.copyfileobj(in_f,out_f,8*1024*1024)
    h = hashlib.md5()
    with open(dest_path, 'rb') as fp:
        for blk in iter(lambda: fp.read(8*1024*1024), b''):
            h.update(blk)
    md5_calc = h.hexdigest()

    if md5_calc!=md5_saved or md5_saved!=md5_front:
        os.remove(dest_path); return jsonify({'error':'md5 mismatch'}),400

    shutil.rmtree(tmp_dir,ignore_errors=True)
    parent_tmp = os.path.dirname(tmp_dir)
    if not os.listdir(parent_tmp): shutil.rmtree(parent_tmp,ignore_errors=True)

    lr_dir = os.path.join(base, history_id,'lr')
    hr_dir = os.path.join(base, history_id,'hr')
    tmp_left = any(d.startswith('tmp_') for d in os.listdir(os.path.join(base,history_id)))
    if _has_tiff(lr_dir) and _has_tiff(hr_dir) and not tmp_left:
        meta = {
          'history_id':history_id,
          'createtime':datetime.now().strftime('%Y-%m-%d %H:%M'),
          'preprocess-status':'unpreprocessed',
          'train-status':'untrained'
        }
        with open(os.path.join(base,history_id,'metadata.json'),'w') as f: json.dump(meta,f)

    return jsonify({'message':f'{file_name} merged','history_id':history_id}),200



def has_tiff_images(folder):
    return any(f.lower().endswith('.tif') for f in os.listdir(folder))



def has_tiff_images(folder):
    return any(fname.lower().endswith(('.tif', '.tiff')) for fname in os.listdir(folder))



# @auth_bp.route('/run_preprocess', methods=['POST'])
# @jwt_required()
# def run_preprocess():
#     UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
    
#     user_id = get_jwt_identity()
#     user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
#     if not user:
#         return jsonify({'error': 'User not found'}), 404

#     username = user['username']
#     base_dir   = os.path.join(UPLOAD_ROOT, username)

#     data = request.get_json()
#     history_id = data.get('history_id')
#     if not history_id or not re.match(r'^history_\d+$', history_id):
#         return jsonify({'error': 'Missing or invalid history_id'}), 400

#     history_dir = os.path.join(base_dir, history_id)
#     if not os.path.exists(history_dir):
#         return jsonify({'error': 'History directory not found'}), 400

#     lr_dir = os.path.join(history_dir, 'lr')
#     hr_dir = os.path.join(history_dir, 'hr')
#     lr_pre = os.path.join(history_dir, 'lr_preprocessed')
#     hr_pre = os.path.join(history_dir, 'hr_preprocessed')
#     os.makedirs(lr_pre, exist_ok=True)
#     os.makedirs(hr_pre, exist_ok=True)

#     metadata_lr = os.path.join(lr_dir, "scan_settings.txt")
#     metadata_hr = os.path.join(hr_dir, "scan_settings.txt")

#     if not has_tiff_images(lr_dir) or not has_tiff_images(hr_dir):
#         return jsonify({'error': 'Missing .tif images in lr/ or hr/'}), 400

#     if not os.path.exists(metadata_lr) or not os.path.exists(metadata_hr):
#         return jsonify({'error': 'Missing scan_settings.txt'}), 400

#     try:
#         result = run_registration(
#             slices_path_full=lr_dir,
#             slices_path_roi=hr_dir,
#             metadata_path_full=metadata_lr,
#             metadata_path_roi=metadata_hr,
#             output_cube_roi_dir=hr_pre,
#             output_cube_full_dir=lr_pre
#         )

#         meta_path = os.path.join(history_dir, "metadata.json")
#         if os.path.exists(meta_path):
#             with open(meta_path) as f:
#                 meta = json.load(f)
#             meta['preprocess-status'] = 'preprocessed'
#             with open(meta_path, 'w') as f:
#                 json.dump(meta, f)

#         return jsonify({
#             'message': 'Preprocessing completed successfully',
#             'log': result,
#             'history': history_id
#         }), 200

#     except RuntimeError as e:
#         return jsonify({'error': str(e)}), 500

# --- add near the top of your file (if not already present) ---
import threading
from app.utils.progress import write_progress  # adjust import path if needed
# --------------------------------------------------------------

def _preprocess_worker(paths: dict, history_dir: str) -> None:
    """
    Background job to run preprocessing and update progress.
    """
    try:
        # Kick off
        write_progress(history_dir, status="running", percent=1, message="Starting")
        # Run the external script with streaming progress (run_registration should call write_progress via history_dir)
        result = run_registration(
            slices_path_full=paths['lr_dir'],
            slices_path_roi=paths['hr_dir'],
            metadata_path_full=paths['metadata_lr'],
            metadata_path_roi=paths['metadata_hr'],
            output_cube_roi_dir=paths['hr_pre'],
            output_cube_full_dir=paths['lr_pre'],
            circle_roi_radius_margin=0,
            history_dir=history_dir,  # critical for progress
        )

        # Mark metadata.json
        meta_path = os.path.join(history_dir, "metadata.json")
        if os.path.exists(meta_path):
            with open(meta_path) as f:
                meta = json.load(f)
            meta['preprocess-status'] = 'preprocessed'
            with open(meta_path, 'w') as f:
                json.dump(meta, f)

        # Done
        write_progress(history_dir, status="done", percent=100, message="Completed")

    except Exception as e:
        # Error path
        write_progress(history_dir, status="error", percent=100, message=f"Error: {e}")

@auth_bp.route('/run_preprocess', methods=['POST'])
@jwt_required()
def run_preprocess():
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
    
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    base_dir = os.path.join(UPLOAD_ROOT, username)

    data = request.get_json()
    history_id = data.get('history_id')
    if not history_id or not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Missing or invalid history_id'}), 400

    history_dir = os.path.join(base_dir, history_id)
    if not os.path.exists(history_dir):
        return jsonify({'error': 'History directory not found'}), 400

    lr_dir = os.path.join(history_dir, 'lr')
    hr_dir = os.path.join(history_dir, 'hr')
    lr_pre = os.path.join(history_dir, 'lr_preprocessed')
    hr_pre = os.path.join(history_dir, 'hr_preprocessed')
    os.makedirs(lr_pre, exist_ok=True)
    os.makedirs(hr_pre, exist_ok=True)

    metadata_lr = os.path.join(lr_dir, "scan_settings.txt")
    metadata_hr = os.path.join(hr_dir, "scan_settings.txt")

    if not has_tiff_images(lr_dir) or not has_tiff_images(hr_dir):
        return jsonify({'error': 'Missing .tif images in lr/ or hr/'}), 400

    if not os.path.exists(metadata_lr) or not os.path.exists(metadata_hr):
        return jsonify({'error': 'Missing scan_settings.txt'}), 400

    # Initialize progress as queued
    write_progress(history_dir, status="running", percent=0, message="Queued")

    # Package paths for the worker
    paths = {
        'history_dir': history_dir,
        'lr_dir': lr_dir,
        'hr_dir': hr_dir,
        'lr_pre': lr_pre,
        'hr_pre': hr_pre,
        'metadata_lr': metadata_lr,
        'metadata_hr': metadata_hr,
    }

    # Launch background thread
    t = threading.Thread(target=_preprocess_worker, args=(paths, history_dir), daemon=True)
    t.start()

    # Return immediately so the frontend can poll /preprocess-progress
    return jsonify({
        'message': 'Preprocessing started',
        'history': history_id
    }), 202

@auth_bp.route('/preprocess-progress', methods=['GET'])
@jwt_required()
def preprocess_progress():
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']

    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    history_id = request.args.get('history_id', '')
    if not history_id or not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Missing or invalid history_id'}), 400

    history_dir = os.path.join(UPLOAD_ROOT, username, history_id)
    from app.utils.progress import progress_path, write_progress  # local import to avoid circulars
    p = progress_path(history_dir)
    if not os.path.exists(p):
        write_progress(history_dir, status="idle", percent=0, message="Not started")
    with open(p, "r") as f:
        data = json.load(f)
    return jsonify(data), 200


@auth_bp.route('/upload-preview', methods=['GET'])  
@jwt_required()
def upload_preview():
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    user_base_dir = os.path.join(UPLOAD_ROOT, username)

    history_id = request.args.get('history_id')
    if not history_id or not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Missing or invalid history_id'}), 400

    lr_dir = os.path.join(user_base_dir, history_id, 'lr')
    hr_dir = os.path.join(user_base_dir, history_id, 'hr')

    def is_tiff(filename):
        return filename.lower().endswith('.tif') or filename.lower().endswith('.tiff')

    lr_files = sorted([
        f for f in os.listdir(lr_dir)
        if os.path.isfile(os.path.join(lr_dir, f)) and is_tiff(f)
    ]) if os.path.exists(lr_dir) else []

    hr_files = sorted([
        f for f in os.listdir(hr_dir)
        if os.path.isfile(os.path.join(hr_dir, f)) and is_tiff(f)
    ]) if os.path.exists(hr_dir) else []

    lr_urls = [f'/static/uploads/{username}/{history_id}/lr/{fname}' for fname in lr_files]
    hr_urls = [f'/static/uploads/{username}/{history_id}/hr/{fname}' for fname in hr_files]

    return jsonify({
        'lr_images': lr_urls,
        'hr_images': hr_urls,
        'history': history_id
    }), 200


@auth_bp.route('/history', methods=['GET'])
@jwt_required()
def get_training_history():
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    user_dir    = os.path.join(UPLOAD_ROOT, username)

    if not os.path.exists(user_dir):
        return jsonify([]), 200

    history_list = []

    for entry in sorted(os.listdir(user_dir)):
        if not re.match(r'^history_\d+$', entry):
            continue

        metadata_path = os.path.join(user_dir, entry, 'metadata.json')
        if not os.path.exists(metadata_path):
            continue

        with open(metadata_path, 'r') as f:
            metadata = json.load(f)

        history_list.append({
            "history_id": metadata.get("history_id", entry),  
            "createtime": metadata.get("createtime", ""),
            "train_status": metadata.get("train-status", ""),
            "preprocess_status": metadata.get("preprocess-status", "")
        })

    return jsonify(history_list), 200


@auth_bp.route('/route-target/<history_id>', methods=['GET'])
@jwt_required()
def get_route_for_history(history_id):
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    history_dir = os.path.join(UPLOAD_ROOT, username, history_id)

    if not os.path.exists(history_dir):
        return jsonify({'error': 'History directory not found'}), 404

    metadata_path = os.path.join(history_dir, 'metadata.json')
    if not os.path.exists(metadata_path):
        return jsonify({'error': 'Metadata not found'}), 404

    with open(metadata_path, 'r') as f:
        metadata = json.load(f)

    preprocess_status = metadata.get('preprocess-status', '')
    train_status = metadata.get('train-status', '')

    if preprocess_status == 'unpreprocessed':
        return jsonify({'route': 'preview'}), 200

    if preprocess_status == 'preprocessed' and train_status == 'untrained':
        return jsonify({'route': 'train'}), 200

    return jsonify({'error': 'This model is already trained or invalid for use'}), 400




@auth_bp.route('/preprocess-preview', methods=['GET'])
@jwt_required()
def preprocess_preview():
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']  # e.g., 'user_data/db'
    user_id = get_jwt_identity()

    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    history_id = request.args.get('history_id')

    if not history_id or not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Missing or invalid history_id'}), 400

    base_path = os.path.join(UPLOAD_ROOT, username, history_id)
    lr_path = os.path.join(base_path, 'lr_preprocessed', 'cropped_volume_FULL.h5')
    hr_path = os.path.join(base_path, 'hr_preprocessed', 'cropped_volume_ROI.h5')

    return jsonify({
        'lr_h5': lr_path,  
        'hr_h5': hr_path,
        'history': history_id
    }), 200







# @auth_bp.route('/h5-slice', methods=['GET'])
# @jwt_required()
# def h5_slice():
#     axis = request.args.get('axis', 'z').lower()
#     try:
#         index = int(request.args.get('index', '0'))
#     except ValueError:
#         return jsonify({'error': 'Invalid index'}), 400

#     h5_path = request.args.get('h5_path', '').strip()
#     history_id = request.args.get('history_id', '').strip()
#     user_id = get_jwt_identity()

#     if not h5_path or not history_id:
#         return jsonify({'error': 'Missing h5_path or history_id'}), 400
#     if axis not in ('x', 'y', 'z'):
#         return jsonify({'error': 'Invalid axis'}), 400
#     if not re.match(r'^history_\d+$', history_id):
#         return jsonify({'error': 'Invalid history_id'}), 400

#     user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
#     if not user:
#         return jsonify({'error': 'User not found'}), 404
#     username = user['username']

#     h5_path = unquote(h5_path)

#     if os.path.isabs(h5_path):
#         h5_abs_path = h5_path
#     elif h5_path.startswith('/static/'):
#         rel_path = h5_path.replace('/static/', '/user-data/db', 1)
#         h5_abs_path = os.path.join(current_app.static_folder, rel_path)
#     else:
#         h5_abs_path = os.path.join(os.getcwd(), h5_path.lstrip('/'))

#     if not os.path.exists(h5_abs_path):
#         return jsonify({'error': f'H5 file not found: {h5_abs_path}'}), 404



#     if not os.path.exists(h5_abs_path):
#         return jsonify({'error': f'H5 file not found: {h5_abs_path}'}), 404

#     try:
#         with h5py.File(h5_abs_path, 'r') as f:
#             vol = f['data'][:]
#             if axis == 'x':
#                 if index >= vol.shape[0]:
#                     return jsonify({'error': 'Index out of range'}), 400
#                 slice_data = vol[index, :, :]
#             elif axis == 'y':
#                 if index >= vol.shape[1]:
#                     return jsonify({'error': 'Index out of range'}), 400
#                 slice_data = vol[:, index, :]
#             else:  # 'z'
#                 if index >= vol.shape[2]:
#                     return jsonify({'error': 'Index out of range'}), 400
#                 slice_data = vol[:, :, index]

#             norm = (slice_data - np.min(slice_data)) / (np.ptp(slice_data) + 1e-8)
#             image_uint8 = (norm * 255).astype(np.uint8)
#             img = Image.fromarray(image_uint8)

#             buffer = io.BytesIO()
#             img.save(buffer, format='PNG')
#             buffer.seek(0)
#             return send_file(buffer, mimetype='image/png')

#     except Exception as e:
#         return jsonify({'error': f'Failed to load H5 file: {str(e)}'}), 500


# @auth_bp.route('/h5-meta', methods=['GET'])
# @jwt_required()
# def h5_meta():
    
#     h5_path = request.args.get('h5_path', '').strip()
#     print("h5_path =", h5_path) # how could it be? bug of h5_path unfound solved?
#     history_id = request.args.get('history_id', '').strip()

#     if not h5_path or not history_id:
#         return jsonify({'error': 'Missing h5_path or history_id'}), 400

#     if not os.path.exists(h5_path):
#         return jsonify({'error': f'File not found: {h5_path}'}), 404

#     try:
#         with h5py.File(h5_path, 'r') as f:
#             shape = list(f['data'].shape)
#         return jsonify({'shape': shape}), 200
#     except Exception as e:
#         return jsonify({'error': f'Failed to read h5: {str(e)}'}), 500
    
# --- imports you may already have above ---
import os, re, io
import h5py
import numpy as np
from urllib.parse import unquote
from flask import jsonify, request, send_file, current_app
from bson.objectid import ObjectId
from PIL import Image
from flask_jwt_extended import jwt_required, get_jwt_identity

# -------------------------------------------------
# /h5-slice  — slice a single plane from H5 safely
# -------------------------------------------------
@auth_bp.route('/h5-slice', methods=['GET'])
@jwt_required()
def h5_slice():
    axis = (request.args.get('axis') or 'z').lower()
    try:
        index = int(request.args.get('index', '0'))
    except ValueError:
        return jsonify({'error': 'Invalid index'}), 400

    h5_path = (request.args.get('h5_path') or '').strip()
    history_id = (request.args.get('history_id') or '').strip()
    user_id = get_jwt_identity()

    if not h5_path or not history_id:
        return jsonify({'error': 'Missing h5_path or history_id'}), 400
    if axis not in ('x', 'y', 'z'):
        return jsonify({'error': 'Invalid axis'}), 400
    if not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Invalid history_id'}), 400

    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    # decode once or twice to handle %252F cases
    h5_path = unquote(h5_path)
    if '%' in h5_path:
        h5_path = unquote(h5_path)

    # resolve to absolute path
    if os.path.isabs(h5_path):
        h5_abs_path = h5_path
    elif h5_path.startswith('/static/'):
        rel_path = h5_path.replace('/static/', '/user-data/db', 1)
        h5_abs_path = os.path.join(current_app.static_folder, rel_path)
    else:
        h5_abs_path = os.path.join(os.getcwd(), h5_path.lstrip('/'))

    if not os.path.exists(h5_abs_path):
        return jsonify({'error': 'H5 file not found', 'path': h5_abs_path}), 404

    # axis mapping must match frontend (D, H, W) -> x:2, y:1, z:0
    axis_to_dim = {'x': 2, 'y': 1, 'z': 0}
    dim = axis_to_dim[axis]

    try:
        with h5py.File(h5_abs_path, 'r') as f:
            if 'data' not in f:
                return jsonify({'error': 'Dataset "data" missing in H5'}), 500
            dset = f['data']  # do not read entirely; slice on demand

            # shape is (D, H, W)
            shape = dset.shape
            max_index = shape[dim] - 1
            if index < 0 or index > max_index:
                return jsonify({
                    'error': 'Index out of range',
                    'axis': axis,
                    'index': int(index),
                    'max': int(max_index)
                }), 400

            # slice per axis
            if axis == 'x':      # dim2: W
                # [:, :, index]
                slice_data = dset[:, :, index]
            elif axis == 'y':    # dim1: H
                # [:, index, :]
                slice_data = dset[:, index, :]
            else:                # 'z' dim0: D
                # [index, :, :]
                slice_data = dset[index, :, :]

            # normalize to uint8
            arr = np.asarray(slice_data)
            rng = np.ptp(arr)
            if rng == 0:
                image_uint8 = np.zeros_like(arr, dtype=np.uint8)
            else:
                norm = (arr - np.min(arr)) / (rng + 1e-8)
                image_uint8 = (norm * 255).astype(np.uint8)

            img = Image.fromarray(image_uint8)
            buf = io.BytesIO()
            img.save(buf, format='PNG')
            buf.seek(0)
            return send_file(buf, mimetype='image/png')

    except Exception as e:
        return jsonify({'error': 'Failed to load H5 file', 'detail': str(e)}), 500


# -----------------------------------------
# /h5-meta  — return H5 dataset shape safely
# -----------------------------------------
@auth_bp.route('/h5-meta', methods=['GET'])
@jwt_required()
def h5_meta():
    h5_path = (request.args.get('h5_path') or '').strip()
    history_id = (request.args.get('history_id') or '').strip()

    if not h5_path or not history_id:
        return jsonify({'error': 'Missing h5_path or history_id'}), 400

    # unify with /h5-slice: decode and resolve the path
    h5_path = unquote(h5_path)
    if '%' in h5_path:
        h5_path = unquote(h5_path)

    if os.path.isabs(h5_path):
        h5_abs_path = h5_path
    elif h5_path.startswith('/static/'):
        rel_path = h5_path.replace('/static/', '/user-data/db', 1)
        h5_abs_path = os.path.join(current_app.static_folder, rel_path)
    else:
        h5_abs_path = os.path.join(os.getcwd(), h5_path.lstrip('/'))

    if not os.path.exists(h5_abs_path):
        return jsonify({'error': 'File not found', 'path': h5_abs_path}), 404

    try:
        with h5py.File(h5_abs_path, 'r') as f:
            if 'data' not in f:
                return jsonify({'error': 'Dataset "data" missing in H5'}), 500
            shape = list(f['data'].shape)  # (D, H, W)
        return jsonify({'shape': shape}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to read h5', 'detail': str(e)}), 500


#train-option
def get_default_train_options(stage: str):
    stage = stage.lower()
    if stage == 'stage1':
        return {
            'stage': 'stage1',
            'n_epochs': 100,
            'crop_size': 64,
            'num_crops': 2600,
            'gen_lr': 0.00005,
            'disc_lr': 0.00005,
            'w_cycle_loss': 8.0,
            'w_identity_loss': 0.0,
            'train_batch_size': 4,
            'test_batch_size': 4,
            'gen_numResBlocks': 6,
            'disc_numInterBlocks': 2
        }
    elif stage == 'stage2':
        return {
            'stage': 'stage2',
            'n_epochs': 100,
            'crop_size': 48,
            'num_crops': 2600,
            'gen_lr': 0.00006,
            'disc_lr': 0.00006,
            'train_batch_size': 1,
            'test_batch_size': 1,
            'gen_numResBlocks': 4,
            'disc_numInterBlocks': 2
        }
    else:
        return None
        
@auth_bp.route('/train-options', methods=['GET'])
@jwt_required()
def get_train_options():
    stage = request.args.get('stage1', 'stage2').lower()
    default_params = get_default_train_options(stage)
    if not default_params:
        return jsonify({'error': 'Invalid stage'}), 400
    return jsonify(default_params), 200

def inference_proc_entry(opt, directories, stage_name, q, uid_str, history_id):
    import sys
    orig_stdout = sys.stdout
    # 你的 TeeStdout 需要 4 个参数：orig, q, user_id, history_id
    sys.stdout = TeeStdout(orig_stdout, q, uid_str, history_id)
    try:
        if stage_name == "stage1":
            from app.Stage_train.Stage1_SuperResolution_SingleDim_1 import inference as _inf_s1
            print("Starting inference for the yz plane ...")
            opt.inference_plane = "yz"
            _inf_s1(opt, directories)

            print("Starting inference for the xz plane ...")
            opt.inference_plane = "xz"
            _inf_s1(opt, directories)

        elif stage_name == "stage2":
            from app.Stage_train.Stage2_Correction_TwoDim_v2_1 import inference as _inf_s2
            _inf_s2(opt, directories)

        q.put("__INFER_DONE__")
    except Exception as e:
        q.put(f"__TRAIN_ERROR__:{str(e)}")
        raise
    finally:
        sys.stdout = orig_stdout


class TeeStdout:
    """把子进程 stdout 同时写回原 stdout、推送到队列，并解析保存进度 + 最新日志"""
    def __init__(self, orig, q, user_id, history_id):
        self.orig = orig
        self.q = q
        self.user_id = user_id
        self.history_id = history_id

    def write(self, s):
        if s:
            try:
                for line in s.splitlines():
                    if line.strip():
                        self.q.put(line)          # 推给 SSE
                        self._parse_and_store(line)  # 解析并保存状态
            except Exception:
                pass
        return self.orig.write(s)

    def flush(self):
        return self.orig.flush()

    def _parse_and_store(self, line):
        import re
        key = (str(self.user_id), self.history_id)

        # 解析 [name: value] 指标（可选）
        metrics = {}
        for name, val in re.findall(r"\[\s*([A-Za-z0-9_]+)\s*:\s*([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*\]", line):
            try:
                metrics[name] = float(val)
            except Exception:
                pass

        prev = train_status.get(key, {})
        state = {
            "current_epoch": prev.get("current_epoch", 0),
            "total_epoch":   prev.get("total_epoch",   None),
            "current_iter":  prev.get("current_iter",  0),
            "total_iter":    prev.get("total_iter",    0),
            "last_log":      line,                                  # ✅ 最新一行日志
            "metrics":       {**prev.get("metrics", {}), **metrics}  # 可选
        }

        # 解析 Epoch / Batch / Step
        regexes = [
            r"Epoch\s+(\d+)\s*/\s*(\d+).*(Iter|Batch|Step)\s+(\d+)\s*/\s*(\d+)",
            r"epoch[:\s]+(\d+)\s*/\s*(\d+).*?batch[:\s]+(\d+)\s*/\s*(\d+)",
            r"epoch\s+(\d+)\s+of\s+(\d+).*?step\s+(\d+)\s*/\s*(\d+)",
        ]
        for pat in regexes:
            m = re.search(pat, line, re.IGNORECASE)
            if m:
                try:
                    e, et, i, it = map(int, [m[1], m[2], m[4], m[5]])
                    state.update({
                        "current_epoch": e,
                        "total_epoch":   et,
                        "current_iter":  i,
                        "total_iter":    it
                    })
                except Exception:
                    pass
                break

        # 仅有 [Iterations N] 的情况（无总数）
        m2 = re.search(r"\[\s*Iterations?\s+(\d+)\s*\]", line, re.IGNORECASE)
        if m2:
            try:
                state["current_iter"] = int(m2.group(1))
            except Exception:
                pass

        train_status[key] = state





# 全局变量：记录所有训练任务的进程
train_processes = {}
train_log_queues = {}   # key: (user_id_str, history_id) -> MPQueue()
train_status = {}  
# 存储推理日志的队列
inference_log_queues = {}
inference_processes = {}




def run_training_wrapper(opt, directories, stage, log_q, user_id, history_id, mode="train"):
    import sys, os, time
    orig_stdout, orig_err = sys.stdout, sys.stderr
    sys.stdout = TeeStdout(orig_stdout, log_q, user_id, history_id)
    sys.stderr = TeeStdout(orig_err, log_q, user_id, history_id)  # ← 新增

    key = (str(user_id), history_id)

    try:
        if mode == "train":
            # ====== 原来的训练逻辑 ======
            if stage == "stage1":
                train_stage1_func(opt, directories)
            elif stage == "stage2":
                builtins.opt = opt
                train_stage2_func(opt, directories)
            # 通知 SSE 结束（保持和训练一致）
            log_q.put("__TRAIN_DONE__")

        else:
            # ====== 推理：像训练一样向队列写“进度”，供前端显示 ======
            # 这里给一个两步的可视化进度（stage1: yz -> xz；stage2: 单步）
            # 同时把状态写入 train_status，前端也可用 /train-progress 读到 last_log
            from app.Stage_train.Stage1_SuperResolution_SingleDim_1 import inference as inf1
            from app.Stage_train.Stage2_Correction_TwoDim_v2_1 import inference as inf2

            # 初始化“推理进行中”的状态（用 iteration 来承载）
            train_status[key] = {
                **train_status.get(key, {}),
                "phase": "inference",
                "current_epoch": 0, "total_epoch": 0,   # 推理没有 epoch
                "current_iter": 0, "total_iter": 2 if stage == "stage1" else 1,
                "last_log": "inference started"
            }

            if stage == "stage1":
                # step 1/2 - yz
                log_q.put("INFER_PROGRESS 1/2 yz")
                train_status[key]["current_iter"] = 1
                train_status[key]["last_log"] = "inference yz started"
                opt.inference_plane = "yz"
                inf1(opt, directories)

                # step 2/2 - xz
                log_q.put("INFER_PROGRESS 2/2 xz")
                train_status[key]["current_iter"] = 2
                train_status[key]["last_log"] = "inference xz started"
                opt.inference_plane = "xz"
                inf1(opt, directories)

            elif stage == "stage2":
                log_q.put("INFER_PROGRESS 1/1 final")
                train_status[key]["current_iter"] = 1
                train_status[key]["last_log"] = "inference stage2 started"
                inf2(opt, directories)

            # 结束
            log_q.put("__TRAIN_DONE__")   # 复用训练的结束信号，让现有前端能自动关闭 SSE
            train_status[key]["last_log"] = "inference finished"

    except Exception as e:
        # 训练/推理出错都一致地抛到 SSE
        log_q.put(f"__{mode.upper()}_ERROR__:{str(e)}")
        raise
    finally:
        sys.stdout = orig_stdout
        sys.stderr = orig_err




class Opt:
    pass


@auth_bp.route('/train-stage', methods=['POST'])
@jwt_required()
def run_train_stage():
    try:
        user_id = get_jwt_identity()
        user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        username = user['username']
        data = request.json
        stage = data.get('stage', 'stage1')
        history_id = data.get('history_id')

        print(f"===> Stage: {stage}, History: {history_id}")

        if not history_id or not re.match(r'^history_\d+$', history_id):
            return jsonify({'error': 'Invalid history_id'}), 400

        base_dir = os.path.join(current_app.config['UPLOAD_ROOT'], username, history_id)

        # Store training parameters in metadata.json
        metadata_path = os.path.join(base_dir, 'metadata.json')
        if os.path.exists(metadata_path):
            with open(metadata_path, 'r') as f:
                metadata = json.load(f)
        else:
            metadata = {}
        
        # Store the training parameters for this stage
        stage_key = f'{stage}_params'
        metadata[stage_key] = {
            'n_epochs': int(data.get('n_epochs', 100)),
            'crop_size': int(data.get('crop_size', 16 if stage == 'stage1' else 24)),
            'num_crops': int(data.get('num_crops', 2600)),
            'gen_lr': float(data.get('gen_lr', 0.00005 if stage == 'stage1' else 0.00006)),
            'disc_lr': float(data.get('disc_lr', 0.00005 if stage == 'stage1' else 0.00006)),
            'w_cycle_loss': float(data.get('w_cycle_loss', 8.0)),
            'w_identity_loss': float(data.get('w_identity_loss', 0.0)),
            'train_batch_size': int(data.get('train_batch_size', 4)),
            'test_batch_size': int(data.get('test_batch_size', 4 if stage == 'stage1' else 2)),
            'gen_numResBlocks': int(data.get('gen_numResBlocks', 6 if stage == 'stage1' else 4)),
            'disc_numInterBlocks': int(data.get('disc_numInterBlocks', 2)),
        }
        
        with open(metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2)

        # === Stage 1 ===
        if stage == 'stage1':
            try:
                # class Opt:
                opt = Opt()
                # python你妈的连缩进都要管吗
                opt.mode = "train"
                opt.path_image_lr = os.path.join(base_dir, 'lr_preprocessed', 'cropped_volume_FULL.h5')
                opt.path_image_hr = os.path.join(base_dir, 'hr_preprocessed', 'cropped_volume_ROI.h5')
                opt.crop_size = int(data.get('crop_size', 64))
                opt.num_crops = int(data.get('num_crops', 2600))
                opt.n_epochs = int(data.get('n_epochs', 100))
                print("******opt.n_epochs = ******", opt.n_epochs)
                opt.gen_lr = float(data.get('gen_lr', 0.00005))
                opt.disc_lr = float(data.get('disc_lr', 0.00005))
                opt.w_cycle_loss = float(data.get('w_cycle_loss', 8.0))
                opt.w_identity_loss = float(data.get('w_identity_loss', 0.0))
                opt.gen_numResBlocks = int(data.get('gen_numResBlocks', 6))
                opt.disc_numInterBlocks = int(data.get('disc_numInterBlocks', 2))
                opt.train_batch_size = int(data.get('train_batch_size', 4))
                opt.test_batch_size = int(data.get('test_batch_size', 4))
                opt.test_ratio = 0.1
                opt.voxel_size_lr = 10
                opt.voxel_size_hr = 2.4
                opt.seed = 2025
                opt.use_cuda = True
                opt.gpu_index = 0
                opt.decay_epoch = 20
                opt.resume_latest_epoch = False
                opt.resume_checkpoint_epoch = None
                opt.test_rate = 100
                opt.inference_checkpoint_epoch = opt.n_epochs # ⭐ 从一开始就要定义inference的epoch啦？
                opt.inference_image_full_path = opt.path_image_lr # ******* debug 6 ******所有变量要改成opt.xxx
                opt.inference_out_name = "3D_SR"
                opt.create_training_testing_dataset = True
                opt.lr_image_channels = 1
                opt.hr_image_channels = 1
                opt.gen_baseFilters = 64
                opt.disc_baseFilters = 64

                directories = {
                    "checkpoints_dir": os.path.join(base_dir, "checkpoints", "Stage1"),
                    "train_hr_dir": os.path.join(base_dir, "Train", "Stage1", "hr"),
                    "train_lr_dir": os.path.join(base_dir, "Train", "Stage1", "lr"),
                    "test_dir": os.path.join(base_dir, "Test", "Stage1"),
                    "inference_out_dir": os.path.join(base_dir, "Inference", "Stage1"),
                }

            except Exception as e:
                print("❌ Error setting up Stage 1")
                traceback.print_exc()
                return jsonify({'error': str(e)}), 500

        # === Stage 2 ===
        elif stage == 'stage2':
            try:
                # class Opt:
                opt = Opt()
                opt.mode = "train"
                opt.seed = 2025
                opt.use_cuda = True
                opt.gpu_index = 0
                opt.create_training_testing_dataset = True
                opt.path_image_xz = os.path.join(base_dir, "Inference", "Stage1", "3D_SR_xz.h5")
                opt.path_image_yz = os.path.join(base_dir, "Inference", "Stage1", "3D_SR_yz.h5")
                opt.crop_size = int(data.get('crop_size', 96))
                opt.num_crops = int(data.get('num_crops', 2600))
                opt.test_ratio = 0.1
                opt.train_batch_size = int(data.get('train_batch_size', 1))
                opt.test_batch_size = int(data.get('test_batch_size', 1))
                opt.gen_in_channels = 1
                opt.gen_baseFilters = 64
                opt.gen_numResBlocks = int(data.get('gen_numResBlocks', 4))
                opt.disc_baseFilters = 64
                opt.disc_numInterBlocks = int(data.get('disc_numInterBlocks', 2))
                opt.gen_lr = float(data.get('gen_lr', 0.00006))
                opt.disc_lr = float(data.get('disc_lr', 0.00006))
                opt.decay_epoch = 20
                opt.resume_latest_epoch = False
                opt.resume_checkpoint_epoch = None
                opt.n_epochs = int(data.get('n_epochs', 100))
                print("******opt.n_epochs = ******", opt.n_epochs)
                opt.test_rate = 100
                opt.inference_checkpoint_epoch = opt.n_epochs
                opt.inference_out_name = "3D_Final"

                directories = {
                    "checkpoints_dir": os.path.join(base_dir, "checkpoints", "Stage2"),
                    "train_xz_dir": os.path.join(base_dir, "Train", "Stage2", "xz"),
                    "train_yz_dir": os.path.join(base_dir, "Train", "Stage2", "yz"),
                    "test_dir": os.path.join(base_dir, "Test", "Stage2"),
                    "inference_out_dir": os.path.join(base_dir, "Inference", "Stage2"),
                }

            except Exception as e:
                print("❌ Error setting up Stage 2")
                traceback.print_exc()
                return jsonify({'error': str(e)}), 500

        else:
            return jsonify({'error': 'Invalid stage'}), 400

        # === 通用部分 ===
        try:
            for d in directories.values():
                os.makedirs(d, exist_ok=True)

            # ******** debug 3 ************ 改成opt 而不是 Opt(), 对象已实例化
            # process = Process(target=run_training_wrapper, args=(Opt(), directories, stage))
          
            # process = Process(target=run_training_wrapper, args=(opt, directories, stage))
            # process.start()
            # train_processes[(str(user['_id']), history_id)] = process

# ……你已构造好 opt / directories 之后

# 创建并记录进程 + 队列
            log_q = MPQueue()
            key = (str(user['_id']), history_id)

            # 初始化实时状态（让前端立刻有 total_epoch；batch 未知先置 0）
            train_status[key] = {
                "current_epoch": 0,
                "total_epoch": int(getattr(opt, "n_epochs", 100)),  # ✅ 修正
                "current_iter":  0,
                "total_iter":    0,
                "last_log":      "",
                "metrics":       {}
            }

            process = Process(target=run_training_wrapper, args=(opt, directories, stage, log_q, str(user['_id']), history_id))
            process.start()

            train_processes[key]  = process
            train_log_queues[key] = log_q

            return jsonify({'message': f'{stage} training started'}), 200


        except Exception as e:
            print("❌ Error running training process")
            traceback.print_exc()
            return jsonify({'error': str(e)}), 500

    except Exception as e:
        print("❌ Global error in /api/train-stage")
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500
    




from flask_jwt_extended import decode_token
from flask_jwt_extended.exceptions import JWTDecodeError

@auth_bp.route('/train-stream', methods=['GET'])
def train_stream():
    history_id = request.args.get('history_id', '')
    token = request.args.get('token', '')

    # 校验 history_id
    if not history_id or not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Invalid history_id'}), 400

    if not token:
        return jsonify({'error': 'Missing token'}), 401
    try:
        decoded_token = decode_token(token)
        user_id = decoded_token['sub']
    except Exception:
        return jsonify({'error': 'Invalid token'}), 401

    # 查找用户
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    key = (str(user['_id']), history_id)
    log_q = train_log_queues.get(key)
    if log_q is None:
        return jsonify({'error': 'No active training log for this history'}), 404

    def gen():
        last_heartbeat = time.time()
        while True:
            try:
                line = log_q.get(timeout=1)
                yield f"data: {json.dumps({'line': line})}\n\n"
                if line == "__TRAIN_DONE__":
                    break
            except Exception:
                # 心跳防断开
                if time.time() - last_heartbeat > 15:
                    yield "event: ping\ndata: {}\n\n"
                    last_heartbeat = time.time()
        yield "event: end\ndata: {}\n\n"

    return Response(stream_with_context(gen()), mimetype='text/event-stream')







@auth_bp.route("/inference", methods=["POST"])
@jwt_required()
def run_inference():
    try:
        user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404

        username = user["username"]
        data = request.json or {}
        stage = data.get("stage", "stage1").lower()
        history_id = data.get("history_id")
        checkpoint_epoch = data.get("checkpoint_epoch")

        if not history_id or not re.match(r"^history_\d+$", history_id):
            return jsonify({"error": "Invalid history_id"}), 400

        base_dir = os.path.join(current_app.config["UPLOAD_ROOT"], username, history_id)

        # 获取或创建 log 队列
        key = (str(user["_id"]), history_id)
        log_q = train_log_queues.get(key)
        if log_q is None:
            log_q = MPQueue()
            train_log_queues[key] = log_q

        import sys
        orig_stdout = sys.stdout
        sys.stdout = TeeStdout(orig_stdout, log_q, user["_id"], history_id)

        try:
            if stage == "stage1":
                from app.Stage_train.Stage1_SuperResolution_SingleDim_1 import inference as inference_stage1
                default_opt = get_default_train_options("stage1")

                checkpoint_dir = os.path.join(base_dir, "checkpoints", "Stage1")
                pt_files = [f for f in os.listdir(checkpoint_dir) if f.endswith(".pt") and f[:-3].isdigit()]
                latest_epoch = max((int(f[:-3]) for f in pt_files), default=None)
                target_epoch = checkpoint_epoch if checkpoint_epoch is not None else latest_epoch
                if target_epoch is None:
                    print("__TRAIN_ERROR__:No checkpoint found in Stage1")
                    return jsonify({"error": "No checkpoint found in Stage1"}), 400

                opt = Opt()
                opt.mode = "inference"
                opt.seed = 2025
                opt.use_cuda = True
                opt.gpu_index = 0
                opt.inference_image_full_path = os.path.join(base_dir, "lr_preprocessed", "cropped_volume_FULL.h5")
                opt.path_image_hr = os.path.join(base_dir, "hr_preprocessed", "cropped_volume_ROI.h5")
                opt.voxel_size_lr = 10
                opt.voxel_size_hr = 2.4
                opt.inference_out_name = "3D_SR"
                opt.inference_checkpoint_epoch = target_epoch
                opt.create_training_testing_dataset = True
                opt.test_ratio = 0.10

                # training options
                opt.crop_size           = default_opt["crop_size"]
                opt.num_crops           = default_opt["num_crops"]
                opt.gen_lr              = default_opt["gen_lr"]
                opt.disc_lr             = default_opt["disc_lr"]
                opt.w_cycle_loss        = default_opt["w_cycle_loss"]
                opt.w_identity_loss     = default_opt["w_identity_loss"]
                opt.train_batch_size    = default_opt["train_batch_size"]
                opt.test_batch_size     = default_opt["test_batch_size"]
                opt.gen_numResBlocks    = default_opt["gen_numResBlocks"]
                opt.disc_numInterBlocks = default_opt["disc_numInterBlocks"]
                opt.lr_image_channels   = 1
                opt.hr_image_channels   = 1
                opt.test_rate           = 1000
                opt.gen_baseFilters     = 64

                directories = {
                    "checkpoints_dir": checkpoint_dir,
                    "inference_out_dir": os.path.join(base_dir, "Inference", "Stage1"),
                }
                os.makedirs(directories["inference_out_dir"], exist_ok=True)

                opt.inference_checkpoint_path = os.path.join(checkpoint_dir, f"{target_epoch}.pt")
                assert os.path.exists(opt.inference_image_full_path), "LR volume missing"
                assert os.path.exists(opt.inference_checkpoint_path), "checkpoint missing"

                print("Starting inference for the yz plane ...")
                opt.inference_plane = "yz"
                inference_stage1(opt, directories)

                print("Starting inference for the xz plane ...")
                opt.inference_plane = "xz"
                inference_stage1(opt, directories)

            elif stage == "stage2":
                from app.Stage_train.Stage2_Correction_TwoDim_v2_1 import inference as inference_stage2
                default_opt = get_default_train_options("stage2")

                opt = Opt()
                opt.mode = "inference"
                opt.seed = 2025
                opt.use_cuda = True
                opt.gpu_index = 0
                opt.create_training_testing_dataset = False
                opt.path_image_yz = os.path.join(base_dir, "Inference", "Stage1", "3D_SR_yz.h5")
                opt.path_image_xz = os.path.join(base_dir, "Inference", "Stage1", "3D_SR_xz.h5")
                opt.crop_size           = default_opt["crop_size"]
                opt.num_crops           = default_opt["num_crops"]
                opt.gen_in_channels     = 1
                opt.gen_baseFilters     = 64
                opt.gen_numResBlocks    = default_opt["gen_numResBlocks"]
                opt.disc_baseFilters    = 64
                opt.disc_numInterBlocks = default_opt["disc_numInterBlocks"]
                opt.gen_lr              = default_opt["gen_lr"]
                opt.disc_lr             = default_opt["disc_lr"]
                opt.train_batch_size    = default_opt["train_batch_size"]
                opt.test_batch_size     = default_opt["test_batch_size"]
                opt.inference_out_name         = "3D_Final"
                opt.inference_checkpoint_epoch = checkpoint_epoch or default_opt["n_epochs"]
                opt.test_rate                  = 1000

                directories = {
                    "checkpoints_dir": os.path.join(base_dir, "checkpoints", "Stage2"),
                    "inference_out_dir": os.path.join(base_dir, "Inference", "Stage2"),
                }
                os.makedirs(directories["inference_out_dir"], exist_ok=True)

                opt.inference_checkpoint_path = os.path.join(
                    directories["checkpoints_dir"], f"{opt.inference_checkpoint_epoch}.pt"
                )
                for p in (opt.path_image_yz, opt.path_image_xz, opt.inference_checkpoint_path):
                    assert os.path.exists(p), f"Missing: {p}"


                orig_stdout = sys.stdout
                sys.stdout = TeeStdout(orig_stdout, log_q, str(user['_id']), history_id)
                try:
                    print("Starting inference for Stage-2 ...", flush=True)
                    inference_stage2(opt, directories)
                    print("__INFER_DONE__", flush=True)
                except Exception as e:
                    print(f"__TRAIN_ERROR__:{e}", flush=True)
                    raise
                finally:
                    sys.stdout = orig_stdout

            else:
                print("__TRAIN_ERROR__:Invalid stage")
                return jsonify({"error": "Invalid stage"}), 400

            print("__INFER_DONE__")
            return jsonify({"message": f"{stage} inference complete"}), 200

        except AssertionError as e:
            print(f"__TRAIN_ERROR__:{str(e)}")
            return jsonify({"error": str(e)}), 400
        except Exception as e:
            print(f"__TRAIN_ERROR__:{str(e)}")
            current_app.logger.error(traceback.format_exc())
            return jsonify({"error": str(e)}), 500
        finally:
            sys.stdout = orig_stdout

    except Exception as e:
        current_app.logger.error(traceback.format_exc())
        return jsonify({"error": str(e)}), 500






#stop_logic
@auth_bp.route('/stop-training', methods=['POST'])
@jwt_required()
def stop_training():
    user_id = get_jwt_identity()
    data = request.get_json()
    history_id = data.get('history_id')

    if not history_id:
        return jsonify({'error': 'Missing history_id'}), 400

    key = (str(user_id), history_id)
    process = train_processes.get(key)

    if not process:
        return jsonify({'error': 'No training process found for this history_id'}), 404

    if not process.is_alive():
        del train_processes[key]
        return jsonify({'message': 'Training process already stopped'}), 200

    try:
        os.kill(process.pid, signal.SIGINT)

        # 用 terminate 强杀
        # process.terminate()

        process.join(timeout=10)
        if process.is_alive():
            process.terminate()  # 强制终止

        del train_processes[key]
        return jsonify({'message': f'Training process for {history_id} has been stopped'}), 200

    except Exception as e:
        return jsonify({'error': f'Failed to stop process: {str(e)}'}), 500
    


# resume-training
@auth_bp.route('/resume-training', methods=['POST'])
@jwt_required()
def resume_training():
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    data = request.get_json() or {}
    stage = (data.get('stage', 'stage1') or 'stage1').lower()
    history_id = data.get('history_id')

    if not history_id or not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Invalid history_id'}), 400

    base_dir = os.path.join(current_app.config['UPLOAD_ROOT'], username, history_id)

    # —— 选定 checkpoints 目录 ——
    if stage == 'stage1':
        checkpoints_dir = os.path.join(base_dir, "checkpoints", "Stage1")
    elif stage == 'stage2':
        checkpoints_dir = os.path.join(base_dir, "checkpoints", "Stage2")
    else:
        return jsonify({'error': 'Invalid stage'}), 400

    # —— 找最新 checkpoint ——
    checkpoint_files = [f for f in os.listdir(checkpoints_dir) if f.endswith(".pt") and f[:-3].isdigit()]
    if not checkpoint_files:
        return jsonify({'error': 'No checkpoint file found'}), 404
    latest_epoch = max(int(f[:-3]) for f in checkpoint_files)

    # —— 解析总轮数（不再默认为 100） ——
    def _resolve_total_epochs(stage_name: str) -> int:
        val = data.get('n_epochs')
        if isinstance(val, (int, float)) or (isinstance(val, str) and str(val).isdigit()):
            return int(val)
        key = (str(user['_id']), history_id)
        st = train_status.get(key, {})
        prev = st.get('total_epoch')
        if isinstance(prev, (int, float)) and prev:
            return int(prev)
        meta_path = os.path.join(base_dir, 'metadata.json')
        if os.path.exists(meta_path):
            try:
                with open(meta_path) as f:
                    meta = json.load(f)
                meta_total = (meta.get('train_options', {}).get(stage_name, {}).get('n_epochs'))
                if isinstance(meta_total, (int, float)) or (isinstance(meta_total, str) and str(meta_total).isdigit()):
                    return int(meta_total)
            except Exception:
                pass
        return int(get_default_train_options(stage_name)['n_epochs'])

    try:
        if stage == 'stage1':
            opt = Opt()
            opt.mode = "train"
            opt.path_image_lr = os.path.join(base_dir, 'lr_preprocessed', 'cropped_volume_FULL.h5')
            opt.path_image_hr = os.path.join(base_dir, 'hr_preprocessed', 'cropped_volume_ROI.h5')
            opt.crop_size = int(data.get('crop_size', 64))
            opt.num_crops = int(data.get('num_crops', 2600))
            opt.n_epochs = _resolve_total_epochs('stage1')          # ✅
            opt.gen_lr = float(data.get('gen_lr', 0.00005))
            opt.disc_lr = float(data.get('disc_lr', 0.00005))
            opt.w_cycle_loss = float(data.get('w_cycle_loss', 8.0))
            opt.w_identity_loss = float(data.get('w_identity_loss', 0.0))
            opt.gen_numResBlocks = int(data.get('gen_numResBlocks', 6))
            opt.disc_numInterBlocks = int(data.get('disc_numInterBlocks', 2))
            opt.train_batch_size = int(data.get('train_batch_size', 4))
            opt.test_batch_size = int(data.get('test_batch_size', 4))
            opt.test_ratio = 0.1
            opt.voxel_size_lr = 10
            opt.voxel_size_hr = 2.4
            opt.seed = 2025
            opt.use_cuda = True
            opt.gpu_index = 0
            opt.decay_epoch = 20
            opt.resume_latest_epoch = False
            opt.test_rate = 100
            opt.inference_checkpoint_epoch = opt.n_epochs           # ✅
            opt.inference_image_full_path = opt.path_image_lr
            opt.inference_out_name = "3D_SR"
            opt.create_training_testing_dataset = True
            opt.lr_image_channels = 1
            opt.hr_image_channels = 1
            opt.gen_baseFilters = 64
            opt.disc_baseFilters = 64
            opt.resume_checkpoint_epoch = latest_epoch

            directories = {
                "checkpoints_dir": checkpoints_dir,
                "train_hr_dir": os.path.join(base_dir, "Train", "Stage1", "hr"),
                "train_lr_dir": os.path.join(base_dir, "Train", "Stage1", "lr"),
                "test_dir": os.path.join(base_dir, "Test", "Stage1"),
                "inference_out_dir": os.path.join(base_dir, "Inference", "Stage1"),
            }

        elif stage == 'stage2':
            opt = Opt()
            opt.resume_checkpoint_epoch = latest_epoch
            opt.mode = "train"
            opt.seed = 2025
            opt.use_cuda = True
            opt.gpu_index = 0
            opt.create_training_testing_dataset = True
            opt.path_image_xz = os.path.join(base_dir, "Inference", "Stage1", "3D_SR_xz.h5")
            opt.path_image_yz = os.path.join(base_dir, "Inference", "Stage1", "3D_SR_yz.h5")
            opt.crop_size = int(data.get('crop_size', 96))
            opt.num_crops = int(data.get('num_crops', 2600))
            opt.test_ratio = 0.1
            opt.train_batch_size = int(data.get('train_batch_size', 1))
            opt.test_batch_size = int(data.get('test_batch_size', 1))
            opt.gen_in_channels = 1
            opt.gen_baseFilters = 64
            opt.gen_numResBlocks = int(data.get('gen_numResBlocks', 4))
            opt.disc_baseFilters = 64
            opt.disc_numInterBlocks = int(data.get('disc_numInterBlocks', 2))
            opt.gen_lr = float(data.get('gen_lr', 0.00006))
            opt.disc_lr = float(data.get('disc_lr', 0.00006))
            opt.decay_epoch = 20
            opt.resume_latest_epoch = False
            opt.n_epochs = _resolve_total_epochs('stage2')          # ✅
            opt.test_rate = 100
            opt.inference_checkpoint_epoch = opt.n_epochs           # ✅
            opt.inference_out_name = "3D_Final"

            directories = {
                "checkpoints_dir": checkpoints_dir,
                "train_xz_dir": os.path.join(base_dir, "Train", "Stage2", "xz"),
                "train_yz_dir": os.path.join(base_dir, "Train", "Stage2", "yz"),
                "test_dir": os.path.join(base_dir, "Test", "Stage2"),
                "inference_out_dir": os.path.join(base_dir, "Inference", "Stage2"),
            }

        for d in directories.values():
            os.makedirs(d, exist_ok=True)

        log_q = MPQueue()
        key = (str(user['_id']), history_id)

        # ✅ 播种/刷新实时状态（用 latest_epoch 和真实 total_epoch）
        train_status[key] = {
            "current_epoch": latest_epoch,
            "total_epoch":   int(opt.n_epochs),
            "current_iter":  0,
            "total_iter":    0,
            "last_log":      f"resuming from checkpoint {latest_epoch}",
            "metrics":       {}
        }

        process = Process(target=run_training_wrapper,
                          args=(opt, directories, stage, log_q, str(user['_id']), history_id))
        process.start()

        train_processes[key]  = process
        train_log_queues[key] = log_q

        return jsonify({'message': f'{stage} resume training from checkpoint {latest_epoch} started'}), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


# show test image logic
@auth_bp.route('/get-latest-test-image', methods=['POST'])
@jwt_required()
def get_latest_test_image():
    import glob
    import base64

    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    data = request.get_json()
    stage = data.get('stage', 'stage1')
    history_id = data.get('history_id')

    if not history_id or not re.match(r'^history_\d+$', history_id):
        return jsonify({'error': 'Invalid history_id'}), 400

    test_dir = os.path.join(current_app.config['UPLOAD_ROOT'], username, history_id, 'Test', stage.capitalize())
    # print(f"test path ------ {test_dir}") # more visible
    if not os.path.exists(test_dir):
        return jsonify({'error': 'Test directory not found'}), 404
    
    sr_images = sorted(
        [f for f in glob.glob(os.path.join(test_dir, '*.png'))],
        key=os.path.getmtime,
        reverse=True
    )

    
    if not sr_images: # if sr_images (which is a list) is empty
        return jsonify({'No SR image found'}), 200

    latest_path = sr_images[0]
    print(latest_path)

    with open(latest_path, "rb") as img_f:
        encoded = base64.b64encode(img_f.read()).decode('utf-8')

    return jsonify({
        'image_base64': f"data:image/png;base64,{encoded}",
        'filename': os.path.basename(latest_path)
    }), 200


@auth_bp.route('/train-progress', methods=['GET'])
@jwt_required()
def train_progress():
    history_id = request.args.get('history_id','').strip()
    stage = (request.args.get('stage','stage1') or 'stage1').lower()

    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})

    key = (str(user['_id']), history_id)
    # 既看队列也看进程是否存活，避免误判
    running = (key in train_log_queues) or (
        key in train_processes and train_processes[key].is_alive()
    )

    if running:
        st = train_status.get(key, {})
        return jsonify({
            "stage": stage,
            "running": True,
            "current_epoch": int(st.get("current_epoch") or 0),
            "total_epoch": int(st.get("total_epoch") or 0),
            "current_iter": int(st.get("current_iter") or 0),
            "total_iter": int(st.get("total_iter") or 0),
            "last_log": st.get("last_log") or ""
        }), 200

    # 只有不在跑时，才用 checkpoint 兜底
    base_dir = os.path.join(current_app.config['UPLOAD_ROOT'], user['username'], history_id)
    stage_cap = stage[0].upper() + stage[1:]
    ckpt_dir = os.path.join(base_dir, "checkpoints", stage_cap)

    current_epoch = 0
    if os.path.isdir(ckpt_dir):
        pts = [f for f in os.listdir(ckpt_dir) if f.endswith('.pt') and f[:-3].isdigit()]
        if pts:
            current_epoch = max(int(f[:-3]) for f in pts)

    total_epoch = int(
        train_status.get(key, {}).get("total_epoch") or
        get_default_train_options(stage)['n_epochs']
    )

    return jsonify({
        "stage": stage,
        "running": False,
        "current_epoch": current_epoch,
        "total_epoch": total_epoch,
        "current_iter": 0,
        "total_iter": 0,
        "last_log": ""
    }), 200


@auth_bp.route('/history-list', methods=['GET'])
@jwt_required()
def history_list():
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
    user = mongo.db.users.find_one({'_id': ObjectId(get_jwt_identity())})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    user_root = os.path.join(UPLOAD_ROOT, user['username'])
    # 列出所有 history_* 文件夹并排序
    histories = sorted(
        [d for d in os.listdir(user_root) if d.startswith('history_')],
        key=lambda x: int(x.split('_')[1])
    )
    return jsonify({'histories': histories}), 200


@auth_bp.route('/list-checkpoints', methods=['GET'])
@jwt_required()
def list_checkpoints():
    UPLOAD_ROOT = current_app.config['UPLOAD_ROOT']
    user_id = get_jwt_identity()
    user = mongo.db.users.find_one({'_id': ObjectId(user_id)})

    if not user:
        return jsonify({'error': 'User not found'}), 404

    username = user['username']
    # 如果没传，或者格式不对，就自动选最新那个 history_xxx
    history_id = request.args.get('history_id', '').strip()
    print("history_id",history_id)
    if not re.match(r'^history_\d+$', history_id):
        # 列出所有 history_* 文件夹
        user_root = os.path.join(UPLOAD_ROOT, username)
        all_histories = [d for d in os.listdir(user_root)
                         if os.path.isdir(os.path.join(user_root, d)) and d.startswith('history_')]
        if not all_histories:
            return jsonify({'checkpoints': []}), 200
        # 排序后取最新
        all_histories.sort(key=lambda x: int(x.split('_')[1]))
        history_id = all_histories[-1]

    # 构造 Stage2 checkpoints 文件夹路径
    checkpoint_dir = os.path.join(UPLOAD_ROOT, username, history_id, 'checkpoints', 'Stage2')
    print("checkpoint_dir",checkpoint_dir)

    if not os.path.exists(checkpoint_dir):
        print("Not the checkpoint path")
        return jsonify({'checkpoints': []}), 200

    # 获取所有 .pt 文件名
    checkpoint_files = sorted([
        f for f in os.listdir(checkpoint_dir)
        if os.path.isfile(os.path.join(checkpoint_dir, f)) and f.endswith('.pt')
    ])
    print("ck files",checkpoint_files)

    return jsonify({'checkpoints': checkpoint_files}), 200


# ================== download Stage-2 result ==================
@auth_bp.route("/download-stage2-result")
@jwt_required()
def dl_stage2():
    history_id = request.args.get("history_id")
    fname      = request.args.get("fname", "")
    user_id    = get_jwt_identity()

    # ---------- 基础校验 ----------
    user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return jsonify({"error": "User not found"}), 404
    if not history_id or not fname:
        return jsonify({"error": "missing param"}), 400

    # ---------- 正确的文件路径 ----------
    # uploads_root/<username>/<history_id>/Inference/Stage2/3D_Final.h5|tif
    path = os.path.join(
        current_app.config["UPLOAD_ROOT"],
        user["username"],
        history_id,
        "Inference",
        "Stage2",
        fname,
    )
    if not os.path.exists(path):
        return jsonify({"error": "file not found"}), 404

    # ---------- 流式返回 ----------
    def generate():
        with open(path, "rb") as f:
            while (chunk := f.read(8192)):
                yield chunk

    # 简单猜测 mime；默认 octet-stream
    if fname.lower().endswith(".h5"):
        mime = "application/x-hdf5"
    elif fname.lower().endswith((".tif", ".tiff")):
        mime = "image/tiff"
    else:
        mime = "application/octet-stream"

    # attachment; filename*=utf-8''... 兼容中文
    headers = {
        "Content-Disposition": f"attachment; filename*=UTF-8''{fname}"
    }

    return current_app.response_class(generate(), mimetype=mime, headers=headers)

@auth_bp.route("/download-stage2-zip")
@jwt_required()
def download_stage2_zip():
    from zipfile import ZipFile, ZIP_DEFLATED
    import tempfile

    history_id = request.args.get("history_id", "").strip()
    user_id = get_jwt_identity()

    user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return jsonify({"error": "User not found"}), 404
    if not history_id or not re.match(r"^history_\d+$", history_id):
        return jsonify({"error": "Invalid or missing history_id"}), 400

    base_dir = os.path.join(
        current_app.config["UPLOAD_ROOT"],
        user["username"],
        history_id,
        "Inference",
        "Stage2",
    )
    h5_path  = os.path.join(base_dir, "3D_Final.h5")
    tif_path = os.path.join(base_dir, "3D_Final.tif")

    missing = [p for p in [h5_path, tif_path] if not os.path.exists(p)]
    if missing:
        return jsonify({"error": f"Missing file(s): {', '.join(os.path.basename(x) for x in missing)}"}), 404

    # 用临时文件打包（避免把大文件全放内存）
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".zip")
    tmp_name = tmp.name
    tmp.close()

    with ZipFile(tmp_name, "w", ZIP_DEFLATED) as zf:
        zf.write(h5_path, arcname="3D_Final.h5")
        zf.write(tif_path, arcname="3D_Final.tif")

    # send_file 会自动带 Content-Length，前端可显示进度
    return send_file(
        tmp_name,
        mimetype="application/zip",
        as_attachment=True,
        download_name=f"{history_id}_stage2_results.zip",
        max_age=0,
        conditional=True,
    )
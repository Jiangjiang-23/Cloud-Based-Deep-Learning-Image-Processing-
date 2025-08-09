# # from datetime import datetime
# # from app import db
# # import bcrypt

# # class User(db.Model):
# #     __tablename__ = 'users'
    
# #     id = db.Column(db.Integer, primary_key=True)
# #     username = db.Column(db.String(80), unique=True, nullable=False, index=True)
# #     email = db.Column(db.String(120), unique=True, nullable=False, index=True)
# #     password_hash = db.Column(db.String(255), nullable=False)
# #     created_at = db.Column(db.DateTime, default=datetime.utcnow)
# #     updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
# #     is_active = db.Column(db.Boolean, default=True)
    
# #     def __repr__(self):
# #         return f'<User {self.username}>'
    
# #     def set_password(self, password):
# #         """Hash and set password"""
# #         self.password_hash = bcrypt.hashpw(
# #             password.encode('utf-8'),
# #             bcrypt.gensalt()
# #         ).decode('utf-8')
    
# #     def check_password(self, password):
# #         """Check if provided password matches hash"""
# #         return bcrypt.checkpw(
# #             password.encode('utf-8'),
# #             self.password_hash.encode('utf-8')
# #         )
    
# #     def to_dict(self):
# #         """Convert user to dictionary (exclude sensitive data)"""
# #         return {
# #             'id': self.id,
# #             'username': self.username,
# #             'email': self.email,
# #             'created_at': self.created_at.isoformat(),
# #             'is_active': self.is_active
# #         }


# from datetime import datetime
# from mongoengine import Document, StringField, EmailField, BooleanField, DateTimeField
# import bcrypt

# class User(Document):
#     meta = {'collection': 'users'}  

#     username = StringField(required=True, unique=True, max_length=80)
#     email = EmailField(required=True, unique=True)
#     password_hash = StringField(required=True, max_length=255)
#     created_at = DateTimeField(default=datetime.utcnow)
#     updated_at = DateTimeField(default=datetime.utcnow)
#     is_active = BooleanField(default=True)

#     def __repr__(self):
#         return f'<User {self.username}>'

#     def set_password(self, password):
#         self.password_hash = bcrypt.hashpw(
#             password.encode('utf-8'),
#             bcrypt.gensalt()
#         ).decode('utf-8')

#     def check_password(self, password):
#         return bcrypt.checkpw(
#             password.encode('utf-8'),
#             self.password_hash.encode('utf-8')
#         )

#     def to_dict(self):
#         return {
#             'id': str(self.id),  
#             'username': self.username,
#             'email': self.email,
#             'created_at': self.created_at.isoformat(),
#             'is_active': self.is_active
#         }
from flask_socketio import join_room
from services import get_user_from_token
from extensions import socketio
from models.user import UserRole

@socketio.on("connect")
def on_connect(auth):
    token = auth.get("token") if isinstance(auth, dict) else None
    user = get_user_from_token(token)
    if user is None:
        return False
    
    #Korisnici na uspesnoj auth ulazre, kada zavrse izlaze iz sobe
    #Admini se grupisu u istu sobu
    join_room(f"user:{user.id}")
    if user.role == UserRole.ADMIN:
        join_room("admins")
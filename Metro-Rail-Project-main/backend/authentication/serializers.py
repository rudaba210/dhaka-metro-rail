from django.contrib.auth import authenticate
from rest_framework import serializers
from metro.models import User

class UserSerializer(serializers.ModelSerializer):
    is_admin = serializers.SerializerMethodField()

    def get_is_admin(self, user):
        return user.is_admin or user.is_superuser

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'name', 'is_admin')

class RegisterSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'name')
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        user = User.objects.create_user(
            validated_data['username'],
            validated_data['email'],
            validated_data['password']
        )
        user.name = validated_data.get('name', '')
        user.save()
        return user

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, data):
        
        # First try to find user by email
        try:
            user_obj = User.objects.get(email=data['email'])
            username = user_obj.username
        except User.DoesNotExist:
            # If not found by email, use the email as username
            username = data['email']
        
        # Try to authenticate
        user = authenticate(username=username, password=data['password'])
        
        if user and user.is_active:
            return user
            
        raise serializers.ValidationError("Incorrect Credentials") 
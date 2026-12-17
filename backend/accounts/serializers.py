from uuid import uuid4

from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.core.exceptions import ValidationError as DjangoValidationError
from .models import get_effective_plan

User = get_user_model()


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields.pop(self.username_field, None)
        self.fields["email"] = serializers.EmailField()

    def validate(self, attrs):
        email = attrs["email"].strip().lower()

        try:
            user = User.objects.get(email__iexact=email)
        except (User.DoesNotExist, User.MultipleObjectsReturned):
            raise AuthenticationFailed("auth_invalid_credentials")

        try:
            return super().validate({
                self.username_field: user.get_username(),
                "password": attrs["password"],
            })
        except AuthenticationFailed:
            raise AuthenticationFailed("auth_invalid_credentials")


class UserProfileSerializer(serializers.ModelSerializer):
    effective_plan = serializers.SerializerMethodField()

    def get_effective_plan(self, obj):
        return get_effective_plan(obj)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "display_name",
            "language",
            "currency",
            "timezone",
            "onboarding_completed",
            "effective_plan",
        ]
        read_only_fields = ["id", "email"]


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        error_messages={
            "required": "auth_email_required",
            "blank": "auth_email_required",
            "invalid": "auth_email_invalid",
        },
    )
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        error_messages={
            "required": "auth_password_required",
            "blank": "auth_password_required",
        },
    )

    class Meta:
        model = User
        fields = ["id", "email", "password", "display_name"]
        read_only_fields = ["id"]

    def validate_email(self, value):
        email = value.strip().lower()

        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("auth_email_exists")

        return email

    def validate(self, attrs):
        user = User(
            email=attrs["email"],
            display_name=attrs.get("display_name", ""),
        )

        password_errors = {
            "password_too_short": "auth_password_too_short",
            "password_too_common": "auth_password_too_common",
            "password_entirely_numeric": "auth_password_numeric",
            "password_too_similar": "auth_password_too_similar",
        }

        try:
            validate_password(attrs["password"], user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({
                "password": [
                    password_errors.get(
                        error.code,
                        "auth_password_invalid",
                    )
                    for error in exc.error_list
                ],
            })

        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            username=uuid4().hex,
            **validated_data,
        )

from rest_framework import serializers

from .models import Client


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = [
            "id",
            "name",
            "phone",
            "email",
            "instagram",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

        extra_kwargs = {
            "name": {
                "error_messages": {
                    "required": "client_name_required",
                    "blank": "client_name_required",
                    "max_length": "field_too_long",
                },
            },
            "phone": {
                "error_messages": {
                    "max_length": "field_too_long",
                },
            },
            "email": {
                "error_messages": {
                    "invalid": "client_email_invalid",
                    "max_length": "field_too_long",
                },
            },
            "instagram": {
                "error_messages": {
                    "max_length": "field_too_long",
                },
            },
            "notes": {
                "error_messages": {
                    "max_length": "field_too_long",
                },
            },
        }

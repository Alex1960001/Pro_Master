from rest_framework import serializers

from .models import Service


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = [
            "id",
            "name",
            "price",
            "duration_minutes",
            "description",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

        extra_kwargs = {
            "name": {
                "error_messages": {
                    "required": "service_name_required",
                    "blank": "service_name_required",
                    "max_length": "field_too_long",
                },
            },
            "price": {
                "error_messages": {
                    "required": "service_price_required",
                    "null": "service_price_required",
                    "invalid": "service_price_invalid",
                    "min_value": "service_price_too_low",
                    "max_value": "service_price_too_high",
                    "max_digits": "service_price_too_high",
                    "max_whole_digits": "service_price_too_high",
                    "max_decimal_places": "service_price_precision",
                },
            },
            "duration_minutes": {
                "error_messages": {
                    "required": "service_duration_required",
                    "null": "service_duration_required",
                    "invalid": "service_duration_invalid",
                    "min_value": "service_duration_too_low",
                    "max_value": "service_duration_too_high",
                },
            },
            "description": {
                "error_messages": {
                    "max_length": "field_too_long",
                },
            },
            "is_active": {
                "error_messages": {
                    "invalid": "service_active_invalid",
                },
            },
        }

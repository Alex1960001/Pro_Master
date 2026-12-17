from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from clients.models import Client
from services.models import Service

from .models import Appointment, AppointmentItem, AppointmentMaterialUsage


class AppointmentItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentItem
        fields = [
            "id",
            "service",
            "name",
            "price",
            "duration_minutes",
        ]
        read_only_fields = fields


class AppointmentMaterialUsageSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentMaterialUsage

        fields = [
            "id",
            "material",
            "name",
            "unit",
            "quantity",
            "unit_cost",
            "total_cost",
        ]

        read_only_fields = fields


class AppointmentSerializer(serializers.ModelSerializer):
    client = serializers.PrimaryKeyRelatedField(
        queryset=Client.objects.none(),
    )
    client_name = serializers.CharField(
        source="client.name",
        read_only=True,
    )
    service_ids = serializers.PrimaryKeyRelatedField(
        queryset=Service.objects.none(),
        many=True,
        write_only=True,
        allow_empty=False,
    )
    items = AppointmentItemSerializer(
        many=True,
        read_only=True,
    )
    total_price = serializers.SerializerMethodField()
    final_price = serializers.SerializerMethodField()
    total_duration_minutes = serializers.SerializerMethodField()
    ends_at = serializers.SerializerMethodField()
    material_usages = AppointmentMaterialUsageSerializer(
        many=True,
        read_only=True,
    )

    materials_cost = serializers.SerializerMethodField()

    amount_after_materials = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            "id",
            "client",
            "starts_at",
            "ends_at",
            "status",
            "notes",
            "service_ids",
            "items",
            "total_price",
            "adjustment_amount",
            "adjustment_note",
            "final_price",
            "total_duration_minutes",
            "material_usages",
            "materials_cost",
            "amount_after_materials",
            "created_at",
            "updated_at",
            "client_name",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "adjustment_amount",
            "adjustment_note",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            self.fields["client"].queryset = (
                Client.objects.filter(owner=request.user)
            )
            self.fields["service_ids"].child_relation.queryset = (
                Service.objects.filter(
                    owner=request.user,
                    is_active=True,
                )
            )

    def validate(self, attrs):
        instance = self.instance

        status = attrs.get(
            "status",
            instance.status if instance else Appointment.Status.SCHEDULED,
        )

        if status == Appointment.Status.CANCELLED:
            return attrs

        starts_at = attrs.get(
            "starts_at",
            instance.starts_at if instance else None,
        )

        if starts_at is None:
            return attrs

        services = attrs.get("service_ids")

        if services is not None:
            duration = sum(
                service.duration_minutes
                for service in services
            )
        elif instance is not None:
            duration = self.get_total_duration_minutes(instance)
        else:
            return attrs

        ends_at = starts_at + timedelta(minutes=duration)

        appointments = (
            Appointment.objects
            .filter(
                owner=self.context["request"].user,
                starts_at__lt=ends_at,
            )
            .exclude(status=Appointment.Status.CANCELLED)
            .prefetch_related("items")
        )

        if instance is not None:
            appointments = appointments.exclude(pk=instance.pk)

        for appointment in appointments:
            other_duration = self.get_total_duration_minutes(
                appointment
            )
            other_ends_at = appointment.starts_at + timedelta(
                minutes=other_duration
            )

            if starts_at < other_ends_at:
                raise serializers.ValidationError({
                    "starts_at": "appointment_overlap",
                })

        return attrs

    def validate_service_ids(self, services):
        ids = [service.pk for service in services]

        if len(ids) != len(set(ids)):
            raise serializers.ValidationError(
                "appointment_duplicate_service"
            )

        return services

    def get_total_price(self, obj):
        total = sum(
            (item.price for item in obj.items.all()),
            Decimal("0.00"),
        )
        return format(total, ".2f")

    def get_final_price(self, obj):
        service_total = Decimal(self.get_total_price(obj))

        return format(
            service_total + obj.adjustment_amount,
            ".2f",
        )

    def get_total_duration_minutes(self, obj):
        return sum(
            item.duration_minutes
            for item in obj.items.all()
        )

    def get_ends_at(self, obj):
        ends_at = obj.starts_at + timedelta(
            minutes=self.get_total_duration_minutes(obj)
        )
        return serializers.DateTimeField().to_representation(
            ends_at
        )

    def get_materials_cost(self, obj):
        total = sum(
            (
                usage.total_cost
                for usage in obj.material_usages.all()
            ),
            Decimal("0.00"),
        )

        return format(total, ".2f")

    def get_amount_after_materials(self, obj):
        # До завершения фактический расход ещё не сохранён.
        if obj.status != Appointment.Status.COMPLETED:
            return None

        final_total = Decimal(self.get_final_price(obj))
        materials_total = Decimal(self.get_materials_cost(obj))

        return format(
            final_total - materials_total,
            ".2f",
        )

    def save_items(self, appointment, services):
        AppointmentItem.objects.bulk_create([
            AppointmentItem(
                appointment=appointment,
                service=service,
                name=service.name,
                price=service.price,
                duration_minutes=service.duration_minutes,
            )
            for service in services
        ])

    @transaction.atomic
    def create(self, validated_data):
        services = validated_data.pop("service_ids")

        appointment = Appointment.objects.create(
            **validated_data
        )

        self.save_items(appointment, services)

        return appointment

    @transaction.atomic
    def update(self, instance, validated_data):
        services = validated_data.pop("service_ids", None)

        instance = super().update(instance, validated_data)

        if services is not None:
            instance.items.all().delete()
            self.save_items(instance, services)

        return instance

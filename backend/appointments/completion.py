from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from materials.models import Material

from .models import Appointment, AppointmentMaterialUsage


class MaterialUsageInputSerializer(serializers.Serializer):
    material = serializers.IntegerField(min_value=1)

    quantity = serializers.DecimalField(
        max_digits=12,
        decimal_places=3,
        min_value=Decimal("0.001"),
    )


class AppointmentCompletionSerializer(serializers.Serializer):
    materials = MaterialUsageInputSerializer(
        many=True,
        allow_empty=True,
    )

    adjustment_amount = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
    )

    adjustment_note = serializers.CharField(
        max_length=255,
        required=False,
        allow_blank=True,
        default="",
        trim_whitespace=True,
    )

    def validate_materials(self, value):
        ids = [item["material"] for item in value]

        if len(ids) != len(set(ids)):
            raise serializers.ValidationError(
                "appointment_duplicate_material"
            )

        return value


@transaction.atomic
def complete_appointment(
    *,
    appointment_id,
    owner,
    usages,
    adjustment_amount=Decimal("0.00"),
    adjustment_note="",
):
    appointment = get_object_or_404(
        Appointment.objects.select_for_update(),
        pk=appointment_id,
        owner=owner,
    )

    requested = {
        item["material"]: item["quantity"]
        for item in usages
    }

    # Повторный запрос должен полностью совпадать с сохранённым.
    if appointment.status == Appointment.Status.COMPLETED:
        existing = {
            item.material_id: item.quantity
            for item in appointment.material_usages.all()
        }

        if requested != existing:
            raise ValidationError({
                "materials": "appointment_completion_conflict"
            })

        if (
            appointment.adjustment_amount != adjustment_amount
            or appointment.adjustment_note != adjustment_note
        ):
            raise ValidationError({
                "adjustment_amount": (
                    "Запись уже завершена с другой суммой "
                    "или комментарием корректировки."
                )
            })

        return appointment

    if appointment.status != Appointment.Status.SCHEDULED:
        raise ValidationError({
            "status": "appointment_completion_not_scheduled"
        })

    items = list(appointment.items.all())

    duration_minutes = sum(
        item.duration_minutes
        for item in items
    )

    ends_at = appointment.starts_at + timedelta(
        minutes=duration_minutes
    )

    if timezone.now() < ends_at:
        raise ValidationError({
            "status": "appointment_completion_too_early"
        })

    service_total = sum(
        (item.price for item in items),
        Decimal("0.00"),
    )

    if service_total + adjustment_amount < Decimal("0.00"):
        raise ValidationError({
            "adjustment_amount": (
                "Скидка не может превышать стоимость услуг."
            )
        })

    # Блокируем материалы в одинаковом порядке.
    material_ids = sorted(requested)

    materials = list(
        Material.objects.select_for_update()
        .filter(
            owner=owner,
            pk__in=material_ids,
        )
        .order_by("pk")
    )

    if len(materials) != len(material_ids):
        raise ValidationError({
            "materials": "appointment_material_unavailable"
        })

    records = []

    for material in materials:
        quantity = requested[material.pk]

        if not material.is_active:
            raise ValidationError({
                "materials": "appointment_material_unavailable"
            })

        if (
            material.unit == Material.Unit.PIECE
            and quantity != quantity.to_integral_value()
        ):
            raise ValidationError({
                "materials": "material_quantity_whole_required"
            })

        if quantity > material.stock_quantity:
            raise ValidationError({
                "materials": "appointment_material_insufficient"
            })

        total_cost = (
            quantity * material.average_unit_cost
        ).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )

        records.append(
            AppointmentMaterialUsage(
                appointment=appointment,
                material=material,
                name=material.name,
                unit=material.unit,
                quantity=quantity,
                unit_cost=material.average_unit_cost,
                total_cost=total_cost,
            )
        )

    # Все проверки выполнены — теперь списываем материалы.
    for material in materials:
        material.stock_quantity -= requested[material.pk]

        material.save(
            update_fields=[
                "stock_quantity",
                "updated_at",
            ]
        )

    AppointmentMaterialUsage.objects.bulk_create(records)

    appointment.adjustment_amount = adjustment_amount
    appointment.adjustment_note = adjustment_note
    appointment.status = Appointment.Status.COMPLETED

    appointment.save(
        update_fields=[
            "adjustment_amount",
            "adjustment_note",
            "status",
            "updated_at",
        ]
    )

    return appointment

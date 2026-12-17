from decimal import Decimal, ROUND_HALF_UP

from rest_framework import serializers

from .models import Material, MaterialPurchase
from django.db import transaction


class MaterialSerializer(serializers.ModelSerializer):
    unit_cost = serializers.SerializerMethodField()
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Material
        fields = [
            "id",
            "name",
            "unit",
            "package_price",
            "package_quantity",
            "stock_quantity",
            "low_stock_threshold",
            "unit_cost",
            "average_unit_cost",
            "is_low_stock",
            "notes",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "average_unit_cost",
            "created_at",
            "updated_at",
        ]

    def get_unit_cost(self, obj):
        return format(obj.unit_cost, ".6f")

    def validate_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "material_name_required"
            )

        return value

    def validate(self, attrs):
        instance = self.instance

        if (
            instance is not None
            and "unit" in attrs
            and attrs["unit"] != instance.unit
        ):
            raise serializers.ValidationError({
                "unit": "material_unit_locked"
            })

        if (
            instance is not None
            and "stock_quantity" in attrs
        ):
            raise serializers.ValidationError({
                "stock_quantity": "material_stock_readonly"
            })

        unit = attrs.get(
            "unit",
            instance.unit if instance else Material.Unit.GRAM,
        )

        # Штучные материалы должны иметь целые количества.
        if unit == Material.Unit.PIECE:
            for field in [
                "package_quantity",
                "stock_quantity",
                "low_stock_threshold",
            ]:
                value = attrs.get(
                    field,
                    getattr(instance, field, Decimal("0")),
                )

                if value != value.to_integral_value():
                    raise serializers.ValidationError({
                        field: "material_quantity_whole_required"
                    })

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        average = (
            validated_data["package_price"]
            / validated_data["package_quantity"]
        ).quantize(
            Decimal("0.000001"),
            rounding=ROUND_HALF_UP,
        )

        return Material.objects.create(
            average_unit_cost=average,
            **validated_data,
        )

    @transaction.atomic
    def update(self, instance, validated_data):
        locked = Material.objects.select_for_update().get(
            pk=instance.pk,
            owner=self.context["request"].user,
        )

        return super().update(locked, validated_data)


class MaterialPurchaseSerializer(serializers.ModelSerializer):
    material = serializers.PrimaryKeyRelatedField(
        queryset=Material.objects.none(),
    )

    material_name = serializers.CharField(
        source="material.name",
        read_only=True,
    )

    unit = serializers.CharField(
        source="material.unit",
        read_only=True,
    )

    unit_cost = serializers.SerializerMethodField()

    class Meta:
        model = MaterialPurchase

        fields = [
            "id",
            "operation_id",
            "material",
            "material_name",
            "unit",
            "purchased_at",
            "quantity",
            "total_price",
            "unit_cost",
            "notes",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            self.fields["material"].queryset = (
                Material.objects.filter(
                    owner=request.user,
                    is_active=True,
                )
            )

    def get_unit_cost(self, obj):
        return format(
            obj.total_price / obj.quantity,
            ".6f",
        )

    @transaction.atomic
    def create(self, validated_data):
        owner = validated_data["owner"]
        material = validated_data["material"]

        # Блокируем материал на время изменения остатка.
        material = Material.objects.select_for_update().get(
            pk=material.pk,
            owner=owner,
        )

        if not material.is_active:
            raise serializers.ValidationError({
                "material": "material_inactive"
            })

        quantity = validated_data["quantity"]

        if (
            material.unit == Material.Unit.PIECE
            and quantity != quantity.to_integral_value()
        ):
            raise serializers.ValidationError({
                "quantity": "material_quantity_whole_required"
            })

        # Повторная отправка не увеличивает остаток ещё раз.
        existing = MaterialPurchase.objects.filter(
            owner=owner,
            operation_id=validated_data["operation_id"],
        ).first()

        if existing is not None:
            same_operation = (
                existing.material_id == material.pk
                and existing.quantity == quantity
                and existing.total_price
                == validated_data["total_price"]
                and existing.purchased_at
                == validated_data["purchased_at"]
                and existing.notes
                == validated_data.get("notes", "")
            )

            if not same_operation:
                raise serializers.ValidationError({
                    "operation_id": "material_operation_conflict"
                })

            return existing

        new_stock = material.stock_quantity + quantity

        if new_stock > Decimal("999999999.999"):
            raise serializers.ValidationError({
                "quantity": "material_stock_too_high"
            })

        purchase = MaterialPurchase.objects.create(
            **validated_data
        )

        previous_value = (
            material.stock_quantity
            * material.average_unit_cost
        )

        new_value = (
            previous_value + validated_data["total_price"]
        )

        material.average_unit_cost = (
            new_value / new_stock
        ).quantize(
            Decimal("0.000001"),
            rounding=ROUND_HALF_UP,
        )

        material.stock_quantity = new_stock

        material.save(
            update_fields=[
                "stock_quantity",
                "average_unit_cost",
                "updated_at",
            ]
        )

        return purchase

from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class Material(models.Model):
    class Unit(models.TextChoices):
        GRAM = "g", "Граммы"
        MILLILITER = "ml", "Миллилитры"
        PIECE = "pcs", "Штуки"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="materials",
        verbose_name="Мастер",
    )

    name = models.CharField(
        "Название",
        max_length=150,
    )

    unit = models.CharField(
        "Единица измерения",
        max_length=3,
        choices=Unit.choices,
        default=Unit.GRAM,
    )

    package_price = models.DecimalField(
        "Цена упаковки",
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0"))],
    )

    package_quantity = models.DecimalField(
        "Количество в упаковке",
        max_digits=12,
        decimal_places=3,
        validators=[MinValueValidator(Decimal("0.001"))],
    )

    stock_quantity = models.DecimalField(
        "Остаток",
        max_digits=12,
        decimal_places=3,
        default=Decimal("0"),
        validators=[MinValueValidator(Decimal("0"))],
    )

    low_stock_threshold = models.DecimalField(
        "Порог предупреждения",
        max_digits=12,
        decimal_places=3,
        default=Decimal("0"),
        validators=[MinValueValidator(Decimal("0"))],
    )
    average_unit_cost = models.DecimalField(
        "Средняя закупочная стоимость единицы",
        max_digits=20,
        decimal_places=6,
        default=Decimal("0"),
        validators=[MinValueValidator(Decimal("0"))],
        editable=False,
    )

    notes = models.TextField(
        "Заметки",
        blank=True,
    )

    is_active = models.BooleanField(
        "Используется",
        default=True,
    )

    created_at = models.DateTimeField(
        "Дата создания",
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        "Дата изменения",
        auto_now=True,
    )

    class Meta:
        ordering = ["name", "id"]
        verbose_name = "Материал"
        verbose_name_plural = "Материалы"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(package_price__gte=0),
                name="material_price_nonnegative",
            ),
            models.CheckConstraint(
                condition=models.Q(package_quantity__gt=0),
                name="material_package_positive",
            ),
            models.CheckConstraint(
                condition=models.Q(stock_quantity__gte=0),
                name="material_stock_nonnegative",
            ),
            models.CheckConstraint(
                condition=models.Q(low_stock_threshold__gte=0),
                name="material_threshold_nonnegative",
            ),
        ]

    @property
    def unit_cost(self):
        return self.package_price / self.package_quantity

    @property
    def is_low_stock(self):
        return (
            self.is_active
            and self.stock_quantity <= self.low_stock_threshold
        )

    def __str__(self):
        return self.name


class MaterialPurchase(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="material_purchases",
    )

    material = models.ForeignKey(
        Material,
        on_delete=models.PROTECT,
        related_name="purchases",
    )

    # Защита от повторного сохранения одной закупки.
    operation_id = models.UUIDField()

    purchased_at = models.DateField(
        "Дата закупки",
    )

    quantity = models.DecimalField(
        "Купленное количество",
        max_digits=12,
        decimal_places=3,
        validators=[MinValueValidator(Decimal("0.001"))],
    )

    total_price = models.DecimalField(
        "Общая стоимость закупки",
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0"))],
    )

    notes = models.TextField(
        "Заметки",
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-purchased_at", "-id"]
        verbose_name = "Закупка материала"
        verbose_name_plural = "Закупки материалов"

        constraints = [
            models.UniqueConstraint(
                fields=["owner", "operation_id"],
                name="unique_material_purchase_operation",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0),
                name="material_purchase_quantity_positive",
            ),
            models.CheckConstraint(
                condition=models.Q(total_price__gte=0),
                name="material_purchase_price_nonnegative",
            ),
        ]

    def __str__(self):
        return f"{self.material} — {self.quantity}"

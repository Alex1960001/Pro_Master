from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from decimal import Decimal


class Appointment(models.Model):
    class Status(models.TextChoices):
        SCHEDULED = "scheduled", "Запланирована"
        COMPLETED = "completed", "Завершена"
        CANCELLED = "cancelled", "Отменена"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="appointments",
        verbose_name="Мастер",
    )
    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.PROTECT,
        related_name="appointments",
        verbose_name="Клиент",
    )
    starts_at = models.DateTimeField("Начало")
    status = models.CharField(
        "Статус",
        max_length=20,
        choices=Status.choices,
        default=Status.SCHEDULED,
    )
    notes = models.TextField("Заметки", blank=True)
    adjustment_amount = models.DecimalField(
        "Прочее: скидка / доплата",
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    adjustment_note = models.CharField(
        "Причина корректировки",
        max_length=255,
        blank=True,
        default="",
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
        ordering = ["starts_at", "id"]
        verbose_name = "Запись"
        verbose_name_plural = "Записи"

    def __str__(self):
        return f"{self.client} — {self.starts_at}"


class AppointmentItem(models.Model):
    appointment = models.ForeignKey(
        Appointment,
        on_delete=models.CASCADE,
        related_name="items",
        verbose_name="Запись",
    )
    service = models.ForeignKey(
        "services.Service",
        on_delete=models.PROTECT,
        related_name="appointment_items",
        verbose_name="Услуга",
    )
    name = models.CharField(
        "Название на момент записи",
        max_length=150,
    )
    price = models.DecimalField(
        "Стоимость на момент записи",
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    duration_minutes = models.PositiveIntegerField(
        "Длительность в минутах",
        validators=[MinValueValidator(1)],
    )

    class Meta:
        ordering = ["id"]
        verbose_name = "Услуга в записи"
        verbose_name_plural = "Услуги в записи"

    def __str__(self):
        return self.name


class AppointmentMaterialUsage(models.Model):
    appointment = models.ForeignKey(
        Appointment,
        on_delete=models.CASCADE,
        related_name="material_usages",
        verbose_name="Запись",
    )

    material = models.ForeignKey(
        "materials.Material",
        on_delete=models.PROTECT,
        related_name="appointment_usages",
        verbose_name="Материал",
    )

    name = models.CharField(
        "Название на момент расхода",
        max_length=150,
    )

    unit = models.CharField(
        "Единица на момент расхода",
        max_length=3,
    )

    quantity = models.DecimalField(
        "Израсходованное количество",
        max_digits=12,
        decimal_places=3,
        validators=[MinValueValidator(Decimal("0.001"))],
    )

    unit_cost = models.DecimalField(
        "Стоимость единицы на момент расхода",
        max_digits=20,
        decimal_places=6,
        validators=[MinValueValidator(Decimal("0"))],
    )

    total_cost = models.DecimalField(
        "Стоимость расхода",
        max_digits=30,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0"))],
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["id"]
        verbose_name = "Расход материала"
        verbose_name_plural = "Расходы материалов"

        constraints = [
            models.UniqueConstraint(
                fields=["appointment", "material"],
                name="unique_appointment_material_usage",
            ),
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0),
                name="appointment_usage_quantity_positive",
            ),
            models.CheckConstraint(
                condition=models.Q(unit_cost__gte=0),
                name="appointment_usage_unit_cost_nonnegative",
            ),
            models.CheckConstraint(
                condition=models.Q(total_cost__gte=0),
                name="appointment_usage_total_nonnegative",
            ),
        ]

    def __str__(self):
        return f"{self.name} — {self.quantity} {self.unit}"

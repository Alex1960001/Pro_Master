from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class Service(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="services",
        verbose_name="Мастер",
    )
    name = models.CharField(
        "Название",
        max_length=150,
    )
    price = models.DecimalField(
        "Стоимость",
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    duration_minutes = models.PositiveIntegerField(
        "Длительность в минутах",
        validators=[MinValueValidator(1)],
    )
    description = models.TextField(
        "Описание",
        blank=True,
    )
    is_active = models.BooleanField(
        "Активна",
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
        verbose_name = "Услуга"
        verbose_name_plural = "Услуги"

    def __str__(self):
        return self.name

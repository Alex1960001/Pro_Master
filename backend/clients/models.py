from django.conf import settings
from django.db import models


class Client(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="clients",
        verbose_name="Мастер",
    )
    name = models.CharField(
        "Имя клиента",
        max_length=150,
    )
    phone = models.CharField(
        "Телефон",
        max_length=32,
        blank=True,
    )
    instagram = models.URLField(
        "Instagram",
        max_length=255,
        blank=True,
    )
    email = models.EmailField(
        "Email",
        blank=True,
    )
    notes = models.TextField(
        "Заметки",
        blank=True,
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
        verbose_name = "Клиент"
        verbose_name_plural = "Клиенты"

    def __str__(self):
        return self.name

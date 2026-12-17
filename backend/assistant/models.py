import uuid

from django.conf import settings
from django.db import models


class AssistantAction(models.Model):
    class Kind(models.TextChoices):
        CREATE = "create", "Создание записи"
        UPDATE = "update", "Изменение записи"
        CANCEL = "cancel", "Отмена записи"
        COMPLETE = "complete", "Завершение записи"
        NOTES = "notes", "Изменение заметки"

    class Status(models.TextChoices):
        PENDING = "pending", "Ожидает подтверждения"
        EXECUTED = "executed", "Выполнено"
        REJECTED = "rejected", "Отклонено"
        EXPIRED = "expired", "Срок подтверждения истёк"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="assistant_actions",
    )

    kind = models.CharField(
        max_length=20,
        choices=Kind.choices,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    appointment = models.ForeignKey(
        "appointments.Appointment",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="assistant_actions",
    )

    # Проверенные сервером параметры предлагаемого действия.
    payload = models.JSONField(default=dict)

    # Снимок исходных данных для проверки перед выполнением.
    snapshot = models.JSONField(default=dict)

    # Данные для карточки подтверждения в приложении.
    preview = models.JSONField(default=dict)

    # Сохранённый результат для повторного запроса подтверждения.
    result = models.JSONField(default=dict)

    expires_at = models.DateTimeField()
    executed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner", "status"]),
        ]

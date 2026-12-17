from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    email = models.EmailField(
        "Email",
        unique=True,
    )
    display_name = models.CharField(
        "Имя мастера",
        max_length=150,
        blank=True,
    )
    language = models.CharField(
        "Язык",
        max_length=10,
        default="ru",
    )
    currency = models.CharField(
        "Валюта",
        max_length=3,
        default="RUB",
    )
    timezone = models.CharField(
        "Часовой пояс",
        max_length=64,
        default="Europe/Moscow",
    )
    onboarding_completed = models.BooleanField(
        "Начальная настройка завершена",
        default=False,
    )

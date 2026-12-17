from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings
from django.utils import timezone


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


class Subscription(models.Model):
    class Plan(models.TextChoices):
        ASSISTANT = "assistant", "Ассистент"
        PRO = "pro", "Pro"

    class BillingPeriod(models.IntegerChoices):
        MONTHLY = 1, "1 месяц"
        QUARTERLY = 3, "3 месяца"
        YEARLY = 12, "1 год"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="subscription",
    )
    plan = models.CharField(max_length=16, choices=Plan.choices)
    billing_period = models.PositiveSmallIntegerField(
        choices=BillingPeriod.choices,
    )
    paid_until = models.DateTimeField(null=True, blank=True)
    cancel_at_period_end = models.BooleanField(default=False)

    stripe_customer_id = models.CharField(
        max_length=255, unique=True, null=True, blank=True,
    )
    stripe_subscription_id = models.CharField(
        max_length=255, unique=True, null=True, blank=True,
    )

    @property
    def has_paid_access(self):
        return self.paid_until is not None and self.paid_until > timezone.now()

    def __str__(self):
        return f"{self.user_id}: {self.get_plan_display()}"


def get_effective_plan(user):
    subscription = getattr(user, "subscription", None)

    if subscription is None or not subscription.has_paid_access:
        return "free"

    return subscription.plan

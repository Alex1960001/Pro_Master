from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

from accounts.models import Subscription, get_effective_plan

from .translations import get_request_language


SUBSCRIPTION_MESSAGES = {
    "assistant_plan_required": {
        "ru": "Текстовый ассистент доступен на тарифах «Ассистент» и Pro.",
        "uk": "Текстовий асистент доступний на тарифах «Асистент» і Pro.",
        "cs": "Textový asistent je dostupný v tarifech Asistent a Pro.",
        "en": "The text assistant is available on the Assistant and Pro plans.",
    },
    "pro_plan_required": {
        "ru": "Голосовые функции доступны только на тарифе Pro.",
        "uk": "Голосові функції доступні лише на тарифі Pro.",
        "cs": "Hlasové funkce jsou dostupné pouze v tarifu Pro.",
        "en": "Voice features are available only on the Pro plan.",
    },
}


class RequiresAssistantPlan(BasePermission):
    allowed_plans = (Subscription.Plan.ASSISTANT, Subscription.Plan.PRO)
    error_code = "assistant_plan_required"

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        if get_effective_plan(request.user) in self.allowed_plans:
            return True

        language = get_request_language(request)
        messages = SUBSCRIPTION_MESSAGES[self.error_code]

        raise PermissionDenied(detail={
            "code": self.error_code,
            "detail": messages.get(language, messages["en"]),
        })


class RequiresProPlan(RequiresAssistantPlan):
    allowed_plans = (Subscription.Plan.PRO,)
    error_code = "pro_plan_required"

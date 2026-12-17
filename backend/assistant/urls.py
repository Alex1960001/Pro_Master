from django.urls import path

from .actions import (
    AssistantActionConfirmView,
    AssistantActionRejectView,
)
from .views import AssistantChatView, AssistantTranscriptionView, AssistantRealtimeTokenView, AssistantSpeechView


urlpatterns = [
    path("chat/", AssistantChatView.as_view(), name="assistant-chat"),
    path("speech/", AssistantSpeechView.as_view(), name="assistant-speech"),
    path(
        "transcribe/",
        AssistantTranscriptionView.as_view(),
        name="assistant-transcribe",
    ),
    path(
        "realtime-token/",
        AssistantRealtimeTokenView.as_view(),
        name="assistant-realtime-token",
    ),
    path(
        "actions/<uuid:action_id>/confirm/",
        AssistantActionConfirmView.as_view(),
        name="assistant-action-confirm",
    ),
    path(
        "actions/<uuid:action_id>/reject/",
        AssistantActionRejectView.as_view(),
        name="assistant-action-reject",
    ),
]

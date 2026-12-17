from rest_framework import serializers

from .translations import get_request_language, translate_message


class ChatInputSerializer(serializers.Serializer):
    message = serializers.CharField(
        max_length=4000,
        allow_blank=False,
        trim_whitespace=True,
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")
        language = get_request_language(request) if request else "ru"

        self.fields["message"].error_messages.update({
            "required": translate_message(
                "assistant_message_required", language,
            ),
            "blank": translate_message(
                "assistant_message_blank", language,
            ),
            "max_length": translate_message(
                "assistant_message_too_long", language,
            ),
            "invalid": translate_message(
                "assistant_message_invalid", language,
            ),
        })

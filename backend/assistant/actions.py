from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.exceptions import ImproperlyConfigured
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from appointments.completion import (
    AppointmentCompletionSerializer,
    complete_appointment,
)
from appointments.models import Appointment
from appointments.serializers import AppointmentSerializer
from clients.models import Client
from materials.models import Material
from services.models import Service

from .models import AssistantAction
from .permissions import RequiresAssistantPlan
from .translations import (
    error_payload,
    get_request_language,
    translate_message,
)


PREPARE_APPOINTMENT_TOOL = {
    "type": "function",
    "name": "prepare_appointment",
    "description": (
        "Подготовить создание записи для подтверждения пользователем. "
        "Не создаёт запись. Используй только реальные ID из поиска. "
        "Клиент, услуги, дата и время должны быть согласованы пользователем."
    ),
    "strict": True,
    "parameters": {
        "type": "object",
        "properties": {
            "client_id": {"type": "integer"},
            "service_ids": {
                "type": "array",
                "items": {"type": "integer"},
                "minItems": 1,
            },
            "starts_at": {
                "type": "string",
                "description": "Дата и время ISO 8601 с часовым смещением кабинета.",
            },
            "notes": {
                "type": "string",
                "description": "Заметка пользователя или пустая строка.",
            },
        },
        "required": ["client_id", "service_ids", "starts_at", "notes"],
        "additionalProperties": False,
    },
}

PREPARE_RESCHEDULE_TOOL = {
    "type": "function",
    "name": "prepare_reschedule",
    "description": (
        "Подготовить перенос существующей записи для подтверждения. "
        "Не изменяет запись. Используй реальный appointment_id "
        "из list_appointments. Новые дата и время должны быть "
        "согласованы пользователем. При неоднозначности уточни запись. "
        "Рабочие часы не ограничены."
    ),
    "strict": True,
    "parameters": {
        "type": "object",
        "properties": {
            "appointment_id": {
                "type": "integer",
                "description": "ID записи из list_appointments.",
            },
            "starts_at": {
                "type": "string",
                "description": "Новое время ISO 8601 с часовым смещением.",
            },
        },
        "required": ["appointment_id", "starts_at"],
        "additionalProperties": False,
    },
}

PREPARE_CANCEL_TOOL = {
    "type": "function",
    "name": "prepare_cancel",
    "description": (
        "Подготовить карточку отмены записи. Не отменяет запись. "
        "Используй ID из list_appointments. "
        "Если подходят несколько записей, уточни выбор."
    ),
    "strict": True,
    "parameters": {
        "type": "object",
        "properties": {
            "appointment_id": {
                "type": "integer",
                "description": "ID записи из list_appointments.",
            },
        },
        "required": ["appointment_id"],
        "additionalProperties": False,
    },
}

PREPARE_COMPLETE_TOOL = {
    "type": "function",
    "name": "prepare_complete",
    "description": (
        "Подготовить завершение записи. Не завершает запись. "
        "Используй appointment_id из list_appointments и реальные ID материалов. "
        "Уточни материалы и количества. Передавай [] только если пользователь "
        "подтвердил, что списывать нечего. Не придумывай скидку или доплату: "
        "если корректировки нет, передай '0.00' и пустой комментарий."
    ),
    "strict": True,
    "parameters": {
        "type": "object",
        "properties": {
            "appointment_id": {"type": "integer"},
            "materials": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "material": {"type": "integer"},
                        "quantity": {"type": "string"},
                    },
                    "required": ["material", "quantity"],
                    "additionalProperties": False,
                },
            },
            "adjustment_amount": {
                "type": "string",
                "description": "Сумма: скидка со знаком минус, доплата со знаком плюс.",
            },
            "adjustment_note": {"type": "string"},
        },
        "required": [
            "appointment_id",
            "materials",
            "adjustment_amount",
            "adjustment_note",
        ],
        "additionalProperties": False,
    },
}

PREPARE_NOTES_TOOL = {
    "type": "function",
    "name": "prepare_notes",
    "description": (
        "Подготовить замену заметки к записи, не меняя саму запись. "
        "Используй appointment_id из list_appointments. Передай полный "
        "новый текст заметки. Пустая строка означает очистку заметки. "
        "Это не комментарий к скидке или доплате."
    ),
    "strict": True,
    "parameters": {
        "type": "object",
        "properties": {
            "appointment_id": {"type": "integer"},
            "notes": {"type": "string"},
        },
        "required": ["appointment_id", "notes"],
        "additionalProperties": False,
    },
}


def action_card(action):
    return {
        "id": str(action.pk),
        "kind": action.kind,
        "status": action.status,
        "expires_at": action.expires_at.isoformat(),
        "preview": action.preview,
    }


def catalog_snapshot(validated_data):
    client = validated_data["client"]
    return {
        "client": {"id": client.pk, "name": client.name},
        "services": [
            {
                "id": service.pk,
                "name": service.name,
                "price": str(service.price),
                "duration_minutes": service.duration_minutes,
            }
            for service in validated_data["service_ids"]
        ],
    }


def appointment_snapshot(appointment):
    return {
        "client_id": appointment.client_id,
        "client_name": appointment.client.name,
        "starts_at": appointment.starts_at.isoformat(),
        "status": appointment.status,
        "notes": appointment.notes,
        "adjustment_amount": str(appointment.adjustment_amount),
        "adjustment_note": appointment.adjustment_note,
        "updated_at": appointment.updated_at.isoformat(),
        "items": [
            {
                "id": item.pk,
                "service_id": item.service_id,
                "name": item.name,
                "price": str(item.price),
                "duration_minutes": item.duration_minutes,
            }
            for item in appointment.items.order_by("pk")
        ],
    }


class PrepareRescheduleSerializer(serializers.Serializer):
    appointment_id = serializers.PrimaryKeyRelatedField(
        queryset=Appointment.objects.none(),
    )
    starts_at = serializers.DateTimeField()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context["request"]
        language = get_request_language(request)

        common_errors = {
            "required": translate_message("assistant_field_required", language),
            "null": translate_message("assistant_field_null", language),
        }

        appointment_field = self.fields["appointment_id"]
        appointment_field.queryset = Appointment.objects.filter(
            owner=request.user,
        )
        unavailable = translate_message("assistant_move_unavailable", language)
        appointment_field.error_messages.update({
            **common_errors,
            "does_not_exist": unavailable,
            "incorrect_type": unavailable,
        })

        invalid_datetime = translate_message(
            "assistant_search_datetime_invalid", language,
        )
        self.fields["starts_at"].error_messages.update({
            **common_errors,
            "invalid": invalid_datetime,
            "date": invalid_datetime,
            "make_aware": invalid_datetime,
            "overflow": translate_message(
                "assistant_search_datetime_out_of_range", language,
            ),
        })


class PrepareCancelSerializer(serializers.Serializer):
    appointment_id = serializers.IntegerField(min_value=1)


class PrepareCompleteSerializer(AppointmentCompletionSerializer):
    appointment_id = serializers.IntegerField(min_value=1)


class PrepareNotesSerializer(serializers.Serializer):
    appointment_id = serializers.IntegerField(min_value=1)
    notes = serializers.CharField(allow_blank=True, trim_whitespace=False)


def _editable_appointment(request, appointment_id, *, lock=False):
    queryset = Appointment.objects.filter(
        pk=appointment_id,
        owner=request.user,
    )
    if lock:
        queryset = queryset.select_for_update()
    return queryset.first()


def _action_validation_error(code, language, *, field="detail"):
    raise ValidationError(
        {field: translate_message(code, language)},
        code=code,
    )


def _completion_materials(owner, usages, *, lock=False):
    queryset = Material.objects.filter(
        owner=owner,
        pk__in=[item["material"] for item in usages],
        is_active=True,
    ).order_by("pk")
    if lock:
        queryset = queryset.select_for_update()

    return [
        {"id": material.pk, "name": material.name, "unit": material.unit}
        for material in queryset
    ]


def _prepare_edit_card(
    *, request, appointment, kind, payload, snapshot, title_code, preview,
):
    action = AssistantAction.objects.create(
        owner=request.user,
        appointment=appointment,
        kind=kind,
        payload=payload,
        snapshot=snapshot,
        preview={
            "title": translate_message(title_code, get_request_language(request)),
            "appointment_id": appointment.pk,
            "client_name": snapshot["appointment"]["client_name"],
            "starts_at": timezone.localtime(appointment.starts_at).isoformat(),
            **preview,
        },
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    return {"action": action_card(action)}


def prepare_appointment(*, request, arguments):
    language = get_request_language(request)
    expected = {"client_id", "service_ids", "starts_at", "notes"}
    if set(arguments) != expected:
        _action_validation_error(
            "assistant_appointment_parameters_invalid", language,
        )

    serializer = AppointmentSerializer(
        data={
            "client": arguments["client_id"],
            "service_ids": arguments["service_ids"],
            "starts_at": arguments["starts_at"],
            "notes": arguments["notes"],
            "status": Appointment.Status.SCHEDULED,
        },
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)

    validated = serializer.validated_data
    starts_at = validated["starts_at"]
    if starts_at <= timezone.now():
        _action_validation_error(
            "assistant_appointment_in_past", language, field="starts_at",
        )

    services = validated["service_ids"]
    duration = sum(service.duration_minutes for service in services)
    total = sum((service.price for service in services), Decimal("0.00"))

    action = AssistantAction.objects.create(
        owner=request.user,
        kind=AssistantAction.Kind.CREATE,
        payload={
            "client": validated["client"].pk,
            "service_ids": [service.pk for service in services],
            "starts_at": starts_at.isoformat(),
            "notes": validated.get("notes", ""),
            "status": Appointment.Status.SCHEDULED,
        },
        snapshot=catalog_snapshot(validated),
        preview={
            "title": translate_message("assistant_create_appointment_title", language),
            "client_name": validated["client"].name,
            "services": [service.name for service in services],
            "starts_at": timezone.localtime(starts_at).isoformat(),
            "ends_at": timezone.localtime(
                starts_at + timedelta(minutes=duration)
            ).isoformat(),
            "duration_minutes": duration,
            "total_price": format(total, ".2f"),
            "notes": validated.get("notes", ""),
        },
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    return {"action": action_card(action)}


def prepare_reschedule(*, request, arguments):
    language = get_request_language(request)
    if set(arguments) != {"appointment_id", "starts_at"}:
        _action_validation_error(
            "assistant_appointment_parameters_invalid", language,
        )

    query = PrepareRescheduleSerializer(
        data=arguments,
        context={"request": request},
    )
    query.is_valid(raise_exception=True)
    appointment = query.validated_data["appointment_id"]
    starts_at = query.validated_data["starts_at"]

    if appointment.status != Appointment.Status.SCHEDULED:
        _action_validation_error("assistant_move_status_invalid", language)

    if starts_at <= timezone.now():
        _action_validation_error(
            "assistant_appointment_in_past", language, field="starts_at",
        )

    if starts_at == appointment.starts_at:
        _action_validation_error(
            "assistant_move_same_time", language, field="starts_at",
        )

    snapshot = appointment_snapshot(appointment)

    serializer = AppointmentSerializer(
        instance=appointment,
        data={"starts_at": starts_at},
        partial=True,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)

    duration = sum(item["duration_minutes"] for item in snapshot["items"])
    action = AssistantAction.objects.create(
        owner=request.user,
        kind=AssistantAction.Kind.UPDATE,
        appointment=appointment,
        payload={"starts_at": starts_at.isoformat()},
        snapshot=snapshot,
        preview={
            "title": translate_message("assistant_move_title", language),
            "appointment_id": appointment.pk,
            "client_name": snapshot["client_name"],
            "services": [item["name"] for item in snapshot["items"]],
            "old_starts_at": timezone.localtime(appointment.starts_at).isoformat(),
            "old_ends_at": timezone.localtime(
                appointment.starts_at + timedelta(minutes=duration)
            ).isoformat(),
            "starts_at": timezone.localtime(starts_at).isoformat(),
            "ends_at": timezone.localtime(
                starts_at + timedelta(minutes=duration)
            ).isoformat(),
            "duration_minutes": duration,
        },
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    return {"action": action_card(action)}


@transaction.atomic
def prepare_cancel(*, request, arguments):
    language = get_request_language(request)
    query = PrepareCancelSerializer(data=arguments)
    query.is_valid(raise_exception=True)

    appointment = _editable_appointment(
        request, query.validated_data["appointment_id"], lock=True,
    )
    if appointment is None:
        _action_validation_error("assistant_cancel_unavailable", language)
    if appointment.status != Appointment.Status.SCHEDULED:
        _action_validation_error("assistant_cancel_status_invalid", language)

    snapshot = appointment_snapshot(appointment)
    action = AssistantAction.objects.create(
        owner=request.user,
        kind=AssistantAction.Kind.CANCEL,
        appointment=appointment,
        payload={"status": Appointment.Status.CANCELLED},
        snapshot=snapshot,
        preview={
            "title": translate_message("assistant_cancel_title", language),
            "appointment_id": appointment.pk,
            "client_name": snapshot["client_name"],
            "services": [item["name"] for item in snapshot["items"]],
            "starts_at": timezone.localtime(appointment.starts_at).isoformat(),
            "notes": snapshot["notes"],
        },
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    return {"action": action_card(action)}


def prepare_complete(*, request, arguments):
    language = get_request_language(request)
    query = PrepareCompleteSerializer(data=arguments)
    query.is_valid(raise_exception=True)
    data = query.validated_data

    appointment = _editable_appointment(request, data["appointment_id"])
    if appointment is None:
        _action_validation_error("assistant_edit_unavailable", language)
    if appointment.status != Appointment.Status.SCHEDULED:
        _action_validation_error("assistant_complete_not_scheduled", language)

    snapshot = appointment_snapshot(appointment)
    duration = sum(item["duration_minutes"] for item in snapshot["items"])
    if timezone.now() < appointment.starts_at + timedelta(minutes=duration):
        _action_validation_error("assistant_complete_too_early", language)

    total = sum(
        (Decimal(item["price"]) for item in snapshot["items"]),
        Decimal("0.00"),
    )
    final_price = total + data["adjustment_amount"]
    if final_price < 0:
        _action_validation_error(
            "assistant_complete_discount_too_large", language,
        )

    materials = _completion_materials(request.user, data["materials"])
    if len(materials) != len(data["materials"]):
        _action_validation_error(
            "assistant_complete_material_unavailable", language,
        )

    usages = [
        {
            "material": item["material"],
            "quantity": format(item["quantity"], ".3f"),
        }
        for item in data["materials"]
    ]
    quantities = {item["material"]: item["quantity"] for item in usages}
    adjustment_amount = format(data["adjustment_amount"], ".2f")

    return _prepare_edit_card(
        request=request,
        appointment=appointment,
        kind=AssistantAction.Kind.COMPLETE,
        payload={
            "materials": usages,
            "adjustment_amount": adjustment_amount,
            "adjustment_note": data["adjustment_note"],
        },
        snapshot={"appointment": snapshot, "materials": materials},
        title_code="assistant_complete_title",
        preview={
            "materials": [
                {**material, "quantity": quantities[material["id"]]}
                for material in materials
            ],
            "adjustment_amount": adjustment_amount,
            "adjustment_note": data["adjustment_note"],
            "final_price": format(final_price, ".2f"),
        },
    )


def prepare_notes(*, request, arguments):
    language = get_request_language(request)
    query = PrepareNotesSerializer(data=arguments)
    query.is_valid(raise_exception=True)
    data = query.validated_data

    appointment = _editable_appointment(request, data["appointment_id"])
    if appointment is None:
        _action_validation_error("assistant_edit_unavailable", language)
    if appointment.status == Appointment.Status.COMPLETED:
        _action_validation_error("assistant_notes_readonly", language)

    snapshot = appointment_snapshot(appointment)
    serializer = AppointmentSerializer(
        instance=appointment,
        data={"notes": data["notes"]},
        partial=True,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)
    notes = serializer.validated_data["notes"]
    if notes == snapshot["notes"]:
        _action_validation_error("assistant_notes_unchanged", language)

    return _prepare_edit_card(
        request=request,
        appointment=appointment,
        kind=AssistantAction.Kind.NOTES,
        payload={"notes": notes},
        snapshot={"appointment": snapshot},
        title_code="assistant_notes_title",
        preview={"old_notes": snapshot["notes"], "notes": notes},
    )


def _edit_conflict(code, language, *, errors=None):
    body = error_payload(code, language)
    if errors is not None:
        body = {**body, "errors": errors}
    return Response(body, status=status.HTTP_409_CONFLICT)


def _mark_rejected(action):
    action.status = AssistantAction.Status.REJECTED
    action.save(update_fields=["status"])


def _reject_stale_edit(action, language):
    _mark_rejected(action)
    return _edit_conflict("assistant_edit_changed", language)


def _executed_response(action, appointment, language, reply_code, *, link=False):
    result = {
        "status": AssistantAction.Status.EXECUTED,
        "appointment_id": appointment.pk,
        "reply": translate_message(reply_code, language),
    }
    action.status = AssistantAction.Status.EXECUTED
    action.executed_at = timezone.now()
    action.result = result

    fields = ["status", "executed_at", "result"]
    if link:
        action.appointment = appointment
        fields.append("appointment")

    action.save(update_fields=fields)
    return Response(result)


def confirm_reschedule(*, request, action, language):
    # Вызывается внутри транзакции подтверждения.
    appointment = _editable_appointment(
        request, action.appointment_id, lock=True,
    )
    if appointment is None:
        return _edit_conflict("assistant_move_unavailable", language)

    if appointment_snapshot(appointment) != action.snapshot:
        _mark_rejected(action)
        return _edit_conflict("assistant_move_changed", language)

    if appointment.status != Appointment.Status.SCHEDULED:
        return _edit_conflict("assistant_move_status_invalid", language)

    serializer = AppointmentSerializer(
        instance=appointment,
        data=action.payload,
        partial=True,
        context={"request": request},
    )
    if not serializer.is_valid():
        return _edit_conflict(
            "assistant_appointment_parameters_outdated",
            language,
            errors=serializer.errors,
        )

    if serializer.validated_data["starts_at"] <= timezone.now():
        return _edit_conflict("assistant_appointment_time_passed", language)

    appointment = serializer.save()
    return _executed_response(
        action, appointment, language, "assistant_appointment_rescheduled",
    )


def confirm_cancel(*, request, action, language):
    # Вызывается внутри транзакции подтверждения.
    appointment = _editable_appointment(
        request, action.appointment_id, lock=True,
    )
    if appointment is None:
        return _edit_conflict("assistant_cancel_unavailable", language)

    if appointment_snapshot(appointment) != action.snapshot:
        _mark_rejected(action)
        return _edit_conflict("assistant_cancel_changed", language)

    if appointment.status != Appointment.Status.SCHEDULED:
        return _edit_conflict("assistant_cancel_status_invalid", language)

    appointment.status = Appointment.Status.CANCELLED
    appointment.save(update_fields=["status", "updated_at"])

    return _executed_response(
        action, appointment, language, "assistant_appointment_cancelled",
    )


def confirm_appointment_edit(*, request, action, language):
    # Вызывается внутри транзакции подтверждения.
    appointment = _editable_appointment(
        request, action.appointment_id, lock=True,
    )
    if appointment is None:
        return _edit_conflict("assistant_edit_unavailable", language)

    if appointment_snapshot(appointment) != action.snapshot["appointment"]:
        return _reject_stale_edit(action, language)

    try:
        if action.kind == AssistantAction.Kind.COMPLETE:
            serializer = AppointmentCompletionSerializer(data=action.payload)
            serializer.is_valid(raise_exception=True)
            data = serializer.validated_data

            materials = _completion_materials(
                request.user, data["materials"], lock=True,
            )
            if materials != action.snapshot["materials"]:
                return _reject_stale_edit(action, language)

            # При ValidationError откатить изменения до формирования ответа 409.
            with transaction.atomic():
                appointment = complete_appointment(
                    appointment_id=appointment.pk,
                    owner=request.user,
                    usages=data["materials"],
                    adjustment_amount=data["adjustment_amount"],
                    adjustment_note=data["adjustment_note"],
                )
            reply_code = "assistant_appointment_completed"

        elif action.kind == AssistantAction.Kind.NOTES:
            if appointment.status == Appointment.Status.COMPLETED:
                return _edit_conflict("assistant_notes_readonly", language)

            serializer = AppointmentSerializer(
                instance=appointment,
                data={"notes": action.payload["notes"]},
                partial=True,
                context={"request": request},
            )
            serializer.is_valid(raise_exception=True)
            with transaction.atomic():
                appointment = serializer.save()
            reply_code = "assistant_appointment_notes_updated"

        else:
            return Response(
                error_payload("assistant_action_kind_unsupported", language),
                status=status.HTTP_400_BAD_REQUEST,
            )

    except ValidationError as exc:
        return _edit_conflict(
            "assistant_appointment_parameters_outdated",
            language,
            errors=exc.detail,
        )

    return _executed_response(action, appointment, language, reply_code)


class AssistantActionDecisionView(APIView):
    permission_classes = [IsAuthenticated, RequiresAssistantPlan]
    decision = None

    @transaction.atomic
    def post(self, request, action_id):
        if self.decision not in {"confirm", "reject"}:
            raise ImproperlyConfigured(
                "AssistantActionDecisionView requires confirm or reject."
            )

        language = get_request_language(request)

        # Сериализуем решения одного мастера и блокируем карточку.
        get_user_model().objects.select_for_update().get(pk=request.user.pk)
        action = (
            AssistantAction.objects.select_for_update()
            .filter(pk=action_id, owner=request.user)
            .first()
        )

        if action is None:
            return Response(
                error_payload("assistant_action_not_found", language),
                status=status.HTTP_404_NOT_FOUND,
            )

        if action.status == AssistantAction.Status.EXECUTED:
            if self.decision == "confirm":
                result = dict(action.result)
                reply_codes = {
                    AssistantAction.Kind.CREATE: "assistant_appointment_created",
                    AssistantAction.Kind.UPDATE: "assistant_appointment_rescheduled",
                    AssistantAction.Kind.CANCEL: "assistant_appointment_cancelled",
                    AssistantAction.Kind.COMPLETE: "assistant_appointment_completed",
                    AssistantAction.Kind.NOTES: "assistant_appointment_notes_updated",
                }
                reply_code = reply_codes.get(action.kind)
                if reply_code:
                    result["reply"] = translate_message(reply_code, language)
                return Response(result)

            return _edit_conflict("assistant_action_already_executed", language)

        if action.status == AssistantAction.Status.REJECTED:
            if self.decision == "reject":
                return Response({
                    "status": action.status,
                    "reply": translate_message("assistant_action_rejected", language),
                })

            return _edit_conflict("assistant_action_already_rejected", language)

        if (
            action.status == AssistantAction.Status.EXPIRED
            or action.expires_at <= timezone.now()
        ):
            action.status = AssistantAction.Status.EXPIRED
            action.save(update_fields=["status"])
            return Response(
                error_payload("assistant_action_expired", language),
                status=status.HTTP_410_GONE,
            )

        # Отказ обрабатывается до вызова любого обработчика подтверждения.
        if self.decision == "reject":
            _mark_rejected(action)
            return Response({
                "status": action.status,
                "reply": translate_message("assistant_action_rejected", language),
            })

        if action.kind in (AssistantAction.Kind.COMPLETE, AssistantAction.Kind.NOTES):
            return confirm_appointment_edit(
                request=request, action=action, language=language,
            )

        if action.kind == AssistantAction.Kind.CANCEL:
            return confirm_cancel(
                request=request, action=action, language=language,
            )

        if action.kind == AssistantAction.Kind.UPDATE:
            return confirm_reschedule(
                request=request, action=action, language=language,
            )

        if action.kind != AssistantAction.Kind.CREATE:
            return Response(
                error_payload("assistant_action_kind_unsupported", language),
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Блокируем каталог на время повторной проверки цены и длительности.
        list(
            Client.objects.select_for_update().filter(
                pk=action.payload["client"],
                owner=request.user,
            )
        )
        list(
            Service.objects.select_for_update()
            .filter(
                pk__in=action.payload["service_ids"],
                owner=request.user,
            )
            .order_by("pk")
        )

        serializer = AppointmentSerializer(
            data=action.payload,
            context={"request": request},
        )
        if not serializer.is_valid():
            return _edit_conflict(
                "assistant_appointment_parameters_outdated",
                language,
                errors=serializer.errors,
            )

        if serializer.validated_data["starts_at"] <= timezone.now():
            return _edit_conflict("assistant_appointment_time_passed", language)

        if catalog_snapshot(serializer.validated_data) != action.snapshot:
            _mark_rejected(action)
            return _edit_conflict("assistant_catalog_changed", language)

        appointment = serializer.save(owner=request.user)
        return _executed_response(
            action,
            appointment,
            language,
            "assistant_appointment_created",
            link=True,
        )


class AssistantActionConfirmView(AssistantActionDecisionView):
    decision = "confirm"


class AssistantActionRejectView(AssistantActionDecisionView):
    decision = "reject"

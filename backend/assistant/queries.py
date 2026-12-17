from datetime import datetime, time, timedelta, timezone as datetime_timezone
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers

from appointments.models import Appointment
from appointments.serializers import AppointmentSerializer
from clients.models import Client
from materials.models import Material
from services.models import Service

from .translations import error_payload, get_request_language, translate_message


RESULT_LIMIT = 50
FREE_WINDOW_LIMIT = 20


class AppointmentQuerySerializer(serializers.Serializer):
    date_from = serializers.DateField()
    date_to = serializers.DateField()

    status = serializers.ChoiceField(
        choices=Appointment.Status.choices,
        required=False,
    )

    client_id = serializers.IntegerField(
        min_value=1,
        required=False,
    )

    def validate(self, attrs):
        first = attrs["date_from"]
        last = attrs["date_to"]

        request = self.context.get("request")
        language = get_request_language(request) if request else "ru"

        if last < first:
            code = "assistant_date_range_invalid"
            raise serializers.ValidationError(
                {"date_to": error_payload(code, language)["detail"]},
                code=code,
            )

        if (last - first).days > 30:
            code = "assistant_date_range_too_long"
            raise serializers.ValidationError(
                {"date_to": error_payload(code, language)["detail"]},
                code=code,
            )

        return attrs


class CatalogQuerySerializer(serializers.Serializer):
    kind = serializers.ChoiceField(
        choices=["clients", "services", "materials"],
    )

    query = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
        default="",
        trim_whitespace=True,
    )
    query_variants = serializers.ListField(
        child=serializers.CharField(max_length=150),
        required=False,
        max_length=3,
    )


def calendar_context():
    """Дата и время, которые будут передаваться ассистенту."""
    tz = ZoneInfo(settings.TIME_ZONE)
    now = timezone.localtime(timezone.now(), tz)

    return {
        "timezone": settings.TIME_ZONE,
        "now": now.isoformat(),
        "today": now.date().isoformat(),
        "working_schedule_available": False,
    }


def list_appointments(*, request, arguments):
    serializer = AppointmentQuerySerializer(
        data=arguments,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    tz = ZoneInfo(settings.TIME_ZONE)

    # Обе даты включаются целиком в часовом поясе кабинета.
    start = datetime.combine(data["date_from"], time.min, tzinfo=tz)
    end = datetime.combine(
        data["date_to"] + timedelta(days=1),
        time.min,
        tzinfo=tz,
    )

    queryset = (
        Appointment.objects
        .filter(
            owner=request.user,
            starts_at__gte=start,
            starts_at__lt=end,
        )
        .select_related("client")
        .prefetch_related("items", "material_usages")
        .order_by("starts_at", "id")
    )

    if "status" in data:
        queryset = queryset.filter(status=data["status"])

    if "client_id" in data:
        queryset = queryset.filter(client_id=data["client_id"])

    rows = list(queryset[:RESULT_LIMIT + 1])
    truncated = len(rows) > RESULT_LIMIT

    with timezone.override(tz):
        serialized = AppointmentSerializer(
            rows[:RESULT_LIMIT],
            many=True,
            context={"request": request},
        ).data

    allowed_fields = (
        "id",
        "client",
        "client_name",
        "starts_at",
        "ends_at",
        "status",
        "items",
        "final_price",
        "total_duration_minutes",
        "updated_at",
    )

    return {
        "timezone": settings.TIME_ZONE,
        "date_from": data["date_from"].isoformat(),
        "date_to": data["date_to"].isoformat(),
        "appointments": [
            {field: row[field] for field in allowed_fields}
            for row in serialized
        ],
        "truncated": truncated,
    }


def search_catalog(*, request, arguments):
    serializer = CatalogQuerySerializer(data=arguments)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    kind = data["kind"]
    query = data["query"]

    if kind == "clients":
        queryset = Client.objects.filter(owner=request.user)
        fields = ("id", "name")

    elif kind == "services":
        queryset = Service.objects.filter(
            owner=request.user,
            is_active=True,
        )
        fields = ("id", "name", "price", "duration_minutes")

    else:
        queryset = Material.objects.filter(
            owner=request.user,
            is_active=True,
        )
        fields = ("id", "name", "unit", "stock_quantity")

    if query:
        queryset = queryset.filter(name__icontains=query)

    rows = list(
        queryset
        .order_by("name", "id")
        .values(*fields)[:RESULT_LIMIT + 1]
    )
    match_type = "standard"
    variants = data.get("query_variants", [])

    if kind == "clients" and query and not rows and variants:
        variant_filter = Q()
        for variant in variants:
            variant_filter |= Q(name__icontains=variant)

        rows = list(
            Client.objects
            .filter(variant_filter, owner=request.user)
            .order_by("name", "id")
            .values("id", "name")[:RESULT_LIMIT + 1]
        )
        if rows:
            match_type = "spelling_variant"

    words = query.split()

    if kind == "clients" and not rows and len(words) == 2:
        last_word = words[-1]
        if len(last_word) >= 3:
            rows = list(
                Client.objects
                .filter(owner=request.user, name__icontains=last_word)
                .order_by("name", "id")
                .values("id", "name")[:RESULT_LIMIT + 1]
            )
            if rows:
                match_type = "last_word_only"

    # Decimal переводим в строки без потери точности.
    for row in rows:
        for field in ("price", "stock_quantity"):
            if field in row:
                row[field] = str(row[field])

    return {
        "kind": kind,
        "match_type": match_type,
        "results": rows[:RESULT_LIMIT],
        "truncated": len(rows) > RESULT_LIMIT,
    }


def _window_range_tool_properties():
    return {
        "starts_at": {
            "type": "string",
            "description": "Начало поиска, ISO 8601 с часовым смещением.",
        },
        "ends_at": {
            "type": "string",
            "description": "Конец поиска, ISO 8601 с часовым смещением.",
        },
    }


FIND_FREE_WINDOWS_TOOL = {
    "type": "function",
    "name": "find_free_windows",
    "description": (
        "Найти свободные интервалы для выбранных услуг. "
        "Не создаёт запись и не резервирует время. "
        "Используй реальные ID активных услуг из поиска. "
        "Рабочий график не ограничивает поиск. "
        "Если указана дата без часов, проверяй весь день "
        "от 00:00 до 00:00 следующего дня. "
        "Если часы указаны, используй указанный диапазон. "
        "Максимальная длина диапазона — 7 суток. "
        "Ночное время допустимо. "
        "Каждый результат содержит начало и конец свободного "
        "интервала и самое позднее допустимое начало записи."
    ),
    "strict": True,
    "parameters": {
        "type": "object",
        "properties": {
            "service_ids": {
                "type": "array",
                "items": {"type": "integer"},
                "minItems": 1,
            },
            **_window_range_tool_properties(),
        },
        "required": ["service_ids", "starts_at", "ends_at"],
        "additionalProperties": False,
    },
}


FIND_RESCHEDULE_WINDOWS_TOOL = {
    "type": "function",
    "name": "find_reschedule_windows",
    "description": (
        "Найти свободные интервалы для переноса запланированной записи. "
        "Используй реальный appointment_id из list_appointments. "
        "Если подходят несколько записей, уточни выбор. "
        "Не меняет запись и не резервирует время. "
        "Рабочий график не ограничивает поиск; ночное время допустимо. "
        "Если указана дата без часов, проверяй весь день "
        "от 00:00 до 00:00 следующего дня. "
        "Если часы указаны, используй указанный диапазон. "
        "Максимальная длина диапазона — 7 суток. "
        "Предлагай до трёх вариантов из suggested_start. "
        "Не предлагай исходное время excluded_start."
    ),
    "strict": True,
    "parameters": {
        "type": "object",
        "properties": {
            "appointment_id": {"type": "integer"},
            **_window_range_tool_properties(),
        },
        "required": ["appointment_id", "starts_at", "ends_at"],
        "additionalProperties": False,
    },
}


class WindowRangeQuerySerializer(serializers.Serializer):
    # Длительности считаем в UTC, в том числе при смене часового смещения.
    starts_at = serializers.DateTimeField(
        default_timezone=datetime_timezone.utc,
    )
    ends_at = serializers.DateTimeField(
        default_timezone=datetime_timezone.utc,
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")
        self.language = get_request_language(request) if request else "ru"
        self.common_errors = {
            "required": self.message("assistant_field_required"),
            "null": self.message("assistant_field_null"),
        }

        datetime_invalid = self.message("assistant_search_datetime_invalid")

        for field_name in ("starts_at", "ends_at"):
            self.fields[field_name].error_messages.update({
                **self.common_errors,
                "invalid": datetime_invalid,
                "date": datetime_invalid,
                "make_aware": datetime_invalid,
                "overflow": self.message(
                    "assistant_search_datetime_out_of_range",
                ),
            })

    def message(self, code):
        return translate_message(code, self.language)

    def raise_field_error(self, field, code):
        raise serializers.ValidationError(
            {field: self.message(code)},
            code=code,
        )

    def validate(self, attrs):
        start = attrs["starts_at"]
        end = attrs["ends_at"]

        if end <= start:
            self.raise_field_error(
                "ends_at",
                "assistant_search_range_invalid",
            )

        if end - start > timedelta(days=7):
            self.raise_field_error(
                "ends_at",
                "assistant_search_range_too_long",
            )

        return attrs


class FreeWindowsQuerySerializer(WindowRangeQuerySerializer):
    service_ids = serializers.PrimaryKeyRelatedField(
        queryset=Service.objects.none(),
        many=True,
        allow_empty=False,
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        services_field = self.fields["service_ids"]
        services_field.error_messages.update({
            **self.common_errors,
            "not_a_list": self.message(
                "assistant_search_services_list_invalid",
            ),
            "empty": self.message("assistant_search_services_empty"),
        })

        service_field = services_field.child_relation
        service_field.error_messages.update({
            **self.common_errors,
            "does_not_exist": self.message(
                "assistant_search_service_unavailable",
            ),
            "incorrect_type": self.message(
                "assistant_search_service_id_invalid",
            ),
        })

        request = self.context.get("request")
        if request and request.user.is_authenticated:
            service_field.queryset = Service.objects.filter(
                owner=request.user,
                is_active=True,
            )

    def validate(self, attrs):
        services = attrs["service_ids"]
        ids = [service.pk for service in services]

        if len(ids) != len(set(ids)):
            self.raise_field_error(
                "service_ids",
                "assistant_search_services_duplicate",
            )

        if sum(service.duration_minutes for service in services) <= 0:
            self.raise_field_error(
                "service_ids",
                "assistant_search_duration_invalid",
            )

        return super().validate(attrs)


class RescheduleWindowsQuerySerializer(WindowRangeQuerySerializer):
    appointment_id = serializers.PrimaryKeyRelatedField(
        queryset=Appointment.objects.none(),
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        field = self.fields["appointment_id"]
        unavailable = self.message("assistant_move_unavailable")
        field.error_messages.update({
            **self.common_errors,
            "does_not_exist": unavailable,
            "incorrect_type": unavailable,
        })

        request = self.context.get("request")
        if request and request.user.is_authenticated:
            field.queryset = (
                Appointment.objects
                .filter(owner=request.user)
                .prefetch_related("items")
            )

    def validate(self, attrs):
        attrs = super().validate(attrs)
        appointment = attrs["appointment_id"]

        if appointment.status != Appointment.Status.SCHEDULED:
            self.raise_field_error(
                "appointment_id",
                "assistant_move_status_invalid",
            )

        duration_minutes = _appointment_duration_minutes(appointment)
        if duration_minutes <= 0:
            self.raise_field_error(
                "appointment_id",
                "assistant_search_duration_invalid",
            )

        attrs["duration_minutes"] = duration_minutes
        return attrs


def _appointment_duration_minutes(appointment):
    return sum(item.duration_minutes for item in appointment.items.all())


def find_free_windows(*, request, arguments):
    serializer = FreeWindowsQuerySerializer(
        data=arguments,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    return _find_windows(
        request=request,
        starts_at=data["starts_at"],
        ends_at=data["ends_at"],
        duration_minutes=sum(
            service.duration_minutes for service in data["service_ids"]
        ),
    )


def find_reschedule_windows(*, request, arguments):
    serializer = RescheduleWindowsQuerySerializer(
        data=arguments,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    appointment = data["appointment_id"]

    return _find_windows(
        request=request,
        starts_at=data["starts_at"],
        ends_at=data["ends_at"],
        duration_minutes=data["duration_minutes"],
        reschedule_appointment=appointment,
    )


def _find_windows(
    *,
    request,
    starts_at,
    ends_at,
    duration_minutes,
    reschedule_appointment=None,
):
    duration = timedelta(minutes=duration_minutes)
    start = max(starts_at, timezone.now())
    end = ends_at
    tz = ZoneInfo(settings.TIME_ZONE)
    language = get_request_language(request)

    result = {
        "timezone": settings.TIME_ZONE,
        "duration_minutes": duration_minutes,
        "working_schedule_checked": False,
        "windows": [],
        "truncated": False,
    }

    excluded_start = None
    if reschedule_appointment is not None:
        excluded_start = reschedule_appointment.starts_at.astimezone(
            datetime_timezone.utc,
        )
        result["excluded_start"] = excluded_start.astimezone(tz).isoformat()

    def localized_result():
        code = (
            "assistant_free_windows_found"
            if result["windows"]
            else "assistant_free_windows_empty"
        )
        result["message"] = translate_message(code, language)
        result["notice"] = (
            translate_message("assistant_free_windows_truncated", language)
            if result["truncated"]
            else None
        )
        return result

    if end - start < duration:
        return localized_result()

    # Запись могла начаться до диапазона и всё ещё занимать время.
    appointments = (
        Appointment.objects
        .filter(
            owner=request.user,
            starts_at__lt=end,
        )
        .exclude(status=Appointment.Status.CANCELLED)
        .prefetch_related("items")
        .order_by("starts_at", "id")
    )

    if reschedule_appointment is not None:
        appointments = appointments.exclude(pk=reschedule_appointment.pk)

    windows = []

    def add_window(window_start, window_end):
        if window_end - window_start < duration:
            return

        latest_start = window_end - duration
        suggested_start = window_start

        # Исходное начало запрещено для переноса, но не занимает интервал.
        if suggested_start == excluded_start:
            if latest_start == window_start:
                return
            suggested_start += min(
                timedelta(minutes=1),
                latest_start - window_start,
            )

        window = {
            "starts_at": window_start.astimezone(tz).isoformat(),
            "ends_at": window_end.astimezone(tz).isoformat(),
            "latest_start": latest_start.astimezone(tz).isoformat(),
        }

        if excluded_start is not None:
            window["suggested_start"] = suggested_start.astimezone(
                tz).isoformat()

        windows.append(window)

    cursor = start

    for appointment in appointments.iterator(chunk_size=200):
        busy_start = appointment.starts_at.astimezone(datetime_timezone.utc)
        busy_end = busy_start + timedelta(
            minutes=_appointment_duration_minutes(appointment),
        )

        if busy_end <= cursor:
            continue

        if busy_start > cursor:
            add_window(cursor, min(busy_start, end))

            if len(windows) > FREE_WINDOW_LIMIT:
                break

        # Объединяем пересекающиеся занятые интервалы.
        cursor = max(cursor, busy_end)

        if cursor >= end:
            break
    else:
        if cursor < end:
            add_window(cursor, end)

    result["windows"] = windows[:FREE_WINDOW_LIMIT]
    result["truncated"] = len(windows) > FREE_WINDOW_LIMIT

    return localized_result()

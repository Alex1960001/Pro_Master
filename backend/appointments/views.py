from django.utils.dateparse import parse_date
from rest_framework import viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from .models import Appointment
from .serializers import AppointmentSerializer
from django.db import transaction
from rest_framework.decorators import action
from rest_framework.response import Response

from .completion import (
    AppointmentCompletionSerializer,
    complete_appointment,
)


class AppointmentViewSet(viewsets.ModelViewSet):
    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = [
        "get",
        "post",
        "put",
        "patch",
        "head",
        "options",
    ]

    def get_queryset(self):
        queryset = (
            Appointment.objects
            .filter(owner=self.request.user)
            .select_related("client")
            .prefetch_related("items", "material_usages")
        )

        params = self.request.query_params

        # Фильтр по статусу, например status=completed.
        status = params.get("status")

        if status is not None:
            if status not in Appointment.Status.values:
                raise ValidationError({
                    "status": "appointment_status_invalid"
                })

            queryset = queryset.filter(status=status)

        # Фильтр по услуге, входящей в запись.
        service_id = params.get("service")

        if service_id is not None:
            try:
                service_id = int(service_id)
            except (TypeError, ValueError):
                raise ValidationError({
                    "service": "appointment_service_invalid"
                })

            if service_id <= 0:
                raise ValidationError({
                    "service": "appointment_service_invalid"
                })

            queryset = queryset.filter(
                items__service_id=service_id,
            ).distinct()

        client_id = params.get("client")

        if client_id is not None:
            try:
                client_id = int(client_id)
            except (TypeError, ValueError):
                raise ValidationError({
                    "client": "appointment_client_invalid"
                })

            if client_id <= 0:
                raise ValidationError({
                    "client": "appointment_client_invalid"
                })

            queryset = queryset.filter(client_id=client_id)

        def read_date(name):
            value = params.get(name)

            if value is None:
                return None

            try:
                result = parse_date(value)
            except ValueError:
                result = None

            if result is None:
                raise ValidationError({
                    name: "appointment_date_invalid"
                })

            return result

        selected_date = read_date("date")
        date_from = read_date("date_from")
        date_to = read_date("date_to")

        if selected_date is not None and (
            date_from is not None or date_to is not None
        ):
            raise ValidationError({
                "date": "appointment_date_filter_conflict"
            })

        if (
            date_from is not None
            and date_to is not None
            and date_from > date_to
        ):
            raise ValidationError({
                "date_to": "appointment_date_range_invalid"
            })

        if selected_date is not None:
            queryset = queryset.filter(starts_at__date=selected_date)

        if date_from is not None:
            queryset = queryset.filter(starts_at__date__gte=date_from)

        if date_to is not None:
            queryset = queryset.filter(starts_at__date__lte=date_to)

        return queryset.order_by("-starts_at", "-id")

    def perform_create(self, serializer):
        requested_status = serializer.validated_data.get(
            "status",
            Appointment.Status.SCHEDULED,
        )

        if requested_status == Appointment.Status.COMPLETED:
            raise ValidationError({
                "status": "appointment_use_complete_action"
            })

        serializer.save(owner=self.request.user)

    @transaction.atomic
    def perform_update(self, serializer):
        locked = (
            Appointment.objects.select_for_update()
            .get(
                pk=serializer.instance.pk,
                owner=self.request.user,
            )
        )

        if locked.status == Appointment.Status.COMPLETED:
            raise ValidationError({
                "status": "appointment_completed_readonly"
            })

        requested_status = serializer.validated_data.get(
            "status",
            locked.status,
        )

        if requested_status == Appointment.Status.COMPLETED:
            raise ValidationError({
                "status": "appointment_use_complete_action"
            })

        serializer.instance = locked
        serializer.save()

    @action(detail=True, methods=["post"], url_path="complete")
    def complete(self, request, pk=None):
        appointment = self.get_object()

        input_serializer = AppointmentCompletionSerializer(
            data=request.data,
        )

        # Сначала проверяем данные.
        input_serializer.is_valid(raise_exception=True)

        # Только после проверки получаем validated_data.
        data = input_serializer.validated_data

        completed = complete_appointment(
            appointment_id=appointment.pk,
            owner=request.user,
            usages=data["materials"],
            adjustment_amount=data["adjustment_amount"],
            adjustment_note=data["adjustment_note"],
        )

        return Response(
            self.get_serializer(completed).data
        )

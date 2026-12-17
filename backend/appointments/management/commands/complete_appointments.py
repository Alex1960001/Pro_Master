from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from appointments.models import Appointment


class Command(BaseCommand):
    help = "Завершает записи, время которых уже закончилось."

    def handle(self, *args, **options):
        now = timezone.now()
        completed = 0

        appointment_ids = (
            Appointment.objects
            .filter(
                status=Appointment.Status.SCHEDULED,
                starts_at__lte=now,
            )
            .values_list("id", flat=True)
        )

        for appointment_id in appointment_ids.iterator():
            with transaction.atomic():
                appointment = (
                    Appointment.objects
                    .select_for_update()
                    .filter(
                        pk=appointment_id,
                        status=Appointment.Status.SCHEDULED,
                    )
                    .first()
                )

                if appointment is None:
                    continue

                durations = list(
                    appointment.items.values_list(
                        "duration_minutes",
                        flat=True,
                    )
                )

                # Некорректные записи без услуг не завершаем.
                if not durations:
                    continue

                ends_at = appointment.starts_at + timedelta(
                    minutes=sum(durations)
                )

                if ends_at <= now:
                    appointment.status = (
                        Appointment.Status.COMPLETED
                    )
                    appointment.save(
                        update_fields=["status", "updated_at"]
                    )
                    completed += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Завершено записей: {completed}"
            )
        )

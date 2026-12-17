from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIRequestFactory, force_authenticate

from clients.models import Client
from services.models import Service

from .models import Appointment
from .views import AppointmentViewSet


User = get_user_model()


class AppointmentAPITests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()

        self.owner = User.objects.create_user(
            username="master",
            email="master@example.com",
            password="TestPassword123!",
        )
        self.other_owner = User.objects.create_user(
            username="other",
            email="other@example.com",
            password="TestPassword123!",
        )

        self.client_record = Client.objects.create(
            owner=self.owner,
            name="Мой клиент",
        )
        self.other_client = Client.objects.create(
            owner=self.other_owner,
            name="Чужой клиент",
        )

        self.service = Service.objects.create(
            owner=self.owner,
            name="Стрижка",
            price=Decimal("1000.00"),
            duration_minutes=60,
        )
        self.other_service = Service.objects.create(
            owner=self.other_owner,
            name="Чужая услуга",
            price=Decimal("500.00"),
            duration_minutes=30,
        )
        self.inactive_service = Service.objects.create(
            owner=self.owner,
            name="Неактивная услуга",
            price=Decimal("300.00"),
            duration_minutes=30,
            is_active=False,
        )

        self.starts_at = (
            timezone.now() + timedelta(days=7)
        ).replace(microsecond=0)

    def api(self, method, data=None, pk=None, authenticated=True):
        actions = {
            "get": "retrieve" if pk is not None else "list",
            "post": "create",
            "patch": "partial_update",
            "delete": "destroy",
        }

        path = "/api/appointments/"
        if pk is not None:
            path += f"{pk}/"

        request = getattr(self.factory, method)(
            path,
            data={} if data is None else data,
            format="json",
        )

        if authenticated:
            force_authenticate(request, user=self.owner)

        view = AppointmentViewSet.as_view({
            method: actions[method],
        })
        kwargs = {"pk": pk} if pk is not None else {}

        return view(request, **kwargs)

    def payload(self, **changes):
        data = {
            "client": self.client_record.pk,
            "service_ids": [self.service.pk],
            "starts_at": self.starts_at.isoformat(),
        }
        data.update(changes)
        return data

    def create_appointment(self, **changes):
        response = self.api("post", self.payload(**changes))
        self.assertEqual(response.status_code, 201, response.data)

        return Appointment.objects.get(pk=response.data["id"])

    def test_authentication_required(self):
        for method in ("get", "post"):
            with self.subTest(method=method):
                response = self.api(
                    method,
                    self.payload() if method == "post" else None,
                    authenticated=False,
                )
                self.assertIn(response.status_code, (401, 403))

        self.assertEqual(Appointment.objects.count(), 0)

    def test_create_sets_owner_and_totals(self):
        # Переданный клиентом owner не должен влиять на владельца.
        response = self.api(
            "post",
            self.payload(owner=self.other_owner.pk),
        )

        self.assertEqual(response.status_code, 201, response.data)

        appointment = Appointment.objects.get(pk=response.data["id"])
        self.assertEqual(appointment.owner_id, self.owner.pk)
        self.assertEqual(response.data["total_price"], "1000.00")
        self.assertEqual(response.data["total_duration_minutes"], 60)

        item = appointment.items.get()
        self.assertEqual(item.service_id, self.service.pk)
        self.assertEqual(item.name, "Стрижка")
        self.assertEqual(item.price, Decimal("1000.00"))
        self.assertEqual(item.duration_minutes, 60)

    def test_list_contains_only_own_appointments(self):
        own = self.create_appointment()
        Appointment.objects.create(
            owner=self.other_owner,
            client=self.other_client,
            starts_at=self.starts_at,
        )

        response = self.api("get")
        self.assertEqual(response.status_code, 200)

        data = response.data
        rows = data["results"] if isinstance(data, dict) else data

        self.assertEqual([row["id"] for row in rows], [own.pk])

    def test_foreign_appointment_returns_404(self):
        foreign = Appointment.objects.create(
            owner=self.other_owner,
            client=self.other_client,
            starts_at=self.starts_at,
        )

        for method in ("get", "patch", "delete"):
            with self.subTest(method=method):
                response = self.api(
                    method,
                    {"notes": "Попытка изменения"} if method == "patch" else None,
                    pk=foreign.pk,
                )
                self.assertEqual(response.status_code, 404)

        foreign.refresh_from_db()
        self.assertEqual(foreign.notes, "")

    def test_create_rejects_invalid_relations(self):
        cases = [
            ("client", {"client": self.other_client.pk}),
            ("service_ids", {"service_ids": [self.other_service.pk]}),
            ("service_ids", {"service_ids": [self.inactive_service.pk]}),
            ("service_ids", {"service_ids": []}),
            (
                "service_ids",
                {"service_ids": [self.service.pk, self.service.pk]},
            ),
        ]

        for field, changes in cases:
            with self.subTest(changes=changes):
                response = self.api("post", self.payload(**changes))
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

        self.assertEqual(Appointment.objects.count(), 0)

    def test_patch_rejects_foreign_relations(self):
        appointment = self.create_appointment()

        cases = [
            {"client": self.other_client.pk},
            {"service_ids": [self.other_service.pk]},
            {"service_ids": [self.inactive_service.pk]},
        ]

        for changes in cases:
            with self.subTest(changes=changes):
                response = self.api("patch", changes, pk=appointment.pk)
                self.assertEqual(response.status_code, 400)

        appointment.refresh_from_db()
        self.assertEqual(appointment.client_id, self.client_record.pk)
        self.assertEqual(
            appointment.items.get().service_id,
            self.service.pk,
        )

    def test_overlapping_appointments_rejected(self):
        self.create_appointment()

        # Раньше, одновременно и внутри существующей записи.
        for minutes in (-30, 0, 30):
            with self.subTest(minutes=minutes):
                starts_at = self.starts_at + timedelta(minutes=minutes)
                response = self.api(
                    "post",
                    self.payload(starts_at=starts_at.isoformat()),
                )

                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    str(response.data["starts_at"][0]),
                    "appointment_overlap",
                )

    def test_adjacent_appointments_allowed(self):
        self.create_appointment()

        # Новая запись начинается ровно после окончания предыдущей.
        self.create_appointment(
            starts_at=(
                self.starts_at + timedelta(minutes=60)
            ).isoformat(),
        )

        self.assertEqual(Appointment.objects.count(), 2)

    def test_cancelled_appointment_does_not_block_time(self):
        appointment = self.create_appointment()

        response = self.api(
            "patch",
            {"status": Appointment.Status.CANCELLED},
            pk=appointment.pk,
        )
        self.assertEqual(response.status_code, 200)

        self.create_appointment()
        self.assertEqual(Appointment.objects.count(), 2)

    def test_patch_does_not_conflict_with_itself(self):
        appointment = self.create_appointment()

        response = self.api(
            "patch",
            {"notes": "Клиент придёт заранее"},
            pk=appointment.pk,
        )

        self.assertEqual(response.status_code, 200, response.data)
        appointment.refresh_from_db()
        self.assertEqual(appointment.notes, "Клиент придёт заранее")

    def test_patch_rejects_overlap_with_another_appointment(self):
        self.create_appointment()
        second = self.create_appointment(
            starts_at=(
                self.starts_at + timedelta(hours=2)
            ).isoformat(),
        )

        response = self.api(
            "patch",
            {
                "starts_at": (
                    self.starts_at + timedelta(minutes=30)
                ).isoformat(),
            },
            pk=second.pk,
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("starts_at", response.data)

        second.refresh_from_db()
        self.assertEqual(
            second.starts_at,
            self.starts_at + timedelta(hours=2),
        )

    def test_service_changes_do_not_change_existing_snapshot(self):
        appointment = self.create_appointment()

        self.service.name = "Новое название"
        self.service.price = Decimal("2000.00")
        self.service.duration_minutes = 90
        self.service.save()

        response = self.api("get", pk=appointment.pk)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_price"], "1000.00")
        self.assertEqual(response.data["total_duration_minutes"], 60)
        self.assertEqual(response.data["items"][0]["name"], "Стрижка")

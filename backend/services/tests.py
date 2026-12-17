from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from .models import Service
from .views import ServiceViewSet


User = get_user_model()


class ServiceAPITests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user(
            username="master",
            email="master@example.com",
            password="TestPassword123!",
        )
        cls.other_owner = User.objects.create_user(
            username="other",
            email="other@example.com",
            password="TestPassword123!",
        )

        cls.service = Service.objects.create(
            owner=cls.owner,
            name="Стрижка",
            price=Decimal("1000.00"),
            duration_minutes=60,
            description="Уход за волосами",
        )
        cls.other_service = Service.objects.create(
            owner=cls.other_owner,
            name="Чужая услуга",
            price=Decimal("500.00"),
            duration_minutes=30,
        )

    def setUp(self):
        self.factory = APIRequestFactory()

    def api(self, method, data=None, pk=None, authenticated=True):
        actions = {
            "get": "retrieve" if pk is not None else "list",
            "post": "create",
            "patch": "partial_update",
            "delete": "destroy",
        }

        path = "/api/services/"
        if pk is not None:
            path += f"{pk}/"

        request = getattr(self.factory, method)(
            path,
            data={} if data is None else data,
            format="json",
        )

        if authenticated:
            force_authenticate(request, user=self.owner)

        view = ServiceViewSet.as_view({
            method: actions[method],
        })
        kwargs = {"pk": pk} if pk is not None else {}

        return view(request, **kwargs)

    def payload(self, **changes):
        data = {
            "name": "Маникюр",
            "price": "1500.00",
            "duration_minutes": 90,
        }
        data.update(changes)
        return data

    def rows(self, response):
        data = response.data
        return data["results"] if isinstance(data, dict) else data

    def test_authentication_required(self):
        for method in ("get", "post"):
            with self.subTest(method=method):
                response = self.api(
                    method,
                    self.payload() if method == "post" else None,
                    authenticated=False,
                )
                self.assertIn(response.status_code, (401, 403))

        self.assertEqual(Service.objects.count(), 2)

    def test_list_contains_only_own_services(self):
        response = self.api("get")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["id"] for row in self.rows(response)],
            [self.service.pk],
        )

    def test_create_sets_current_user_as_owner(self):
        response = self.api(
            "post",
            self.payload(owner=self.other_owner.pk),
        )

        self.assertEqual(response.status_code, 201, response.data)

        service = Service.objects.get(pk=response.data["id"])
        self.assertEqual(service.owner_id, self.owner.pk)
        self.assertEqual(service.name, "Маникюр")
        self.assertEqual(service.price, Decimal("1500.00"))
        self.assertEqual(service.duration_minutes, 90)
        self.assertTrue(service.is_active)
        self.assertEqual(service.description, "")

    def test_retrieve_own_service(self):
        response = self.api("get", pk=self.service.pk)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Стрижка")
        self.assertEqual(response.data["price"], "1000.00")
        self.assertEqual(response.data["duration_minutes"], 60)

    def test_patch_own_service(self):
        response = self.api(
            "patch",
            {
                "price": "1200.00",
                "duration_minutes": 75,
                "owner": self.other_owner.pk,
            },
            pk=self.service.pk,
        )

        self.assertEqual(response.status_code, 200, response.data)

        self.service.refresh_from_db()
        self.assertEqual(self.service.price, Decimal("1200.00"))
        self.assertEqual(self.service.duration_minutes, 75)
        self.assertEqual(self.service.owner_id, self.owner.pk)
        self.assertEqual(self.service.name, "Стрижка")

    def test_delete_own_service(self):
        # Услуга ещё не используется в записях.
        response = self.api("delete", pk=self.service.pk)

        self.assertEqual(response.status_code, 204)
        self.assertFalse(
            Service.objects.filter(pk=self.service.pk).exists()
        )
        self.assertTrue(
            Service.objects.filter(pk=self.other_service.pk).exists()
        )

    def test_foreign_service_returns_404(self):
        for method in ("get", "patch", "delete"):
            with self.subTest(method=method):
                response = self.api(
                    method,
                    {"name": "Изменена"} if method == "patch" else None,
                    pk=self.other_service.pk,
                )
                self.assertEqual(response.status_code, 404)

        self.other_service.refresh_from_db()
        self.assertEqual(self.other_service.name, "Чужая услуга")

    def test_required_fields(self):
        cases = [
            ("name", "service_name_required"),
            ("price", "service_price_required"),
            ("duration_minutes", "service_duration_required"),
        ]

        for field, error in cases:
            with self.subTest(field=field):
                payload = self.payload()
                del payload[field]

                response = self.api("post", payload)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(str(response.data[field][0]), error)

        self.assertEqual(Service.objects.count(), 2)

    def test_invalid_fields_rejected(self):
        cases = [
            ("name", "", "service_name_required"),
            ("name", "   ", "service_name_required"),
            ("name", "А" * 151, "field_too_long"),
            ("price", None, "service_price_required"),
            ("price", "abc", "service_price_invalid"),
            ("price", "-0.01", "service_price_too_low"),
            ("price", "100000000.00", "service_price_too_high"),
            ("price", "1.001", "service_price_precision"),
            ("duration_minutes", None, "service_duration_required"),
            ("duration_minutes", "abc", "service_duration_invalid"),
            ("duration_minutes", 0, "service_duration_too_low"),
            ("duration_minutes", -1, "service_duration_too_low"),
            ("is_active", "unknown", "service_active_invalid"),
        ]

        for field, value, error in cases:
            with self.subTest(field=field, value=value):
                response = self.api(
                    "post",
                    self.payload(**{field: value}),
                )

                self.assertEqual(response.status_code, 400)
                self.assertEqual(str(response.data[field][0]), error)

        self.assertEqual(Service.objects.count(), 2)

    def test_zero_price_and_minimum_duration_allowed(self):
        response = self.api(
            "post",
            self.payload(price="0.00", duration_minutes=1),
        )

        self.assertEqual(response.status_code, 201, response.data)

        service = Service.objects.get(pk=response.data["id"])
        self.assertEqual(service.price, Decimal("0.00"))
        self.assertEqual(service.duration_minutes, 1)

    def test_deactivate_service(self):
        response = self.api(
            "patch",
            {"is_active": False},
            pk=self.service.pk,
        )

        self.assertEqual(response.status_code, 200)
        self.service.refresh_from_db()
        self.assertFalse(self.service.is_active)

        # Неактивная услуга остаётся в списке мастера.
        response = self.api("get")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["id"] for row in self.rows(response)],
            [self.service.pk],
        )

    def test_search_by_name_and_description(self):
        for term in ("Стрижка", "волосами"):
            with self.subTest(term=term):
                response = self.api("get", {"search": term})

                self.assertEqual(response.status_code, 200)
                self.assertEqual(
                    [row["id"] for row in self.rows(response)],
                    [self.service.pk],
                )

    def test_search_does_not_expose_foreign_services(self):
        response = self.api("get", {"search": "Чужая"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.rows(response), [])

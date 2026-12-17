from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from .models import Client
from .views import ClientViewSet


User = get_user_model()


class ClientAPITests(TestCase):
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

        self.own_client = Client.objects.create(
            owner=self.owner,
            name="Анна",
            phone="+79991112233",
            email="anna@example.com",
        )
        self.other_client = Client.objects.create(
            owner=self.other_owner,
            name="Чужой клиент",
        )

    def api(
        self,
        method,
        data=None,
        pk=None,
        authenticated=True,
    ):
        actions = {
            "get": "retrieve" if pk is not None else "list",
            "post": "create",
            "patch": "partial_update",
            "delete": "destroy",
        }

        path = "/api/clients/"
        if pk is not None:
            path += f"{pk}/"

        request = getattr(self.factory, method)(
            path,
            data={} if data is None else data,
            format="json",
        )

        if authenticated:
            force_authenticate(request, user=self.owner)

        view = ClientViewSet.as_view({
            method: actions[method],
        })
        kwargs = {"pk": pk} if pk is not None else {}

        return view(request, **kwargs)

    def rows(self, response):
        data = response.data
        return data["results"] if isinstance(data, dict) else data

    def test_authentication_required(self):
        for method in ("get", "post"):
            with self.subTest(method=method):
                response = self.api(
                    method,
                    {"name": "Новый клиент"} if method == "post" else None,
                    authenticated=False,
                )
                self.assertIn(response.status_code, (401, 403))

        self.assertEqual(Client.objects.count(), 2)

    def test_list_contains_only_own_clients(self):
        response = self.api("get")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [row["id"] for row in self.rows(response)],
            [self.own_client.pk],
        )

    def test_create_sets_current_user_as_owner(self):
        response = self.api(
            "post",
            {
                "name": "Мария",
                "owner": self.other_owner.pk,
            },
        )

        self.assertEqual(response.status_code, 201, response.data)

        client = Client.objects.get(pk=response.data["id"])
        self.assertEqual(client.owner_id, self.owner.pk)
        self.assertEqual(client.name, "Мария")
        self.assertEqual(client.phone, "")

    def test_retrieve_own_client(self):
        response = self.api("get", pk=self.own_client.pk)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Анна")
        self.assertEqual(response.data["email"], "anna@example.com")

    def test_patch_own_client(self):
        response = self.api(
            "patch",
            {
                "name": "Анна Иванова",
                "notes": "Предпочитает утро",
                "owner": self.other_owner.pk,
            },
            pk=self.own_client.pk,
        )

        self.assertEqual(response.status_code, 200, response.data)

        self.own_client.refresh_from_db()
        self.assertEqual(self.own_client.name, "Анна Иванова")
        self.assertEqual(self.own_client.notes, "Предпочитает утро")
        self.assertEqual(self.own_client.owner_id, self.owner.pk)
        self.assertEqual(self.own_client.phone, "+79991112233")

    def test_delete_own_client(self):
        response = self.api("delete", pk=self.own_client.pk)

        self.assertEqual(response.status_code, 204)
        self.assertFalse(
            Client.objects.filter(pk=self.own_client.pk).exists()
        )
        self.assertTrue(
            Client.objects.filter(pk=self.other_client.pk).exists()
        )

    def test_foreign_client_returns_404(self):
        for method in ("get", "patch", "delete"):
            with self.subTest(method=method):
                response = self.api(
                    method,
                    {"name": "Изменён"} if method == "patch" else None,
                    pk=self.other_client.pk,
                )
                self.assertEqual(response.status_code, 404)

        self.other_client.refresh_from_db()
        self.assertEqual(self.other_client.name, "Чужой клиент")

    def test_name_required(self):
        for payload in ({}, {"name": ""}, {"name": "   "}):
            with self.subTest(payload=payload):
                response = self.api("post", payload)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    str(response.data["name"][0]),
                    "client_name_required",
                )

        self.assertEqual(Client.objects.count(), 2)

    def test_invalid_fields_rejected(self):
        cases = [
            ("name", "А" * 151, "field_too_long"),
            ("phone", "1" * 33, "field_too_long"),
            ("email", "not-an-email", "client_email_invalid"),
            ("instagram", "https://example.com/" + "a" * 256,
             "field_too_long"),
        ]

        for field, value, error in cases:
            with self.subTest(field=field):
                payload = {"name": "Новый клиент", field: value}
                response = self.api("post", payload)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(str(response.data[field][0]), error)

        self.assertEqual(Client.objects.count(), 2)

    def test_search_by_name_phone_and_email(self):
        for term in ("Анна", "1112233", "anna@example.com"):
            with self.subTest(term=term):
                response = self.api("get", {"search": term})

                self.assertEqual(response.status_code, 200)
                self.assertEqual(
                    [row["id"] for row in self.rows(response)],
                    [self.own_client.pk],
                )

    def test_search_does_not_expose_foreign_clients(self):
        response = self.api("get", {"search": "Чужой"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.rows(response), [])

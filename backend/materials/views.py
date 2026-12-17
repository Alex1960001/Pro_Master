from django.db.models import F
from rest_framework import viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from .models import Material, MaterialPurchase
from .serializers import (
    MaterialSerializer,
    MaterialPurchaseSerializer,
)


class MaterialViewSet(viewsets.ModelViewSet):
    serializer_class = MaterialSerializer
    permission_classes = [IsAuthenticated]

    # Пока материалы можно архивировать через is_active,
    # но нельзя удалять через API.
    http_method_names = [
        "get",
        "post",
        "put",
        "patch",
        "head",
        "options",
    ]

    def get_queryset(self):
        queryset = Material.objects.filter(
            owner=self.request.user,
        )

        params = self.request.query_params

        search = params.get("search", "").strip()

        if search:
            queryset = queryset.filter(name__icontains=search)

        def read_boolean(name):
            value = params.get(name)

            if value is None:
                return None

            if value == "true":
                return True

            if value == "false":
                return False

            raise ValidationError({
                name: "material_filter_invalid"
            })

        is_active = read_boolean("is_active")
        low_stock = read_boolean("low_stock")

        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)

        if low_stock is True:
            queryset = queryset.filter(
                is_active=True,
                stock_quantity__lte=F("low_stock_threshold"),
            )

        elif low_stock is False:
            queryset = queryset.exclude(
                is_active=True,
                stock_quantity__lte=F("low_stock_threshold"),
            )

        return queryset.order_by("name", "id")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class MaterialPurchaseViewSet(viewsets.ModelViewSet):
    serializer_class = MaterialPurchaseSerializer
    permission_classes = [IsAuthenticated]

    # Закупки пока нельзя редактировать или удалять.
    # Для исправлений позже добавим отдельные корректировки.
    http_method_names = [
        "get",
        "post",
        "head",
        "options",
    ]

    def get_queryset(self):
        return (
            MaterialPurchase.objects
            .filter(owner=self.request.user)
            .select_related("material")
            .order_by("-purchased_at", "-id")
        )

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

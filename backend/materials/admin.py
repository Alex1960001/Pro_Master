from django.contrib import admin

from .models import Material


@admin.register(Material)
class MaterialAdmin(admin.ModelAdmin):
    list_display = [
        "name",
        "owner",
        "unit",
        "package_price",
        "package_quantity",
        "stock_quantity",
        "cost_per_unit",
        "low_stock",
        "is_active",
    ]

    list_filter = [
        "unit",
        "is_active",
    ]

    search_fields = [
        "name",
    ]

    list_select_related = [
        "owner",
    ]

    readonly_fields = [
        "stock_quantity",
        "average_unit_cost",
        "cost_per_unit",
        "low_stock",
        "created_at",
        "updated_at",
    ]

    @admin.display(description="Цена единицы")
    def get_readonly_fields(self, request, obj=None):
        fields = list(super().get_readonly_fields(request, obj))

        if obj is not None:
            fields.append("unit")

        return fields

    def cost_per_unit(self, obj):
        if obj.package_quantity and obj.package_quantity > 0:
            return format(obj.unit_cost, ".4f")
        return "—"

    @admin.display(
        description="Заканчивается",
        boolean=True,
    )
    def low_stock(self, obj):
        return obj.is_low_stock

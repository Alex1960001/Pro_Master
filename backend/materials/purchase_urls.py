from rest_framework.routers import DefaultRouter

from .views import MaterialPurchaseViewSet


router = DefaultRouter()
router.register(
    "",
    MaterialPurchaseViewSet,
    basename="material-purchase",
)

urlpatterns = router.urls

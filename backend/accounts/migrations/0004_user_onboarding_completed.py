from django.db import migrations, models


def mark_existing_users_completed(apps, schema_editor):
    User = apps.get_model("accounts", "User")

    User.objects.using(
        schema_editor.connection.alias
    ).update(onboarding_completed=True)


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0003_alter_user_email"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="onboarding_completed",
            field=models.BooleanField(
                default=False,
                verbose_name="Начальная настройка завершена",
            ),
        ),
        migrations.RunPython(
            mark_existing_users_completed,
            reverse_code=migrations.RunPython.noop,
        ),
    ]

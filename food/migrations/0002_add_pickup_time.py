from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [
        ('food', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='foodalert',
            name='pickup_time',
            field=models.DateTimeField(null=True, blank=True),
        ),
    ]

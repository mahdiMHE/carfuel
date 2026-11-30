from django.test import TestCase

# Create your tests here.
# اجرا: python manage.py test service
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from fuel.models import Car, fuel

from .models import Service


class ServiceTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.a = User.objects.create_user('user.a', password='S3cure-pass-One')
        self.b = User.objects.create_user('user.b', password='S3cure-pass-Two')
        self.car_a = Car.objects.create(user=self.a, name='پژو ۲۰۶')
        self.car_b = Car.objects.create(user=self.b, name='سمند')

    def client_for(self, user):
        client = APIClient()
        client.force_login(user)
        return client

    def payload(self, **extra):
        data = {'service_type': 'oil_change', 'car': self.car_a.id, 'odo': 85000, 'service_date': '2026-11-01'}
        data.update(extra)
        return data

    def test_create_oil_change_with_defaults(self):
        res = self.client_for(self.a).post('/api/services/', self.payload(), format='json')
        self.assertEqual(res.status_code, 201)
        body = res.json()
        self.assertEqual(body['car_name'], 'پژو ۲۰۶')
        self.assertEqual(body['service_type_label'], 'تعویض روغن')
        self.assertEqual(body['oil_name'], '')
        self.assertFalse(body['oil_filter_changed'])
        self.assertFalse(body['air_filter_changed'])
        self.assertFalse(body['cabin_filter_changed'])
        self.assertIsNone(body['next_oil_change_odo'])

    def test_create_with_all_fields(self):
        res = self.client_for(self.a).post('/api/services/', self.payload(
            oil_name='  موتول   5W30 ', oil_filter_changed=True, air_filter_changed=True,
            cabin_filter_changed=True, next_oil_change_odo=95000), format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()['oil_name'], 'موتول 5W30')
        self.assertTrue(res.json()['cabin_filter_changed'])
        self.assertEqual(res.json()['next_oil_change_odo'], 95000)

    def test_car_and_odo_are_required(self):
        c = self.client_for(self.a)
        no_car = self.payload(); del no_car['car']
        no_odo = self.payload(); del no_odo['odo']
        self.assertIn('car', c.post('/api/services/', no_car, format='json').json())
        self.assertIn('odo', c.post('/api/services/', no_odo, format='json').json())

    def test_cannot_use_other_users_car(self):
        res = self.client_for(self.a).post('/api/services/', self.payload(car=self.car_b.id), format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('car', res.json())

    def test_next_odo_must_be_greater_than_current(self):
        res = self.client_for(self.a).post('/api/services/', self.payload(next_oil_change_odo=85000), format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('next_oil_change_odo', res.json())

    def test_list_only_own_services_and_isolation(self):
        mine = Service.objects.create(car=self.car_a, odo=1000, service_date='2026-11-01')
        theirs = Service.objects.create(car=self.car_b, odo=2000, service_date='2026-11-02')
        c = self.client_for(self.a)
        ids = [s['id'] for s in c.get('/api/services/').json()]
        self.assertEqual(ids, [mine.id])
        self.assertEqual(c.get(f'/api/services/{theirs.id}/').status_code, 404)
        self.assertEqual(c.patch(f'/api/services/{theirs.id}/', {'odo': 1}, format='json').status_code, 404)
        self.assertEqual(c.delete(f'/api/services/{theirs.id}/').status_code, 404)
        self.assertTrue(Service.objects.filter(id=theirs.id).exists())

    def test_edit_and_delete_own_service(self):
        s = Service.objects.create(car=self.car_a, odo=1000, service_date='2026-11-01')
        c = self.client_for(self.a)
        res = c.patch(f'/api/services/{s.id}/', {'oil_name': 'شل', 'air_filter_changed': True}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()['air_filter_changed'])
        self.assertEqual(c.delete(f'/api/services/{s.id}/').status_code, 204)

    def test_deleting_car_deletes_its_services(self):
        Service.objects.create(car=self.car_a, odo=1000, service_date='2026-11-01')
        self.assertEqual(self.client_for(self.a).delete(f'/api/cars/{self.car_a.id}/').status_code, 204)
        self.assertEqual(Service.objects.count(), 0)

    def test_car_totals_are_not_inflated_by_services(self):
        # مجموع سوخت‌گیری نباید با join سرویس‌ها چند برابر شود
        for odo, litre in [(1000, 10), (1400, 5)]:
            fuel.objects.create(user=self.a, car=self.car_a, litre=litre, odo=odo, price=litre * 3000,
                                price_per_litre=3000, fuel_date='2026-11-01')
        for odo in (1000, 2000, 3000):
            Service.objects.create(car=self.car_a, odo=odo, service_date='2026-11-01')
        row = self.client_for(self.a).get('/api/cars/').json()[0]
        self.assertEqual(row['fuel_count'], 2)
        self.assertEqual(row['total_litres'], 15)
        self.assertEqual(row['total_price'], 45000)
        self.assertEqual(row['service_count'], 3)
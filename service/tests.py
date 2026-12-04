# اجرا: python manage.py test service
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from fuel.models import Car, fuel

from .models import Service, ServiceItem, ServiceVisit, ServiceVisitItem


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

    def test_price_is_optional_saved_and_editable(self):
        c = self.client_for(self.a)
        first = c.post('/api/services/', self.payload(), format='json')
        self.assertEqual(first.status_code, 201)
        self.assertIsNone(first.json()['price'])

        second = c.post('/api/services/', self.payload(price=450000), format='json')
        self.assertEqual(second.status_code, 201)
        self.assertEqual(second.json()['price'], 450000)

        patched = c.patch(f"/api/services/{first.json()['id']}/", {'price': 120000}, format='json')
        self.assertEqual(patched.json()['price'], 120000)
        cleared = c.patch(f"/api/services/{first.json()['id']}/", {'price': None}, format='json')
        self.assertIsNone(cleared.json()['price'])

        bad = c.post('/api/services/', self.payload(price=-1), format='json')
        self.assertEqual(bad.status_code, 400)
        self.assertIn('price', bad.json())


class OtherServiceTests(TestCase):
    """سرویس‌های دیگر: تسمه تایم، صافی بنزین، شمع و وایر، ..."""

    def setUp(self):
        User = get_user_model()
        self.a = User.objects.create_user('user.a', password='S3cure-pass-One')
        self.b = User.objects.create_user('user.b', password='S3cure-pass-Two')
        self.car_a = Car.objects.create(user=self.a, name='پژو ۲۰۶')
        self.car_b = Car.objects.create(user=self.b, name='سمند')
        self.belt, _ = ServiceItem.objects.get_or_create(
            title='تسمه تایم', defaults={'interval_km': 40000, 'sort_order': 10})
        self.fuel_filter, _ = ServiceItem.objects.get_or_create(
            title='صافی بنزین', defaults={'interval_km': 20000, 'sort_order': 20})
        self.plugs, _ = ServiceItem.objects.get_or_create(
            title='شمع و وایر', defaults={'interval_km': 20000, 'allows_inspection': True, 'sort_order': 30})

    def client_for(self, user):
        client = APIClient()
        client.force_login(user)
        return client

    def payload(self, **extra):
        data = {
            'car': self.car_a.id, 'service_date': '2026-11-01', 'odo': 85000, 'price': 1500000,
            'items': [{'item': self.belt.id}, {'item': self.plugs.id, 'action': 'inspect'}],
        }
        data.update(extra)
        return data

    def create_visit(self, **extra):
        res = self.client_for(self.a).post('/api/services/visits/', self.payload(**extra), format='json')
        self.assertEqual(res.status_code, 201, res.content)
        return res.json()

    # ---------- فهرست سرویس‌ها ----------
    def test_default_catalog_is_seeded_by_migration(self):
        by_title = {i.title: i for i in ServiceItem.objects.all()}
        self.assertEqual(by_title['تسمه تایم'].interval_km, 40000)
        self.assertEqual(by_title['صافی بنزین'].interval_km, 20000)
        self.assertEqual(by_title['شمع و وایر'].interval_km, 20000)
        self.assertTrue(by_title['شمع و وایر'].allows_inspection)
        self.assertFalse(by_title['تسمه تایم'].allows_inspection)

    def test_catalog_lists_only_active_items(self):
        ServiceItem.objects.create(title='آیتم غیرفعال', interval_km=1000, is_active=False)
        titles = [i['title'] for i in self.client_for(self.a).get('/api/services/items/').json()]
        self.assertIn('تسمه تایم', titles)
        self.assertNotIn('آیتم غیرفعال', titles)

    def test_catalog_requires_login(self):
        self.assertIn(APIClient().get('/api/services/items/').status_code, (401, 403))

    # ---------- ثبت ----------
    def test_create_visit_computes_next_due_odo(self):
        body = self.create_visit()
        rows = {i['item_title']: i for i in body['items']}
        self.assertEqual(rows['تسمه تایم']['next_due_odo'], 125000)   # ۸۵۰۰۰ + ۴۰۰۰۰
        self.assertEqual(rows['تسمه تایم']['action'], 'replace')      # پیش‌فرض
        self.assertEqual(rows['شمع و وایر']['next_due_odo'], 105000)  # ۸۵۰۰۰ + ۲۰۰۰۰
        self.assertEqual(rows['شمع و وایر']['action'], 'inspect')
        self.assertEqual(body['car_name'], 'پژو ۲۰۶')

    def test_price_is_optional(self):
        body = self.create_visit(price=None)
        self.assertIsNone(body['price'])
        bad = self.client_for(self.a).post('/api/services/visits/', self.payload(price=-1), format='json')
        self.assertEqual(bad.status_code, 400)
        self.assertIn('price', bad.json())

    def test_car_and_odo_are_required(self):
        c = self.client_for(self.a)
        no_car, no_odo = self.payload(), self.payload()
        del no_car['car']
        del no_odo['odo']
        self.assertIn('car', c.post('/api/services/visits/', no_car, format='json').json())
        self.assertIn('odo', c.post('/api/services/visits/', no_odo, format='json').json())

    def test_cannot_use_other_users_car(self):
        res = self.client_for(self.a).post('/api/services/visits/', self.payload(car=self.car_b.id), format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('car', res.json())

    def test_at_least_one_item_and_no_duplicates(self):
        c = self.client_for(self.a)
        empty = c.post('/api/services/visits/', self.payload(items=[]), format='json')
        self.assertEqual(empty.status_code, 400)
        self.assertIn('items', empty.json())
        dup = c.post('/api/services/visits/',
                     self.payload(items=[{'item': self.belt.id}, {'item': self.belt.id}]), format='json')
        self.assertEqual(dup.status_code, 400)

    def test_inspection_only_for_items_that_allow_it(self):
        res = self.client_for(self.a).post(
            '/api/services/visits/', self.payload(items=[{'item': self.belt.id, 'action': 'inspect'}]), format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('items', res.json())

    def test_inactive_item_rejected_for_new_visits(self):
        old = ServiceItem.objects.create(title='قدیمی', interval_km=1000, is_active=False)
        res = self.client_for(self.a).post(
            '/api/services/visits/', self.payload(items=[{'item': old.id}]), format='json')
        self.assertEqual(res.status_code, 400)

    # ---------- فهرست، ویرایش، حذف ----------
    def test_list_isolation_and_404_for_other_users(self):
        mine = self.create_visit()
        other = ServiceVisit.objects.create(car=self.car_b, odo=1000, service_date='2026-11-02')
        c = self.client_for(self.a)
        self.assertEqual([v['id'] for v in c.get('/api/services/visits/').json()], [mine['id']])
        self.assertEqual(c.get(f'/api/services/visits/{other.id}/').status_code, 404)
        self.assertEqual(c.patch(f'/api/services/visits/{other.id}/', {'odo': 1}, format='json').status_code, 404)
        self.assertEqual(c.delete(f'/api/services/visits/{other.id}/').status_code, 404)

    def test_update_replaces_items_and_recomputes(self):
        visit = self.create_visit()
        res = self.client_for(self.a).patch(
            f"/api/services/visits/{visit['id']}/", {'items': [{'item': self.fuel_filter.id}]}, format='json')
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual([(i['item_title'], i['next_due_odo']) for i in res.json()['items']],
                         [('صافی بنزین', 105000)])

    def test_patch_odo_recomputes_next_due_for_existing_items(self):
        visit = self.create_visit()
        res = self.client_for(self.a).patch(f"/api/services/visits/{visit['id']}/", {'odo': 90000}, format='json')
        rows = {i['item_title']: i['next_due_odo'] for i in res.json()['items']}
        self.assertEqual(rows, {'تسمه تایم': 130000, 'شمع و وایر': 110000})

    def test_catalog_interval_change_does_not_rewrite_history(self):
        visit = self.create_visit()
        self.belt.interval_km = 60000
        self.belt.save()
        rows = {i['item_title']: i['next_due_odo']
                for i in self.client_for(self.a).get(f"/api/services/visits/{visit['id']}/").json()['items']}
        self.assertEqual(rows['تسمه تایم'], 125000)

    def test_delete_visit_and_car_cascade(self):
        visit = self.create_visit()
        c = self.client_for(self.a)
        self.assertEqual(c.delete(f"/api/services/visits/{visit['id']}/").status_code, 204)
        self.assertEqual(ServiceVisitItem.objects.count(), 0)
        self.create_visit()
        self.assertEqual(c.delete(f'/api/cars/{self.car_a.id}/').status_code, 204)
        self.assertEqual(ServiceVisit.objects.count(), 0)

    def test_catalog_item_in_use_is_protected(self):
        from django.db.models import ProtectedError
        self.create_visit()
        with self.assertRaises(ProtectedError):
            self.belt.delete()

    # ---------- خلاصه‌ی صفحه‌ی ماشین‌ها ----------
    def test_summary_combines_oil_changes_and_other_services(self):
        Service.objects.create(car=self.car_a, odo=1000, service_date='2026-11-01', price=200000)
        self.create_visit()                       # هزینه ۱٬۵۰۰٬۰۰۰
        empty_car = Car.objects.create(user=self.a, name='دنا')
        rows = {r['car_name']: r for r in self.client_for(self.a).get('/api/services/summary/').json()}
        mine = rows['پژو ۲۰۶']
        self.assertEqual(mine['titles'], ['تعویض روغن', 'تسمه تایم', 'شمع و وایر'])
        self.assertEqual(mine['service_count'], 2)
        self.assertEqual(mine['total_price'], 1700000)
        self.assertEqual(rows['دنا'], {'car': empty_car.id, 'car_name': 'دنا', 'titles': [],
                                       'service_count': 0, 'total_price': 0})
        self.assertNotIn('سمند', rows)            # ماشین کاربر دیگر دیده نمی‌شود


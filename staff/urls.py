from django.urls import path
from . import views

app_name = 'staff'

urlpatterns = [
    path('', views.StaffListView.as_view(), name='staff_list'),
    path('users/', views.user_crud_view, name='user_crud'),
    path('users/<int:pk>/delete/', views.user_delete_view, name='user_delete'),
    path('api/users/', views.user_list_create_api, name='user_list_create_api'),
    path('api/users/<int:pk>/', views.user_detail_api, name='user_detail_api'),
    path('member/<int:pk>/', views.StaffDetailView.as_view(), name='staff_detail'),
    path('member/create/', views.StaffCreateView.as_view(), name='staff_create'),
    path('member/<int:pk>/edit/', views.StaffUpdateView.as_view(), name='staff_edit'),
    path('member/<int:pk>/delete/', views.StaffDeleteView.as_view(), name='staff_delete'),
    path('department/<str:department>/', views.DepartmentStaffView.as_view(), name='department_staff'),
]

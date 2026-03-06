import json
from django.http import JsonResponse
from django.shortcuts import render, redirect, get_object_or_404
from django.views.generic import ListView, DetailView, CreateView, UpdateView, DeleteView
from django.urls import reverse_lazy
from django.contrib.auth.mixins import LoginRequiredMixin
from django.contrib.auth.models import User
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_exempt
from .models import StaffMember
from .forms import StaffMemberForm, UserForm


class StaffListView(ListView):
    model = StaffMember
    template_name = 'staff/staff_list.html'
    context_object_name = 'staff'
    paginate_by = 20

    def get_queryset(self):
        queryset = StaffMember.objects.all()
        department = self.request.GET.get('department')
        position = self.request.GET.get('position')
        active = self.request.GET.get('active')
        
        if department:
            queryset = queryset.filter(department=department)
        if position:
            queryset = queryset.filter(position=position)
        if active:
            queryset = queryset.filter(is_active=(active == 'true'))
        
        return queryset.order_by('department', 'position')

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['departments'] = StaffMember.DEPARTMENT_CHOICES
        context['positions'] = StaffMember.POSITION_CHOICES
        return context


class StaffDetailView(DetailView):
    model = StaffMember
    template_name = 'staff/staff_detail.html'
    context_object_name = 'staff_member'


class StaffCreateView(LoginRequiredMixin, CreateView):
    model = StaffMember
    form_class = StaffMemberForm
    template_name = 'staff/staff_form.html'
    success_url = reverse_lazy('staff:staff_list')


class StaffUpdateView(LoginRequiredMixin, UpdateView):
    model = StaffMember
    form_class = StaffMemberForm
    template_name = 'staff/staff_form.html'
    success_url = reverse_lazy('staff:staff_list')


class StaffDeleteView(LoginRequiredMixin, DeleteView):
    model = StaffMember
    template_name = 'staff/staff_confirm_delete.html'
    success_url = reverse_lazy('staff:staff_list')


class DepartmentStaffView(ListView):
    model = StaffMember
    template_name = 'staff/department_staff.html'
    context_object_name = 'staff'

    def get_queryset(self):
        department = self.kwargs['department']
        return StaffMember.objects.filter(department=department).order_by('position')


def _generate_unique_username(email, first_name, last_name):
    base = (email or '').split('@')[0]
    if not base:
        base = slugify(f'{first_name} {last_name}').replace('-', '_')
    if not base:
        base = 'user'

    base = base[:150]
    username = base
    counter = 1

    while User.objects.filter(username=username).exists():
        suffix = f'_{counter}'
        username = f"{base[:150 - len(suffix)]}{suffix}"
        counter += 1

    return username


def user_crud_view(request):
    edit_user = None
    edit_id = request.GET.get('edit')

    if edit_id and edit_id.isdigit():
        edit_user = get_object_or_404(User, pk=int(edit_id))

    if request.method == 'POST':
        user_id = request.POST.get('user_id')
        instance = get_object_or_404(User, pk=user_id) if user_id else None
        form = UserForm(request.POST, instance=instance)

        if form.is_valid():
            user = form.save(commit=False)

            if not user.username:
                user.username = _generate_unique_username(
                    user.email,
                    user.first_name,
                    user.last_name,
                )

            user.save()
            return redirect('staff:user_crud')

        edit_user = instance
    else:
        form = UserForm(instance=edit_user)

    users = User.objects.order_by('-id')

    return render(
        request,
        'staff/user_crud.html',
        {
            'form': form,
            'users': users,
            'edit_user': edit_user,
        },
    )


def user_delete_view(request, pk):
    if request.method == 'POST':
        user = get_object_or_404(User, pk=pk)
        user.delete()

    return redirect('staff:user_crud')


def _serialize_user(user):
    return {
        'id': user.id,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'email': user.email,
    }


def _request_payload(request):
    if request.content_type and 'application/json' in request.content_type:
        try:
            return json.loads(request.body or '{}')
        except json.JSONDecodeError:
            return {}
    return request.POST


def _form_errors(form):
    errors = {}
    for field, field_errors in form.errors.items():
        errors[field] = [str(error) for error in field_errors]
    return errors


@csrf_exempt
def user_list_create_api(request):
    if request.method == 'GET':
        users = User.objects.order_by('-id')
        return JsonResponse({'results': [_serialize_user(user) for user in users]})

    if request.method == 'POST':
        payload = _request_payload(request)
        form = UserForm(payload)

        if not form.is_valid():
            return JsonResponse({'errors': _form_errors(form)}, status=400)

        user = form.save(commit=False)
        user.username = _generate_unique_username(
            user.email,
            user.first_name,
            user.last_name,
        )
        user.save()
        return JsonResponse(_serialize_user(user), status=201)

    return JsonResponse({'detail': 'Method not allowed.'}, status=405)


@csrf_exempt
def user_detail_api(request, pk):
    user = get_object_or_404(User, pk=pk)

    if request.method == 'GET':
        return JsonResponse(_serialize_user(user))

    if request.method in {'PUT', 'PATCH'}:
        payload = _request_payload(request)
        form = UserForm(payload, instance=user)

        if not form.is_valid():
            return JsonResponse({'errors': _form_errors(form)}, status=400)

        user = form.save(commit=False)
        if not user.username:
            user.username = _generate_unique_username(
                user.email,
                user.first_name,
                user.last_name,
            )
        user.save()
        return JsonResponse(_serialize_user(user))

    if request.method == 'DELETE':
        user.delete()
        return JsonResponse({'deleted': True})

    return JsonResponse({'detail': 'Method not allowed.'}, status=405)
